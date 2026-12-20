import { CONFIG } from '../../data/config.js';
import { OnlineText } from './OnlineText.js';

export class SocialState {
  constructor(online) {
    this.online = online;
    this.players = new Map();
    this.lobby = null;
    this.incoming = [];
    this.outgoing = new Map();
    this.notices = [];
  }

  static now() {
    return performance.now() / 1000;
  }

  reset() {
    this.players.clear();
    this.lobby = null;
    this.incoming = [];
    this.outgoing.clear();
  }

  get selfId() {
    return this.online.user?.id ?? null;
  }

  get self() {
    return this.players.get(this.selfId) ?? null;
  }

  get others() {
    const order = { lobby: 0, match: 0, solo: 0, online: 0, offline: 1 };
    return [...this.players.values()]
      .filter((player) => player.userId !== this.selfId)
      .sort((a, b) => order[a.status] - order[b.status] || a.username.localeCompare(b.username));
  }

  get isHost() {
    return this.lobby?.hostId === this.selfId;
  }

  get busy() {
    return this.lobby !== null;
  }

  handle(type, message) {
    if (type === 'players') {
      this.players = new Map(message.map((entry) => [entry.userId, entry]));
      this.outgoing.clear();
      this.incoming = [];
    }
    if (type === 'player') this.players.set(message.userId, message);
    if (type === 'incoming') this.receive(message);
    if (type === 'requestClosed') this.closed(message);
    if (type === 'lobby') this.lobbyChanged(message);
  }

  receive(request) {
    this.incoming = this.incoming.filter((entry) => entry.id !== request.id);
    this.incoming.push({ ...request, expiresAt: SocialState.now() + request.expiresIn });
  }

  closed({ id, kind, reason, name, outgoing }) {
    this.incoming = this.incoming.filter((entry) => entry.id !== id);
    [...this.outgoing].filter(([, entry]) => entry.requestId === id).forEach(([userId]) => this.outgoing.delete(userId));
    const key = SocialState.noticeKey(reason, outgoing);
    if (key) this.notify(key, { name, kind });
  }

  static noticeKey(reason, outgoing) {
    const keys = {
      accepted: outgoing ? 'noticeAccepted' : null,
      declined: outgoing ? 'noticeDeclined' : null,
      expired: outgoing ? 'noticeExpiredOut' : 'noticeExpiredIn',
      busy: outgoing ? 'noticeBusy' : null,
      cancelled: outgoing ? null : 'noticeCancelled',
      offline: outgoing ? 'noticeOffline' : null,
      lobbyFull: outgoing ? 'noticeLobbyFull' : null,
    };
    return keys[reason] ?? null;
  }

  lobbyChanged({ lobby, reason, name }) {
    this.lobby = lobby;
    if (lobby) lobby.receivedAt = SocialState.now();
    if (lobby) lobby.invited.forEach((entry) => {
      if (!this.outgoing.has(entry.userId)) this.outgoing.set(entry.userId, { requestId: null, kind: 'boss', expiresAt: null });
    });
    if (reason === 'disbanded') this.notify('noticeDisbanded', { name });
  }

  notify(key, values = {}) {
    this.notices.push(OnlineText.pick(key, this.online.simple, values));
  }

  takeNotice() {
    return this.notices.shift() ?? null;
  }

  pending(userId) {
    const entry = this.outgoing.get(userId);
    if (!entry) return null;
    if (this.lobby && entry.kind === 'boss' && !this.lobby.invited.some((invited) => invited.userId === userId)) {
      this.outgoing.delete(userId);
      return null;
    }
    return entry;
  }

  startsIn() {
    const startsIn = this.lobby?.startsIn;
    if (startsIn === null || startsIn === undefined || this.lobby.match) return null;
    return Math.max(0, startsIn - (SocialState.now() - this.lobby.receivedAt));
  }

  secondsLeft(expiresAt) {
    return expiresAt === null ? null : Math.max(0, Math.ceil(expiresAt - SocialState.now()));
  }

  canInvite(player) {
    if (!['online', 'solo'].includes(player.status) || this.pending(player.userId)) return false;
    if (!this.lobby) return true;
    const pending = this.lobby.invited.length;
    return this.lobby.kind === 'boss' && this.isHost && this.lobby.members.length + pending < this.lobby.capacity;
  }

  canChallenge(player) {
    return !this.lobby && ['online', 'solo'].includes(player.status) && !this.pending(player.userId);
  }

  async ask(type, payload = {}) {
    const reply = await this.online.server.request(type, payload);
    if (!reply.ok) this.notify(OnlineText.has(reply.error) ? reply.error : 'unknown');
    return reply;
  }

  async invite(userId) {
    this.outgoing.set(userId, { requestId: null, kind: 'boss', expiresAt: SocialState.now() + this.expiry });
    const reply = await this.ask('invite', { userId });
    if (!reply.ok) {
      this.outgoing.delete(userId);
      return reply;
    }
    this.outgoing.set(userId, { requestId: reply.data.requestId, kind: 'boss', expiresAt: SocialState.now() + this.expiry });
    return reply;
  }

  async challenge(userId) {
    this.outgoing.set(userId, { requestId: null, kind: 'pvp', expiresAt: SocialState.now() + this.expiry });
    const reply = await this.ask('challenge', { userId });
    if (!reply.ok) {
      this.outgoing.delete(userId);
      return reply;
    }
    this.outgoing.set(userId, { requestId: reply.data.requestId, kind: 'pvp', expiresAt: SocialState.now() + reply.data.expiresIn });
    return reply;
  }

  get expiry() {
    return CONFIG.net.social.requestExpiry;
  }

  async respond(request, accept) {
    this.incoming = this.incoming.filter((entry) => entry.id !== request.id);
    return this.ask('respond', { requestId: request.id, accept });
  }

  leaveLobby() {
    return this.ask('leaveLobby');
  }

  expire() {
    const now = SocialState.now();
    this.incoming = this.incoming.filter((entry) => entry.expiresAt > now);
  }
}
