import { KIYO_FEEL } from '../../data/kiyo/feel.js';
import { KiyoPose } from './KiyoPose.js';
import { KiyoWake } from './KiyoWake.js';

const { watcher: WATCHER } = KIYO_FEEL;

export class KiyoWatcher {
  constructor(lake, player) {
    Object.assign(this, { lake, kind: 'watcher', look: { sound: 'kiyoLurk' }, age: 0, open: 0, stillFor: 0, leaving: null, last: { x: player.x, y: player.y }, wake: new KiyoWake(WATCHER.trail) });
    this.angle = Math.atan2(player.y - lake.y, player.x - lake.x);
    this.settle(player);
  }

  settle(player) {
    const { lake, angle } = this;
    const reach = lake.radiusAt(angle) - WATCHER.aside;
    this.center = { x: lake.x + Math.cos(angle) * reach, y: lake.y + Math.sin(angle) * reach };
    this.gaze = Math.atan2(player.y - this.center.y, player.x - this.center.x);
  }

  get alive() {
    return this.leaving === null || this.leaving < WATCHER.sink;
  }

  get stations() {
    return [];
  }

  get bubbles() {
    return [];
  }

  get crest() {
    return this.center;
  }

  get blinking() {
    const [every, time] = WATCHER.blink;
    return this.age % every > every - time * 2;
  }

  get eyes() {
    const [every, time] = WATCHER.blink;
    const shut = Math.max(0, 1 - Math.abs((this.age % every) - every + time) / time);
    return { skull: { ...this.center, angle: this.gaze, radius: WATCHER.size }, open: KiyoPose.ease(this.open) * (1 - shut) };
  }

  update(dt, world) {
    const { player } = world;
    const { lake, last } = this;
    const { speed, still, most, away, open, sink, lag, follow, wake } = WATCHER;
    this.age += dt;
    this.stillFor = Math.hypot(player.x - last.x, player.y - last.y) < speed * dt ? this.stillFor + dt : 0;
    this.last = { x: player.x, y: player.y };
    const beside = Math.hypot(player.x - lake.x, player.y - lake.y) - lake.radiusAt(Math.atan2(player.y - lake.y, player.x - lake.x));
    if (this.leaving === null && (this.stillFor >= still || this.age >= most || beside > away || beside < 0)) {
      this.leaving = 0;
      world.sound('kiyoGone', { at: this.center });
    }
    if (this.leaving !== null) this.leaving += dt;
    this.open = Math.max(0, Math.min(1, this.open + (this.leaving === null ? dt / open : -dt / sink)));
    const before = this.center;
    if (this.leaving === null) {
      const turn = Math.atan2(player.y - lake.y, player.x - lake.x) - this.angle;
      const wanted = Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-lag * dt));
      const reach = (follow * dt) / Math.max(120, lake.radiusAt(this.angle) - WATCHER.aside);
      this.angle += Math.max(-reach, Math.min(reach, wanted));
    }
    this.settle(player);
    this.wake.update(dt, this.center, Math.hypot(this.center.x - before.x, this.center.y - before.y) / dt, { width: wake, on: this.leaving === null });
  }
}
