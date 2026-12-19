import { matchMaker } from '@colyseus/core';
import { CONFIG } from '../../../data/config.js';
import { COOP_BOSSES } from '../../../data/bosses.js';
import { getClass } from '../../../data/classes.js';

export class SocialService {
  constructor({ sessions, solo, directory, lobbies, requests, characters }) {
    this.characters = characters;
    this.sessions = sessions;
    this.solo = solo;
    this.directory = directory;
    this.lobbies = lobbies;
    this.requests = requests;
  }

  static fail(code) {
    return Object.assign(new Error(code), { code });
  }

  status(userId) {
    if (!this.sessions.has(userId)) return 'offline';
    const lobby = this.lobbies.of(userId);
    if (lobby?.match?.active.has(userId)) return 'match';
    if (lobby) return 'lobby';
    if (this.solo.active(userId)) return 'solo';
    return 'online';
  }

  isBusy(userId) {
    return ['lobby', 'match'].includes(this.status(userId));
  }

  entry(userId) {
    const player = this.directory.get(userId);
    return player ? { ...player, status: this.status(userId) } : null;
  }

  name(userId) {
    return this.directory.get(userId)?.username ?? null;
  }

  send(userId, type, message) {
    this.sessions.clientOf(userId)?.send(type, message);
  }

  broadcast(userId) {
    const entry = this.entry(userId);
    if (!entry) return;
    this.sessions.clients().forEach((client) => client.send('player', entry));
  }

  async online(client) {
    const { userId } = client.auth;
    await this.directory.refresh(userId).catch((error) => console.error(`directory ${error.message}`));
    if (!this.sessions.owns(userId, client)) return;
    client.send('players', this.directory.all().map((player) => this.entry(player.userId)));
    const lobby = this.lobbies.of(userId);
    client.send('lobby', { lobby: lobby ? this.lobbyView(lobby) : null, reason: 'restored' });
    this.requests.incoming(userId).forEach((request) => client.send('incoming', this.incomingView(request)));
    this.broadcast(userId);
  }

  offline(userId) {
    this.requests.incoming(userId).forEach((request) => this.closeRequest(request, 'offline', request.fromId));
    this.requests.outgoing(userId).forEach((request) => this.closeRequest(request, 'cancelled', request.toId));
    const lobby = this.lobbies.of(userId);
    if (lobby && !lobby.match?.active.has(userId)) this.leaveLobby(userId);
    this.broadcast(userId);
  }

  async refreshProfile(userId) {
    await this.directory.refresh(userId);
    this.broadcast(userId);
    return this.entry(userId);
  }

  presenceChanged(userId) {
    this.broadcast(userId);
  }

  lobbyView(lobby) {
    return {
      id: lobby.id,
      kind: lobby.kind,
      hostId: lobby.hostId,
      capacity: this.lobbies.capacity(lobby),
      members: lobby.members.map((userId) => ({ userId, username: this.name(userId), pick: lobby.picks.get(userId) ?? null, ready: lobby.ready.has(userId) })),
      bossId: lobby.bossId,
      mode: lobby.mode,
      startsIn: lobby.startsAt === null ? null : Math.max(0, (lobby.startsAt - Date.now()) / 1000),
      match: lobby.match ? { roomId: lobby.match.roomId, active: [...lobby.match.active] } : null,
      invited: this.requests.forLobby(lobby.id).map((request) => ({ userId: request.toId, username: this.name(request.toId) })),
    };
  }

  pushLobby(lobby, reason) {
    const view = this.lobbyView(lobby);
    lobby.members.forEach((member) => this.send(member, 'lobby', { lobby: view, reason }));
  }

  incomingView(request) {
    return {
      id: request.id,
      kind: request.kind,
      from: { userId: request.fromId, username: this.name(request.fromId) },
      expiresIn: this.requests.secondsLeft(request),
    };
  }

  closeRequest(request, reason, notifyId) {
    if (!this.requests.close(request.id)) return;
    const otherId = notifyId === request.fromId ? request.toId : request.fromId;
    this.send(notifyId, 'requestClosed', { id: request.id, kind: request.kind, reason, name: this.name(otherId), outgoing: notifyId === request.fromId });
    const lobby = request.lobbyId ? this.lobbies.get(request.lobbyId) : null;
    if (lobby) this.pushLobby(lobby, 'invites');
  }

