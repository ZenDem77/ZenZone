import { SupabaseClient } from './SupabaseClient.js';
import { AuthService } from './AuthService.js';
import { ProfileService } from './ProfileService.js';
import { TabChannel } from './TabChannel.js';
import { GameServerConnection } from './GameServerConnection.js';
import { DeviceStorage } from '../DeviceStorage.js';
import { SocialState } from './SocialState.js';

export class OnlineSession {
  constructor(game) {
    this.game = game;
    this.status = 'loading';
    this.user = null;
    this.profile = null;
    this.profileChecked = false;
    this.usernameDeferred = false;
    this.pendingRoute = null;
    this.sessionTask = null;
    this.signingOut = false;
    this.deleting = false;
    this.characters = null;
    this.charactersTask = null;
    this.tabs = new TabChannel();
    this.social = new SocialState(this);
    this.server = new GameServerConnection({
      getToken: () => AuthService.getAccessToken(),
      onStatus: (status) => this.onServerStatus(status),
      onMessage: (type, message) => this.social.handle(type, message),
    });
  }

  async init() {
    try {
      const client = await SupabaseClient.load();
      if (!client) {
        this.status = 'unavailable';
        return;
      }
      const redirect = await AuthService.handleRedirect();
      AuthService.onAuthStateChange((event, session) => this.onAuthEvent(event, session));
      const session = await AuthService.getSession();
      this.status = 'ready';
      if (redirect.recovery) this.pendingRoute = { state: 'Account', params: { mode: 'reset' } };
      else if (redirect.fromEmail && !redirect.error && session && await this.tabs.otherTabOpen()) this.pendingRoute = { state: 'TabHandoff', params: {} };
      else if (redirect.error) this.pendingRoute = { state: 'Account', params: { mode: 'login', message: { key: redirect.error, type: 'error' } } };
      else if (!session) this.pendingRoute = { state: 'Account', params: { mode: 'login' } };
      if (session) await this.handleSession(session);
    } catch {
      this.status = SupabaseClient.available ? 'ready' : 'unavailable';
    }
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

  get canPlay() {
    return this.signedIn && this.server.connected && this.characters !== null;
  }

  get username() {
    return this.profile?.username ?? null;
  }

  get simple() {
    return Boolean(this.game.tutorialProgress?.simpleMode);
  }

  get statusKey() {
    if (this.signingOut) return 'loggingOut';
    if (this.status === 'loading') return 'statusLoading';
    if (!this.available) return 'statusUnavailable';
    if (!this.signedIn) return 'statusSignedOut';
    const server = { connecting: 'statusServerConnecting', unavailable: 'statusServerDown', unauthorized: 'statusServerDown', kicked: 'statusElsewhere', outdated: 'statusServerDown', idle: 'statusServerConnecting' }[this.server.status];
    return server ?? 'statusOnline';
  }

  get statusColor() {
    const key = this.statusKey;
    if (key === 'statusOnline') return 'synced';
    if (key === 'statusLoading' || key === 'loggingOut' || key === 'statusServerConnecting') return 'syncing';
    if (key === 'statusServerDown') return 'error';
    if (key === 'statusUnavailable' || key === 'statusElsewhere') return 'offline';
    return 'local';
  }

  onAuthEvent(event, session) {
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
    this.profile = null;
    this.profileChecked = false;
    this.usernameDeferred = false;
    this.characters = null;
    DeviceStorage.clearLegacySaves();
    this.sessionTask = this.loadAccount(session.user.id);
    return this.sessionTask;
  }

  async loadAccount(userId) {
    const result = await ProfileService.getProfile(userId);
    if (this.user?.id !== userId) return;
    if (result.ok) {
      this.profile = result.profile;
      this.profileChecked = true;
    }
    this.server.connect();
  }

  loadCharacters() {
    if (this.charactersTask) return this.charactersTask;
    this.charactersTask = this.server.request('slots').then((reply) => {
      this.charactersTask = null;
      if (reply.ok) this.applyCharacters(reply.data);
      return reply;
    });
    return this.charactersTask;
  }

  applyCharacters(list) {
    this.characters = Array.isArray(list) ? list : [];
    this.game.currentState?.onSavesChanged?.();
  }

  character(slot) {
    return this.characters?.find((entry) => entry.slot === slot) ?? null;
  }

  get hasCharacters() {
    return (this.characters?.length ?? 0) > 0;
  }

  async createCharacter(slot, classId) {
    const reply = await this.server.request('newCharacter', { slot, classId });
    if (reply.ok) this.applyCharacters(reply.data);
    return reply;
  }

  async deleteCharacter(slot) {
    const reply = await this.server.request('deleteCharacter', { slot });
    if (reply.ok) this.applyCharacters(reply.data);
    return reply;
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
    try {
      this.game.leaveSolo();
      const result = await ProfileService.deleteAccount();
      if (!result.ok) return result;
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
      if (this.server.connected) this.server.request('refreshProfile');
    }
    return created;
  }

  async signOut() {
    if (!this.user || this.signingOut) return { ok: true };
    this.signingOut = true;
    try {
      this.game.leaveSolo();
      const result = await AuthService.signOut();
      this.applySignedOut();
      return result;
    } finally {
      this.signingOut = false;
    }
  }

  applySignedOut() {
    if (!this.user) return;
    this.server.disconnect();
    this.user = null;
    this.profile = null;
    this.profileChecked = false;
    this.sessionTask = null;
    this.characters = null;
    this.social.reset();
    this.game.onSignedOut();
  }

  reconnectServer() {
    if (this.signedIn) this.server.connect();
  }

  onServerStatus(status) {
    if (status !== 'connected') this.social.reset();
    if (status === 'connected') this.loadCharacters();
    if (status === 'kicked') this.leaveForNotice('elsewhere');
    if (status === 'outdated') this.leaveForNotice('outdated');
  }

  leaveForNotice(kind) {
    const { game } = this;
    game.leaveSolo();
    game.leaveMatch();
    game.run = null;
    game.suspended = null;
    game.changeState('ServerNotice', { kind });
  }

  deferUsername() {
    this.usernameDeferred = true;
  }

  nextRoute() {
    if (this.pendingRoute) {
      const route = this.pendingRoute;
      this.pendingRoute = null;
      return route;
    }
    if (!this.signedIn) return null;
    if (this.profileChecked && !this.profile && !this.usernameDeferred) return { state: 'Username', params: {} };
    if (this.server.status === 'unavailable' || this.server.status === 'unauthorized') return { state: 'ServerNotice', params: { kind: 'unavailable' } };
    if (this.social.lobby) return { state: 'Lobby', params: {} };
    return null;
  }

  route() {
    const next = this.nextRoute();
    if (!next) return false;
    this.game.changeState(next.state, next.params);
    return true;
  }
}
