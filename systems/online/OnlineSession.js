import { SupabaseClient } from './SupabaseClient.js';
import { AuthService } from './AuthService.js';
import { ProfileService } from './ProfileService.js';
import { SaveSyncManager } from './SaveSyncManager.js';
import { LocalSaveService } from './LocalSaveService.js';
import { TabChannel } from './TabChannel.js';

export class OnlineSession {
  constructor(game) {
    this.game = game;
    this.status = 'loading';
    this.user = null;
    this.accessToken = null;
    this.profile = null;
    this.profileChecked = false;
    this.usernameDeferred = false;
    this.conflictsDeferred = false;
    this.pendingRoute = null;
    this.sessionTask = null;
    this.signingOut = false;
    this.deleting = false;
    this.tabs = new TabChannel();
    this.sync = new SaveSyncManager({
      onLocalChange: (change) => this.onLocalChange(change),
      isSlotBusy: (slot) => this.game.run?.slot === slot,
      getAccessToken: () => this.accessToken,
    });
  }

  async init() {
    try {
      const client = await SupabaseClient.load();
      if (!client) {
        this.status = 'unavailable';
        return;
      }
      this.bindEvents();
      const redirect = await AuthService.handleRedirect();
      AuthService.onAuthStateChange((event, session) => this.onAuthEvent(event, session));
      const session = await AuthService.getSession();
      this.status = 'ready';
      if (redirect.recovery) this.pendingRoute = { state: 'Account', params: { mode: 'reset' } };
      else if (redirect.fromEmail && !redirect.error && session && await this.tabs.otherTabOpen()) this.pendingRoute = { state: 'TabHandoff', params: {} };
      else if (redirect.error) this.pendingRoute = { state: 'Account', params: { mode: 'login', message: { key: redirect.error, type: 'error' } } };
      if (session) await this.handleSession(session);
    } catch {
      this.status = SupabaseClient.available ? 'ready' : 'unavailable';
    }
  }