  expired(request) {
    [request.fromId, request.toId].forEach((userId) => {
      const otherId = userId === request.fromId ? request.toId : request.fromId;
      this.send(userId, 'requestClosed', { id: request.id, kind: request.kind, reason: 'expired', name: this.name(otherId), outgoing: userId === request.fromId });
    });
    const lobby = request.lobbyId ? this.lobbies.get(request.lobbyId) : null;
    if (lobby) this.pushLobby(lobby, 'invites');
  }

  closeAsBusy(userId) {
    this.requests.incoming(userId).forEach((request) => this.closeRequest(request, 'busy', request.fromId));
    this.requests.outgoing(userId).filter((request) => request.kind === 'pvp').forEach((request) => this.closeRequest(request, 'cancelled', request.toId));
  }

  checkTarget(userId, targetId) {
    if (!this.directory.get(userId)) throw SocialService.fail('noUsername');
    if (userId === targetId) throw SocialService.fail('selfInvite');
    if (!this.directory.get(targetId)) throw SocialService.fail('notFound');
    if (!this.sessions.has(targetId)) throw SocialService.fail('playerOffline');
    if (this.isBusy(targetId)) throw SocialService.fail('playerBusy');
    if (this.requests.between(userId, targetId)) throw SocialService.fail('alreadyInvited');
  }

  createLobby(userId) {
    if (!this.directory.get(userId)) throw SocialService.fail('noUsername');
    if (this.isBusy(userId)) throw SocialService.fail('youAreBusy');
    const lobby = this.lobbies.create('boss', userId);
    this.closeAsBusy(userId);
    this.pushLobby(lobby, 'created');
    this.broadcast(userId);
    return this.lobbyView(lobby);
  }

  invite(userId, targetId) {
    this.checkTarget(userId, targetId);
    const current = this.lobbies.of(userId);
    if (current && (current.kind !== 'boss' || current.hostId !== userId)) throw SocialService.fail('notHost');
    if (current?.match) throw SocialService.fail('runInProgress');
    if (current && this.lobbies.isFull(current, this.requests.forLobby(current.id).length)) throw SocialService.fail('lobbyFull');
    const lobby = current ?? this.lobbies.get(this.createLobby(userId).id);
    const request = this.requests.open('boss', userId, targetId, lobby.id);
    this.send(targetId, 'incoming', this.incomingView(request));
    this.pushLobby(lobby, 'invites');
    return { requestId: request.id, lobby: this.lobbyView(lobby) };
  }

  challenge(userId, targetId) {
    this.checkTarget(userId, targetId);
    if (this.isBusy(userId)) throw SocialService.fail('youAreBusy');
    const request = this.requests.open('pvp', userId, targetId);
    this.send(targetId, 'incoming', this.incomingView(request));
    return { requestId: request.id, expiresIn: this.requests.secondsLeft(request) };
  }

  cancel(userId, id) {
    const request = this.requests.get(id);
    if (!request || request.fromId !== userId) throw SocialService.fail('requestGone');
    this.closeRequest(request, 'cancelled', request.toId);
    return {};
  }

  async respond(userId, id, accept) {
    const request = this.requests.get(id);
    if (!request || request.toId !== userId) throw SocialService.fail('requestGone');
    if (!accept) {
      this.closeRequest(request, 'declined', request.fromId);
      return { lobby: null };
    }
    if (this.isBusy(userId)) {
      this.closeRequest(request, 'busy', request.fromId);
      throw SocialService.fail('youAreBusy');
    }
    const lobby = request.kind === 'boss' ? this.lobbies.get(request.lobbyId) : null;
    if (request.kind === 'boss' && (!lobby || lobby.match)) {
      this.requests.close(id);
      throw SocialService.fail('requestGone');
    }
    if (request.kind === 'pvp' && (!this.sessions.has(request.fromId) || this.isBusy(request.fromId))) {
      this.requests.close(id);
      throw SocialService.fail('senderBusy');
    }
    if (lobby && this.lobbies.isFull(lobby)) {
      this.closeRequest(request, 'lobbyFull', request.fromId);
      throw SocialService.fail('lobbyFull');
    }
    this.closeRequest(request, 'accepted', request.fromId);
    await this.solo.closeFor(userId, CONFIG.net.closeCodes.replaced);
    const joined = lobby ?? this.lobbies.create('pvp', request.fromId);
    if (!lobby) this.closeAsBusy(request.fromId);
    this.lobbies.add(joined, userId);
    this.closeAsBusy(userId);
    this.pushLobby(joined, 'joined');
    joined.members.forEach((member) => this.broadcast(member));
    return { lobby: this.lobbyView(joined) };
  }

