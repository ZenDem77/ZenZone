import { randomInt } from 'node:crypto';
import { Room, ServerError } from '@colyseus/core';
import { CONFIG } from '../../../data/config.js';
import { PvpGame } from '../../../world/PvpGame.js';
import { SnapshotWriter } from '../../../net/SnapshotWriter.js';
import { EntityIds } from '../../../net/EntityIds.js';
import { NetCodec } from '../../../net/NetCodec.js';
import { InputQueue } from './InputQueue.js';
import { RoomAuth } from './RoomAuth.js';

export class PvpRoom extends Room {
  static services = null;

  async onCreate({ lobbyId, mode, participants }) {
    this.lobbyId = lobbyId;
    this.mode = mode;
    this.participants = participants;
    this.maxClients = participants.length;
    this.maxMessagesPerSecond = CONFIG.net.server.maxMessagesPerSecond;
    this.autoDispose = false;
    this.registry = new EntityIds();
    this.seats = new Map(participants.map(({ userId }) => [userId, { client: null, inputs: new InputQueue(), writer: null, joined: false, left: false, dropTimer: null, forfeits: 0 }]));
    this.events = [];
    this.running = false;
    this.finished = false;
    this.accumulator = 0;
    this.onMessage('input', (client, frames) => this.seatOf(client)?.inputs.push(frames));
    this.onMessage('leave', (client) => {
      this.quit(client);
      client.leave(CONFIG.net.closeCodes.finished);
    });
    const specs = await Promise.all(participants.map((participant) => this.specOf(participant)));
    this.game = new PvpGame({
      participants: participants.map(({ userId }, index) => ({ userId, spec: specs[index] })),
      mode,
      seed: randomInt(2 ** 31),
    });
    this.game.events.listen((type, data) => this.events.push({ tick: this.game.tick, type, data: NetCodec.encodeEvent(data, this.registry.idOf) }));
    this.joinTimer = this.clock.setTimeout(() => this.begin(), CONFIG.pvp.joinTimeout * 1000);
  }

  async specOf({ userId, slot, classId, level }) {
    if (this.mode !== 'save') return { classId, level };
    const record = await PvpRoom.services.characters.get(userId, slot);
    if (!record) throw new Error('missing character');
    return { classId: record.classId, level: record.level, levelProgress: record.levelProgress, inventory: record.inventory, difficulty: record.difficulty };
  }

  async onAuth(client, options, context) {
    const auth = await RoomAuth.verify(PvpRoom.services.tokens, options, context);
    const seat = this.seats.get(auth.userId);
    if (!seat || seat.left) throw new ServerError(CONFIG.net.errorCodes.unauthorized, 'not in this match');
    return auth;
  }

  seatOf(client) {
    return this.seats.get(client.auth?.userId) ?? null;
  }

  onJoin(client) {
    const seat = this.seatOf(client);
    seat.client = client;
    seat.joined = true;
    this.attach(client, seat);
    if ([...this.seats.values()].every((entry) => entry.joined)) this.begin();
  }

  attach(client, seat) {
    seat.writer = new SnapshotWriter(this.registry);
    client.send('pvpStarted', { mode: this.mode, members: this.memberInfo() });
    if (this.running) this.sendSnapshot(client, seat);
  }

  memberInfo() {
    const { directory } = PvpRoom.services;
    return this.game.members.map(({ userId, spec }) => ({ userId, username: directory.get(userId)?.username ?? null, classId: spec.classId, level: spec.level }));
  }

  begin() {
    if (this.running) return;
    this.running = true;
    this.joinTimer?.clear();
    const missing = [...this.seats.entries()].filter(([, seat]) => !seat.joined).map(([userId]) => userId);
    if (missing.length === this.seats.size) {
      this.abandon();
      return;
    }
    missing.forEach((userId) => this.game.forfeit(userId));
    this.setSimulationInterval((deltaTime) => this.advance(deltaTime / 1000), 1000 / CONFIG.loop.updatesPerSecond);
    this.seats.forEach((seat) => {
      if (seat.client) this.sendSnapshot(seat.client, seat);
    });
  }

