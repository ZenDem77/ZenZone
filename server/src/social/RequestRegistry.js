import { randomUUID } from 'node:crypto';
import { CONFIG } from '../../../data/config.js';

export class RequestRegistry {
  constructor(onExpire) {
    this.onExpire = onExpire;
    this.requests = new Map();
  }

  get count() {
    return this.requests.size;
  }

  open(kind, fromId, toId, lobbyId = null) {
    const expiry = CONFIG.net.social.requestExpiry;
    const request = { id: randomUUID(), kind, fromId, toId, lobbyId, expiresAt: Date.now() + expiry * 1000 };
    request.timer = setTimeout(() => {
      if (this.close(request.id)) this.onExpire(request);
    }, expiry * 1000);
    this.requests.set(request.id, request);
    return request;
  }

  get(id) {
    return this.requests.get(id) ?? null;
  }

  close(id) {
    const request = this.requests.get(id);
    if (!request) return null;
    clearTimeout(request.timer);
    this.requests.delete(id);
    return request;
  }

  between(fromId, toId) {
    return [...this.requests.values()].find((request) => request.fromId === fromId && request.toId === toId) ?? null;
  }

  incoming(userId) {
    return [...this.requests.values()].filter((request) => request.toId === userId);
  }

  outgoing(userId) {
    return [...this.requests.values()].filter((request) => request.fromId === userId);
  }

  forLobby(lobbyId) {
    return [...this.requests.values()].filter((request) => request.lobbyId === lobbyId);
  }

  secondsLeft(request) {
    return Math.max(0, (request.expiresAt - Date.now()) / 1000);
  }
}