  setupLobby(userId, { host = false, kind = 'boss' } = {}) {
    const lobby = this.lobbies.of(userId);
    if (!lobby || (kind !== 'any' && lobby.kind !== kind)) throw SocialService.fail('requestGone');
    if (host && lobby.hostId !== userId) throw SocialService.fail('notHost');
    if (lobby.match) throw SocialService.fail('runInProgress');
    return lobby;
  }

  setBoss(userId, bossId) {
    const lobby = this.setupLobby(userId, { host: true });
    if (!COOP_BOSSES[bossId]) throw SocialService.fail('unknown');
    lobby.bossId = bossId;
    lobby.ready.clear();
    this.pushLobby(lobby, 'setup');
    return { lobby: this.lobbyView(lobby) };
  }

  async pickSlot(userId, slot) {
    const lobby = this.setupLobby(userId, { kind: 'any' });
    if (lobby.kind === 'pvp' && lobby.mode !== 'save') throw SocialService.fail('wrongMode');
    const record = Number.isInteger(slot) ? await this.characters.get(userId, slot) : null;
    if (!record) throw SocialService.fail('noCharacterInSlot');
    if (this.lobbies.of(userId) !== lobby || lobby.match) throw SocialService.fail('runInProgress');
    if (lobby.kind === 'pvp' && lobby.mode !== 'save') throw SocialService.fail('wrongMode');
    return this.setPick(lobby, userId, { slot, classId: record.classId, level: record.level });
  }

  pickFighter(userId, classId, level) {
    const lobby = this.setupLobby(userId, { kind: 'pvp' });
    if (lobby.mode !== 'standard') throw SocialService.fail('wrongMode');
    const { min, max } = CONFIG.pvp.levels;
    if (!getClass(classId) || !Number.isInteger(level) || level < min || level > max) throw SocialService.fail('badPick');
    return this.setPick(lobby, userId, { slot: null, classId, level });
  }

  setPick(lobby, userId, pick) {
    lobby.picks.set(userId, pick);
    lobby.ready.delete(userId);
    this.cancelStart(lobby);
    this.pushLobby(lobby, 'setup');
    return { lobby: this.lobbyView(lobby) };
  }

  setMode(userId, mode) {
    const lobby = this.setupLobby(userId, { host: true, kind: 'pvp' });
    if (!CONFIG.pvp.modes.includes(mode)) throw SocialService.fail('badPick');
    lobby.mode = mode;
    lobby.picks.clear();
    lobby.ready.clear();
    this.cancelStart(lobby);
    this.pushLobby(lobby, 'setup');
    return { lobby: this.lobbyView(lobby) };
  }

  setReady(userId, ready) {
    const lobby = this.setupLobby(userId, { kind: 'any' });
    if (ready && !lobby.picks.has(userId)) throw SocialService.fail('pickSlotFirst');
    if (ready) lobby.ready.add(userId);
    else lobby.ready.delete(userId);
    if (lobby.kind === 'pvp') this.updateStart(lobby);
    this.pushLobby(lobby, 'setup');
    return { lobby: this.lobbyView(lobby) };
  }