  bindEvents() {
    window.addEventListener('online', () => this.sync.onOnline());
    window.addEventListener('offline', () => this.sync.onOffline());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.sync.dirty) this.sync.flush();
    });
    window.addEventListener('pagehide', () => this.sync.flushOnUnload());
  }

  get inResetFlow() {
    return this.game.currentStateName === 'Account' && ['resetCode', 'reset'].includes(this.game.states.Account.mode);
  }

  get available() {
    return SupabaseClient.available;
  }

  get canUseAccount() {
    return this.status === 'ready' && this.available && !this.signingOut && !this.deleting;
  }

  get signedIn() {
    return Boolean(this.user);
  }

  get username() {
    return this.profile?.username ?? null;
  }

  get simple() {
    return Boolean(this.game.tutorialProgress?.simpleMode);
  }

  get statusKey() {
    if (this.signingOut) return 'loggingOut';
    if (this.status === 'loading') return 'statusSyncing';
    if (!this.available) return 'statusUnavailable';
    if (navigator.onLine === false) return 'statusOffline';
    if (!this.signedIn) return 'statusLocal';
    return { syncing: 'statusSyncing', synced: 'statusSynced', error: 'statusError', pending: 'statusPending', offline: 'statusOffline' }[this.sync.status] ?? 'statusSyncing';
  }

  get statusColor() {
    const key = this.statusKey;
    if (key === 'statusSynced') return 'synced';
    if (key === 'statusSyncing' || key === 'statusPending' || key === 'loggingOut') return 'syncing';
    if (key === 'statusError') return 'error';
    if (key === 'statusOffline' || key === 'statusUnavailable') return 'offline';
    return 'local';
  }

  onAuthEvent(event, session) {
    if (session?.access_token) this.accessToken = session.access_token;
    if (event === 'PASSWORD_RECOVERY') {
      if (!this.inResetFlow) this.pendingRoute = { state: 'Account', params: { mode: 'reset' } };
      return;
    }
    if (event === 'SIGNED_OUT') {
      this.applySignedOut();
      return;
    }
    if (session?.user && session.user.id !== this.user?.id) this.handleSession(session);
  }

  handleSession(session) {
    if (this.user?.id === session.user.id && this.sessionTask) return this.sessionTask;
    this.user = session.user;
    this.accessToken = session.access_token;
    this.profile = LocalSaveService.readProfile(session.user.id);
    this.profileChecked = false;
    this.usernameDeferred = false;
    this.conflictsDeferred = false;
    this.sync.setUser(session.user.id);
    this.sessionTask = this.loadAccount(session.user.id);
    return this.sessionTask;
  }

  async loadAccount(userId) {
    const result = await ProfileService.getProfile(userId);
    if (this.user?.id !== userId) return;
    if (result.ok) {
      this.profile = result.profile;
      this.profileChecked = true;
      LocalSaveService.writeProfile(userId, result.profile);
    }
    await this.sync.flush();
  }

  async signInWithEmail(email, password) {
    const result = await AuthService.signInWithEmail(email, password);
    if (result.ok && result.data) await this.handleSession(result.data);
    return result;
  }

  async verifyEmailCode(email, code) {
    const result = await AuthService.verifyCode(email, code, 'email');
    if (result.ok && result.data) await this.handleSession(result.data);
    return result;
  }

  async verifyRecoveryCode(email, code) {
    const result = await AuthService.verifyCode(email, code, 'recovery');
    if (result.ok && result.data) await this.handleSession(result.data);
    return result;
  }

  async deleteAccount() {
    if (!this.user || this.deleting) return { ok: false, error: 'sessionExpired' };
    this.deleting = true;
    this.sync.clearTimers();
    try {
      const userId = this.user.id;
      const result = await ProfileService.deleteAccount();
      if (!result.ok) return result;
      LocalSaveService.eraseUser(userId);
      await AuthService.signOut();
      this.applySignedOut();
      return result;
    } finally {
      this.deleting = false;
    }
  }

  async createUsername(username) {
    if (!this.user) return { ok: false, error: 'sessionExpired' };
    const check = await ProfileService.isUsernameAvailable(username);
    if (!check.ok) return check;
    if (!check.available) return { ok: false, error: 'usernameTaken' };
    const created = await ProfileService.createProfile(this.user.id, username);
    if (created.ok) {
      this.profile = created.profile;
      this.profileChecked = true;
      LocalSaveService.writeProfile(this.user.id, created.profile);
    }
    return created;
  }

  async resolveConflict(slot, choice) {
    const result = await this.sync.resolve(slot, choice);
    return result;
  }

  async signOut() {
    if (!this.user || this.signingOut) return { ok: true };
    this.signingOut = true;
    try {
      const userId = this.user.id;
      await this.sync.flush();
      if (this.user?.id === userId) this.sync.stashOwnSlots(userId);
      const result = await AuthService.signOut();
      this.applySignedOut();
      return result;
    } finally {
      this.signingOut = false;
    }
  }

  applySignedOut() {
    if (!this.user) return;
    this.sync.stashOwnSlots(this.user.id);
    this.user = null;
    this.accessToken = null;
    this.profile = null;
    this.profileChecked = false;
    this.sessionTask = null;
    this.sync.setUser(null);
    this.onLocalChange({ slots: [], tutorial: false });
  }

  deferUsername() {
    this.usernameDeferred = true;
  }

  deferConflicts() {
    this.conflictsDeferred = true;
  }

  nextRoute() {
    if (this.pendingRoute) {
      const route = this.pendingRoute;
      this.pendingRoute = null;
      return route;
    }
    if (!this.signedIn) return null;
    if (this.profileChecked && !this.profile && !this.usernameDeferred) return { state: 'Username', params: {} };
    if (this.sync.conflicts.length > 0 && !this.conflictsDeferred && this.sync.status !== 'syncing') return { state: 'SaveConflict', params: {} };
    return null;
  }

  route() {
    const next = this.nextRoute();
    if (!next) return false;
    this.game.changeState(next.state, next.params);
    return true;
  }

  onLocalChange() {
    this.game.tutorialProgress?.reload();
    this.game.currentState?.onSavesChanged?.();
  }
}
