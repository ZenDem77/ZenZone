import { CONFIG } from '../../data/config.js';

export class SessionRegistry {
  constructor() {
    this.sessions = new Map();
  }

  get count() {
    return this.sessions.size;
  }

  claim(userId, client) {
    const previous = this.sessions.get(userId);
    this.sessions.set(userId, client);
    if (!previous || previous === client) return false;
    previous.leave(CONFIG.net.closeCodes.elsewhere);
    return true;
  }

  release(userId, client) {
    if (this.sessions.get(userId) !== client) return false;
    this.sessions.delete(userId);
    return true;
  }

  has(userId) {
    return this.sessions.has(userId);
  }

  clientOf(userId) {
    return this.sessions.get(userId) ?? null;
  }

  clients() {
    return [...this.sessions.values()];
  }

  owns(userId, client) {
    return this.sessions.get(userId) === client;
  }
}