  updateStart(lobby) {
    const allReady = lobby.members.length === CONFIG.net.social.lobbySize.pvp && lobby.members.every((member) => lobby.ready.has(member) && lobby.picks.has(member));
    if (!allReady) {
      this.cancelStart(lobby);
      return;
    }
    if (lobby.startTimer) return;
    lobby.startsAt = Date.now() + CONFIG.pvp.startDelay * 1000;
    lobby.startTimer = setTimeout(() => {
      lobby.startTimer = null;
      this.startPvp(lobby).catch((error) => console.error(`pvp start: ${error.message}`));
    }, CONFIG.pvp.startDelay * 1000);
  }

  cancelStart(lobby) {
    clearTimeout(lobby.startTimer);
    lobby.startTimer = null;
    lobby.startsAt = null;
  }

  async startPvp(lobby) {
    lobby.startsAt = null;
    if (this.lobbies.get(lobby.id) !== lobby || lobby.match) return;
    const ready = lobby.members.length === CONFIG.net.social.lobbySize.pvp && lobby.members.every((member) => lobby.ready.has(member) && lobby.picks.has(member));
    if (!ready) {
      this.pushLobby(lobby, 'setup');
      return;
    }
    const participants = lobby.members.map((member) => ({ userId: member, ...lobby.picks.get(member) }));
    lobby.match = { roomId: null, active: new Set(lobby.members) };
    try {
      const room = await matchMaker.createRoom(CONFIG.net.pvpRoom, { lobbyId: lobby.id, mode: lobby.mode, participants });
      lobby.match.roomId = room.roomId;
    } catch (error) {
      lobby.match = null;
      lobby.ready.clear();
      this.pushLobby(lobby, 'setup');
      throw error;
    }
    this.pushLobby(lobby, 'started');
    lobby.members.forEach((member) => this.broadcast(member));
  }

  async startRun(userId) {
    const lobby = this.setupLobby(userId, { host: true });
    if (lobby.members.length < CONFIG.coop.minPlayers) throw SocialService.fail('notEnoughPlayers');
    if (!lobby.members.every((member) => lobby.picks.has(member) && lobby.ready.has(member))) throw SocialService.fail('notAllReady');
    this.requests.forLobby(lobby.id).forEach((request) => this.closeRequest(request, 'cancelled', request.toId));
    const participants = lobby.members.map((member) => ({ userId: member, slot: lobby.picks.get(member).slot }));
    lobby.match = { roomId: null, active: new Set(lobby.members) };
    try {
      const room = await matchMaker.createRoom(CONFIG.net.coopRoom, { lobbyId: lobby.id, bossId: lobby.bossId, participants });
      lobby.match.roomId = room.roomId;
    } catch (error) {
      lobby.match = null;
      throw error;
    }
    this.pushLobby(lobby, 'started');
    lobby.members.forEach((member) => this.broadcast(member));
    return { lobby: this.lobbyView(lobby) };
  }

  leftMatch(lobbyId, userId) {
    const lobby = this.lobbies.get(lobbyId);
    if (!lobby?.match) return;
    lobby.match.active.delete(userId);
    this.pushLobby(lobby, 'match');
    this.broadcast(userId);
  }

  matchEnded(lobbyId, roomId) {
    const lobby = this.lobbies.get(lobbyId);
    if (!lobby?.match || lobby.match.roomId !== roomId) return;
    const players = [...lobby.match.active];
    lobby.match = null;
    lobby.ready.clear();
    this.pushLobby(lobby, 'ended');
    players.forEach((member) => this.broadcast(member));
  }

  leaveLobby(userId) {
    if (this.lobbies.of(userId)?.match?.active.has(userId)) throw SocialService.fail('runInProgress');
    const result = this.lobbies.remove(userId);
    if (!result) return { lobby: null };
    const { lobby, disbanded } = result;
    this.send(userId, 'lobby', { lobby: null, reason: 'left' });
    if (disbanded) {
      this.requests.forLobby(lobby.id).forEach((request) => this.closeRequest(request, 'cancelled', request.toId));
      lobby.members.forEach((member) => {
        this.send(member, 'lobby', { lobby: null, reason: 'disbanded', name: this.name(userId) });
        this.broadcast(member);
      });
    } else {
      this.pushLobby(lobby, 'left');
    }
    this.broadcast(userId);
    return { lobby: null };
  }
}
