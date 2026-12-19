import { CONFIG } from '../data/config.js';
import { NetCodec } from './NetCodec.js';
import { InputCodec } from './InputCodec.js';
import { PredictionWorld } from './PredictionWorld.js';

export class Prediction {
  constructor(latest, display) {
    this.latest = latest;
    this.display = display;
    this.world = new PredictionWorld();
    this.player = null;
    this.playerId = null;
    this.history = [];
    this.clock = 0;
    this.replaying = false;
    this.held = false;
    this.speed = 1;
    this.carried = {};
    this.offset = { x: 0, y: 0 };
    this.shifted = false;
    this.onEvent = () => {};
    this.world.events.listen((type, data) => {
      if (!this.replaying && Prediction.isPredicted(type, data)) this.onEvent(type, data);
    });
  }

  static isPredicted(type, data) {
    const { events, sounds } = CONFIG.net.prediction;
    return events.includes(type) || (type === 'sound' && sounds.includes(data?.name));
  }

  get active() {
    return this.player !== null;
  }

  hold() {
    this.held = true;
  }

  release() {
    this.held = false;
  }

  reconcile(snapshot) {
    const id = snapshot.lists.player;
    const server = id === null ? null : this.latest.resolve(id);
    if (!server) {
      this.player = null;
      this.playerId = null;
      this.display.alias(null);
      return;
    }
    if (this.held) return;
    const before = this.playerId === id ? { x: this.player.x + this.offset.x, y: this.player.y + this.offset.y } : null;
    if (this.playerId !== id) this.adopt(id, server);
    NetCodec.applyFields(this.player, NetCodec.encodeEntity(server, this.latest.idOf), this.display.resolve);
    this.history = this.history.filter((wire) => wire.s > snapshot.ack);
    this.clock = snapshot.clock;
    this.speed = snapshot.timeScale ?? 1;
    this.world.focusSpeed = snapshot.focusScale ?? 1;
    this.carried = {};
    this.replaying = true;
    this.history.forEach((wire) => this.simulate(wire));
    this.replaying = false;
    this.smooth(before);
  }

  adopt(id, server) {
    this.player = Object.create(Object.getPrototypeOf(server));
    this.playerId = id;
    this.display.alias(id, this.player);
  }

  step(wire) {
    this.history.push(wire);
    this.simulate(wire);
  }

  simulate(wire) {
    const frame = InputCodec.decode(wire, this.clock);
    if (this.speed <= 0) {
      Object.assign(this.carried, frame.presses);
      return;
    }
    frame.presses = { ...this.carried, ...frame.presses };
    this.carried = {};
    const dt = this.speed / CONFIG.loop.updatesPerSecond;
    if (this.player?.alive && this.world.ready) this.world.step(this.player, dt, this.clock, frame, !this.replaying);
    this.clock += dt;
  }

  smooth(before) {
    if (!before) {
      this.offset = { x: 0, y: 0 };
      return;
    }
    const x = before.x - this.player.x;
    const y = before.y - this.player.y;
    this.offset = Math.hypot(x, y) > CONFIG.net.prediction.snapDistance ? { x: 0, y: 0 } : { x, y };
  }

  decay(realDt) {
    const keep = Math.max(0, 1 - realDt / CONFIG.net.prediction.smoothTime);
    this.offset.x *= keep;
    this.offset.y *= keep;
  }

  shift() {
    if (!this.player || this.shifted) return;
    this.player.x += this.offset.x;
    this.player.y += this.offset.y;
    this.shifted = true;
  }

  unshift() {
    if (!this.player || !this.shifted) return;
    this.player.x -= this.offset.x;
    this.player.y -= this.offset.y;
    this.shifted = false;
  }
}
