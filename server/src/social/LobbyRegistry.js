import { randomUUID } from 'node:crypto';
import { CONFIG } from '../../../data/config.js';
import { COOP_BOSS_ORDER } from '../../../data/bosses.js';

export class LobbyRegistry {
  constructor() {
    this.lobbies = new Map();
    this.byUser = new Map();
  }

  get count() {
    return this.lobbies.size;
  }

  of(userId) {
    return this.byUser.get(userId) ?? null;
  }

  create(kind, hostId) {
    const lobby = { id: randomUUID(), kind, hostId, members: [], bossId: COOP_BOSS_ORDER[0], mode: kind === 'pvp' ? CONFIG.pvp.modes[0] : null, picks: new Map(), ready: new Set(), match: null, startsAt: null, startTimer: null };
    this.lobbies.set(lobby.id, lobby);
    this.add(lobby, hostId);
    return lobby;
  }

  get(id) {
    return this.lobbies.get(id) ?? null;
  }

  capacity(lobby) {
    return CONFIG.net.social.lobbySize[lobby.kind];
  }

  isFull(lobby, pending = 0) {
    return lobby.members.length + pending >= this.capacity(lobby);
  }

  add(lobby, userId) {
    lobby.members.push(userId);
    this.byUser.set(userId, lobby);
  }

  remove(userId) {
    const lobby = this.of(userId);
    if (!lobby) return null;
    this.byUser.delete(userId);
    lobby.members = lobby.members.filter((member) => member !== userId);
    lobby.picks.delete(userId);
    lobby.ready.delete(userId);
    const disbanded = lobby.hostId === userId || lobby.members.length === 0 || lobby.kind === 'pvp';
    if (disbanded) this.disband(lobby);
    return { lobby, disbanded };
  }

  disband(lobby) {
    clearTimeout(lobby.startTimer);
    lobby.startTimer = null;
    lobby.startsAt = null;
    lobby.members.forEach((member) => this.byUser.delete(member));
    this.lobbies.delete(lobby.id);
  }
}