  abandon() {
    this.finished = true;
    PvpRoom.services.social.matchEnded(this.lobbyId, this.roomId);
    this.disconnect();
  }

  advance(seconds) {
    const step = 1 / CONFIG.loop.updatesPerSecond;
    this.accumulator = Math.min(this.accumulator + seconds, CONFIG.loop.maxFrameTime);
    while (this.accumulator >= step) {
      this.accumulator -= step;
      this.update();
    }
  }

  update() {
    if (this.finished) return;
    const frames = new Map();
    this.seats.forEach((seat, userId) => {
      if (seat.client) frames.set(userId, seat.inputs.next(this.game.clock));
    });
    this.game.update(frames);
    if (this.game.tick % CONFIG.net.snapshot.every === 0 || this.game.end) this.broadcastSnapshots();
    if (this.game.end) this.finish();
  }

  broadcastSnapshots() {
    this.seats.forEach((seat) => {
      if (seat.client) this.sendSnapshot(seat.client, seat);
    });
    this.events = [];
  }

  sendSnapshot(client, seat) {
    const viewer = this.game.playerOf(client.auth.userId);
    const snapshot = seat.writer.build(this.game, this.events, viewer);
    client.send('snapshot', { ...snapshot, ack: seat.inputs.lastSeq });
  }

  onDrop(client) {
    const seat = this.seatOf(client);
    if (!seat || seat.left || this.finished) return;
    seat.client = null;
    seat.inputs.clear();
    this.startDropTimer(client.auth.userId, seat);
    this.allowReconnection(client, CONFIG.pvp.reconnectHold * 2);
  }

  startDropTimer(userId, seat) {
    seat.dropTimer?.clear();
    seat.dropTimer = this.clock.setTimeout(() => {
      seat.forfeits++;
      if (seat.forfeits >= 2) this.game.forfeit(userId);
      else {
        this.game.forfeitRound(userId);
        this.startDropTimer(userId, seat);
      }
    }, CONFIG.pvp.reconnectHold * 1000);
  }

  onReconnect(client) {
    const seat = this.seatOf(client);
    seat.dropTimer?.clear();
    seat.dropTimer = null;
    seat.client = client;
    this.attach(client, seat);
  }

  onLeave(client) {
    this.quit(client);
  }

  quit(client) {
    const seat = this.seatOf(client);
    if (!seat || seat.left) return;
    const { userId } = client.auth;
    seat.dropTimer?.clear();
    seat.client = null;
    seat.left = true;
    if (!this.finished) {
      this.game.forfeit(userId);
      this.broadcastSnapshots();
      this.finish();
    }
    PvpRoom.services.social.leftMatch(this.lobbyId, userId);
    if (this.finished && [...this.seats.values()].every((entry) => !entry.client)) this.disconnect();
  }

  async finish() {
    if (this.finished) return;
    this.finished = true;
    this.seats.forEach((seat) => seat.dropTimer?.clear());
    const { winnerId, reason, wins } = this.game.end;
    const { pvpResults, directory, social } = PvpRoom.services;
    try {
      await pvpResults.record({ mode: this.mode, winnerId, reason, rounds: this.game.round.number, participants: this.participantResults() });
      await Promise.all(this.participants.map(({ userId }) => directory.refresh(userId)));
    } catch (error) {
      console.error(`pvp results: ${error.message}`);
    }
    this.broadcast('pvpEnded', { winnerId, reason, wins });
    social.matchEnded(this.lobbyId, this.roomId);
    this.participants.forEach(({ userId }) => social.broadcast(userId));
    this.clock.setTimeout(() => this.disconnect(), CONFIG.pvp.resultLinger * 1000);
  }

  participantResults() {
    return this.game.members.map(({ userId, spec, wins }) => ({
      userId,
      slot: this.mode === 'save' ? this.participants.find((participant) => participant.userId === userId).slot : null,
      stats: { roundsWon: wins, classId: spec.classId, level: spec.level },
    }));
  }
}
