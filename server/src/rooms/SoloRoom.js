import { randomInt } from 'node:crypto';
import { Room, ServerError } from '@colyseus/core';
import { CONFIG } from '../../../data/config.js';
import { SoloGame } from '../../../world/SoloGame.js';
import { SnapshotWriter } from '../../../net/SnapshotWriter.js';
import { NetCodec } from '../../../net/NetCodec.js';
import { CharacterWriter } from '../persistence/CharacterWriter.js';
import { InputQueue } from './InputQueue.js';
import { RoomAuth } from './RoomAuth.js';

const CHOICES = ['revive', 'stay', 'fightAgain', 'continue'];

export class SoloRoom extends Room {
  static services = null;

  onCreate() {
    this.maxClients = 1;
    this.maxMessagesPerSecond = CONFIG.net.server.maxMessagesPerSecond;
    this.game = null;
    this.writer = null;
    this.client = null;
    this.slot = null;
    this.inputs = new InputQueue();
    this.events = [];
    this.closing = null;
    this.holding = false;
    this.reconnection = null;
    this.stopListening = null;
    this.accumulator = 0;
    this.onMessage('input', (client, frames) => this.inputs.push(frames));
    this.onMessage('choose', (client, action) => this.choose(action));
    this.onMessage('levelUp', (client, materials) => this.levelUp(client, materials));
    this.onMessage('introDone', () => this.game?.finishIntro());
    this.onMessage('pause', (client, paused) => this.game?.setPaused(paused === true));
    this.onMessage('ackNotice', () => this.game?.acknowledgeNotice());
    this.onMessage('leave', () => this.closeSession(CONFIG.net.closeCodes.finished));
  }

  async onAuth(client, options, context) {
    const auth = await RoomAuth.verify(SoloRoom.services.tokens, options, context);
    if (SoloRoom.services.lobbies.of(auth.userId)) throw new ServerError(CONFIG.net.closeCodes.inLobby, 'in lobby');
    return auth;
  }

  async onJoin(client, options) {
    const { userId } = client.auth;
    const slot = Number(options?.slot);
    const { solo, characters } = SoloRoom.services;
    this.userId = userId;
    this.slot = slot;
    const held = solo.held(userId, slot);
    if (held) {
      solo.adopt(userId, this);
      this.resume(held.handOver());
    } else {
      await solo.claim(userId, this);
      const record = Number.isInteger(slot) ? await characters.get(userId, slot) : null;
      if (!record) {
        solo.release(userId, this);
        client.leave(CONFIG.net.closeCodes.noCharacter);
        return;
      }
      const game = new SoloGame(record, randomInt(2 ** 31));
      const writer = new CharacterWriter(characters, userId, slot, game, record.revision);
      writer.start();
      this.resume({ game, writer });
    }
    this.attach(client);
    this.setSimulationInterval((deltaTime) => this.advance(deltaTime / 1000), 1000 / CONFIG.loop.updatesPerSecond);
  }

  resume({ game, writer }) {
    this.game = game;
    this.writer = writer;
    this.stopListening = game.events.listen((type, data) => this.events.push({ tick: game.tick, type, data: NetCodec.encodeEvent(data, this.snapshots.idOf) }));
  }

  attach(client) {
    this.client = client;
    this.snapshots = new SnapshotWriter();
    this.events = [];
    client.send('started', { slot: this.slot, updateNotice: this.game.updateNotice === true });
    this.sendSnapshot();
  }

  ownsHeld(slot) {
    return this.holding && !this.closing && this.game !== null && this.slot === slot;
  }

  handOver() {
    this.stopListening?.();
    const bundle = { game: this.game, writer: this.writer };
    this.game = null;
    this.writer = null;
    this.holding = false;
    this.closing = Promise.resolve();
    this.reconnection?.reject();
    this.reconnection = null;
    this.disconnect();
    return bundle;
  }

  hold(client) {
    this.holding = true;
    this.client = null;
    this.inputs.clear();
    this.autoDispose = false;
    this.lock();
    this.writer.saveMoment();
    this.reconnection = this.allowReconnection(client, CONFIG.net.persistence.disconnectHold);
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
    if (!this.game || this.closing || this.holding) return;
    this.game.update(this.inputs.next(this.game.clock));
    this.writer.check();
    if (this.game.tick % CONFIG.net.snapshot.every === 0) this.sendSnapshot();
  }

  sendSnapshot() {
    if (!this.client || !this.game) return;
    const snapshot = this.snapshots.build(this.game, this.events);
    this.events = [];
    this.client.send('snapshot', { ...snapshot, ack: this.inputs.lastSeq });
  }

  choose(action) {
    if (!this.game || !CHOICES.includes(action)) return;
    if (this.game.choose(action)) this.inputs.clear();
  }

  levelUp(client, materials) {
    const gained = this.game ? this.game.levelUp(materials) : 0;
    client.send('levelUpResult', { gained, level: this.game?.player?.level ?? null });
  }

  closeSession(code) {
    if (!this.closing) {
      this.closing = (async () => {
        if (this.writer) await this.writer.stop();
        SoloRoom.services.solo.release(this.userId, this);
        this.client?.leave(code);
        this.disconnect();
      })();
    }
    return this.closing;
  }

  onDrop(client) {
    if (this.closing || !this.game) return;
    this.hold(client);
  }

  onReconnect(client) {
    this.holding = false;
    this.reconnection = null;
    this.attach(client);
  }

  async onLeave() {
    await this.closeSession(CONFIG.net.closeCodes.finished);
  }
}
