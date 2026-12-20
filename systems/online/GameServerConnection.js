import { CONFIG } from '../../data/config.js';
import { SupabaseClient } from './SupabaseClient.js';

export class GameServerConnection {
  constructor({ getToken, onStatus, onMessage }) {
    this.getToken = getToken;
    this.onStatus = onStatus;
    this.onMessage = onMessage;
    this.status = 'idle';
    this.library = null;
    this.serverUrl = null;
    this.room = null;
    this.attempt = 0;
    this.retryTimer = null;
    this.pingTimer = null;
    this.retryAt = null;
    this.latency = null;
    this.requests = new Map();
    this.nextRequestId = 1;
  }

  get connected() {
    return this.status === 'connected';
  }

  setStatus(status) {
    if (this.status === status) return;
    this.status = status;
    this.onStatus(status);
  }

  async load() {
    if (this.library) return true;
    const env = SupabaseClient.env;
    if (!env?.serverUrl) return false;
    try {
      this.library = await SupabaseClient.importModule(CONFIG.net.vendorModule);
      this.serverUrl = env.serverUrl;
      return true;
    } catch {
      return false;
    }
  }

  async connect() {
    const attempt = ++this.attempt;
    this.clearTimers();
    this.leaveRoom();
    if (!await this.load()) {
      this.setStatus('disabled');
      return;
    }
    this.setStatus('connecting');
    try {
      const room = await this.join(attempt);
      if (attempt !== this.attempt) {
        room.leave();
        return;
      }
      this.bindRoom(room);
      this.setStatus('connected');
    } catch (error) {
      if (attempt !== this.attempt) return;
      this.handleJoinError(error);
    }
  }

  async join(attempt) {
    const token = await this.getToken();
    if (!token) throw Object.assign(new Error('no token'), { code: CONFIG.net.errorCodes.unauthorized });
    if (attempt !== this.attempt) throw new Error('stale');
    const client = new this.library.Client(this.serverUrl);
    client.auth.token = token;
    return this.withTimeout(client.joinOrCreate(CONFIG.net.homeRoom, { protocolVersion: CONFIG.net.protocolVersion }));
  }

  async createClient() {
    if (!await this.load()) throw new Error('no server');
    const token = await this.getToken();
    if (!token) throw Object.assign(new Error('no token'), { code: CONFIG.net.errorCodes.unauthorized });
    const client = new this.library.Client(this.serverUrl);
    client.auth.token = token;
    return client;
  }

  withTimeout(promise) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('timeout')), CONFIG.net.connectTimeout * 1000);
      promise.then((value) => {
        clearTimeout(timer);
        resolve(value);
      }, (error) => {
        clearTimeout(timer);
        reject(error);
      });
    });
  }

  handleJoinError(error) {
    const { outdated, unauthorized } = CONFIG.net.errorCodes;
    if (error?.code === outdated) {
      this.setStatus('outdated');
      return;
    }
    if (error?.code === unauthorized) {
      this.setStatus('unauthorized');
      return;
    }
    this.setStatus('unavailable');
    this.scheduleRetry();
  }

  bindRoom(room) {
    this.room = room;
    room.onMessage('welcome', () => {});
    room.onMessage('reply', (reply) => this.settle(reply));
    CONFIG.net.social.messages.forEach((type) => room.onMessage(type, (message) => this.onMessage(type, message)));
    room.onMessage('pong', ({ sentAt }) => {
      this.latency = (performance.now() - sentAt) / 1000;
    });
    room.onLeave((code) => this.onRoomLeft(room, code));
    this.ping();
    this.pingTimer = setInterval(() => this.ping(), CONFIG.net.pingInterval * 1000);
  }

  request(type, payload = {}) {
    if (!this.room) return Promise.resolve({ ok: false, error: 'serverUnavailable' });
    const id = this.nextRequestId++;
    return new Promise((resolve) => {
      const timer = setTimeout(() => this.settle({ id, ok: false, error: 'serverUnavailable' }), CONFIG.net.connectTimeout * 1000);
      this.requests.set(id, { resolve, timer });
      this.room.send('request', { ...payload, type, id });
    });
  }

  settle(reply) {
    const pending = this.requests.get(reply?.id);
    if (!pending) return;
    this.requests.delete(reply.id);
    clearTimeout(pending.timer);
    pending.resolve(reply);
  }

  failRequests() {
    [...this.requests.keys()].forEach((id) => this.settle({ id, ok: false, error: 'serverUnavailable' }));
  }

  ping() {
    this.room?.send('ping', performance.now());
  }

  onRoomLeft(room, code) {
    if (room !== this.room) return;
    this.room = null;
    this.clearTimers();
    this.failRequests();
    if (code === CONFIG.net.closeCodes.elsewhere) {
      this.setStatus('kicked');
      return;
    }
    this.setStatus('unavailable');
    this.scheduleRetry();
  }

  scheduleRetry() {
    clearTimeout(this.retryTimer);
    this.retryAt = performance.now() / 1000 + CONFIG.net.retryInterval;
    this.retryTimer = setTimeout(() => this.connect(), CONFIG.net.retryInterval * 1000);
  }

  get retryIn() {
    return this.retryAt === null ? null : Math.max(0, this.retryAt - performance.now() / 1000);
  }

  disconnect() {
    this.attempt++;
    this.clearTimers();
    this.leaveRoom();
    this.failRequests();
    this.latency = null;
    this.setStatus('idle');
  }

  leaveRoom() {
    const { room } = this;
    this.room = null;
    room?.leave();
  }

  clearTimers() {
    clearTimeout(this.retryTimer);
    clearInterval(this.pingTimer);
    this.retryTimer = null;
    this.pingTimer = null;
  }
}
