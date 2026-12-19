import { randomInt } from 'node:crypto';
import { Room, ServerError } from '@colyseus/core';
import { CONFIG } from '../../../data/config.js';
import { COOP_BOSSES } from '../../../data/bosses.js';
import { CoopGame } from '../../../world/CoopGame.js';
import { SnapshotWriter } from '../../../net/SnapshotWriter.js';
import { EntityIds } from '../../../net/EntityIds.js';
import { NetCodec } from '../../../net/NetCodec.js';
import { InputQueue } from './InputQueue.js';
import { RoomAuth } from './RoomAuth.js';

export class CoopRoom extends Room {
  static services = null;

  async onCreate({ lobbyId, bossId, participants }) {
    this.lobbyId = lobbyId;
    this.bossId = bossId;
    this.participants = participants;
    this.maxClients = participants.length;
    this.maxMessagesPerSecond = CONFIG.net.server.maxMessagesPerSecond;
    this.autoDispose = false;
    this.registry = new EntityIds();
    this.seats = new Map(participants.map(({ userId }) => [userId, { client: null, inputs: new InputQueue(), writer: null, joined: false, left: false }]));
    this.events = [];
    this.running = false;
    this.finished = false;
    this.accumulator = 0;
    this.onMessage('input', (client, frames) => this.seatOf(client)?.inputs.push(frames));
    this.onMessage('leave', (client) => {
      this.quit(client);
      client.leave(CONFIG.net.closeCodes.finished);
    });
    const { characters } = CoopRoom.services;
    const records = await Promise.all(participants.map(({ userId, slot }) => characters.get(userId, slot)));
    this.game = new CoopGame({
      participants: participants.map(({ userId }, index) => ({ userId, record: records[index] })),
      definition: COOP_BOSSES[bossId],
      seed: randomInt(2 ** 31),
    });
    this.game.events.listen((type, data) => this.events.push({ tick: this.game.tick, type, data: NetCodec.encodeEvent(data, this.registry.idOf) }));
    this.joinTimer = this.clock.setTimeout(() => this.begin(), CONFIG.coop.joinTimeout * 1000);
  }

  async onAuth(client, options, context) {
    const auth = await RoomAuth.verify(CoopRoom.services.tokens, options, context);
    const seat = this.seats.get(auth.userId);
    if (!seat || seat.left) throw new ServerError(CONFIG.net.errorCodes.unauthorized, 'not in this run');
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
    client.send('coopStarted', { bossId: this.bossId, members: this.memberInfo() });
    if (this.running) this.sendSnapshot(client, seat);
  }

  memberInfo() {
    const { directory } = CoopRoom.services;
    return this.participants.map(({ userId, slot }) => ({ userId, slot, username: directory.get(userId)?.username ?? null }));
  }

  begin() {
    if (this.running) return;
    this.running = true;
    this.joinTimer?.clear();
    this.seats.forEach((seat, userId) => {
      if (!seat.joined) this.game.down(userId);
    });
    this.setSimulationInterval((deltaTime) => this.advance(deltaTime / 1000), 1000 / CONFIG.loop.updatesPerSecond);
    this.seats.forEach((seat) => {
      if (seat.client) this.sendSnapshot(seat.client, seat);
    });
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
    const frames = new Map();
    this.seats.forEach((seat, userId) => {
      if (seat.client) frames.set(userId, seat.inputs.next(this.game.clock));
    });
    this.game.update(frames);
    if (this.game.tick % CONFIG.net.snapshot.every === 0) this.broadcastSnapshots();
    if (this.game.end && !this.finished) this.finish();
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
    if (!seat || seat.left) return;
    this.game.down(client.auth.userId);
    seat.client = null;
    seat.inputs.clear();
    this.allowReconnection(client, CONFIG.coop.reconnectHold);
  }

  onReconnect(client) {
    const seat = this.seatOf(client);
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
    this.game.down(userId);
    seat.client = null;
    seat.left = true;
    CoopRoom.services.social.leftMatch(this.lobbyId, userId);
    if (this.finished && [...this.seats.values()].every((entry) => !entry.client)) this.disconnect();
  }

  async finish() {
    this.finished = true;
    const { result } = this.game.end;
    try {
      await CoopRoom.services.coopResults.record({ bossId: this.bossId, result, participants: this.participantResults() });
    } catch (error) {
      console.error(`coop results: ${error.message}`);
    }
    this.broadcast('coopEnded', { result, bossId: this.bossId });
    CoopRoom.services.social.matchEnded(this.lobbyId, this.roomId);
    this.clock.setTimeout(() => this.disconnect(), CONFIG.coop.resultLinger * 1000);
  }

  participantResults() {
    return this.participants.map(({ userId, slot }) => ({
      userId,
      slot,
      stats: { downed: !this.game.playerOf(userId).alive, damage: Math.round(this.damageBy(userId)) },
    }));
  }

  damageBy(userId) {
    return this.game.world.targeting.dealt.get(this.game.playerOf(userId)) ?? 0;
  }
}
