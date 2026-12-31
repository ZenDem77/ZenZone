import { DAGGER_TEMPO } from '../../data/dagger/motion.js';
import { DaggerPose } from './DaggerPose.js';

const HOLDS = new Set(['charge', 'guard', 'flash']);

export class DaggerMotion {
  constructor() {
    this.reset();
  }

  reset() {
    this.clock = null;
    this.facing = null;
    this.look = 0;
    this.action = null;
    this.idle = 'home';
    this.pose = DaggerPose.named('home');
    this.stride = 0;
    this.pace = 0;
    this.heading = 0;
    this.usedAt = -Infinity;
  }

  static between(from, to) {
    return Math.atan2(Math.sin(to - from), Math.cos(to - from));
  }

  settle({ pose, facing }) {
    this.action = null;
    this.idle = 'ready';
    this.pose = { ...pose };
    this.facing = facing ?? this.facing;
    this.usedAt = this.clock ?? -Infinity;
  }

  isPlaying(id) {
    return this.action?.id === id;
  }

  play(id, clock, facing) {
    this.facing ??= facing;
    const start = DaggerPose.rebase(this.pose, DaggerMotion.between(facing, this.facing));
    this.facing = facing;
    this.pose = start;
    this.action = { ...DaggerPose.action(id), id, start, startedAt: clock };
    if (!HOLDS.has(id)) this.idle = 'ready';
    this.usedAt = clock;
  }

  get locked() {
    const { action, clock } = this;
    return action?.locks !== undefined && clock - action.startedAt <= action.locks;
  }

  advance(clock, { aim, move, calm, held }) {
    const dt = this.clock === null ? 0 : Math.min(0.1, Math.max(0, clock - this.clock));
    this.clock = clock;
    this.facing ??= aim;
    this.chooseIdle(clock, held, calm);
    if (!this.locked) this.facing += DaggerMotion.between(this.facing, aim) * (1 - Math.exp(-(this.action?.turns ?? DAGGER_TEMPO.turn) * dt));
    this.look = Math.max(-DAGGER_TEMPO.look, Math.min(DAGGER_TEMPO.look, DaggerMotion.between(this.facing, aim)));
    const { action } = this;
    if (action) {
      const age = clock - action.startedAt;
      this.pose = DaggerPose.sample(action, age, action.start);
      if (age >= action.length) this.finish(action);
    } else this.pose = DaggerPose.mix(this.pose, DaggerPose.toward(this.goal(), this.pose), 1 - Math.exp(-DAGGER_TEMPO.relax * dt));
    this.walk(move, dt);
  }

  chooseIdle(clock, held, calm) {
    if (HOLDS.has(held)) {
      if (this.idle !== held && !this.isPlaying(held)) this.play(held, clock, this.facing);
      return;
    }
    if (HOLDS.has(this.action?.id)) this.action = null;
    if (this.action) return;
    if (held) this.idle = held;
    else if (calm && clock - this.usedAt > DAGGER_TEMPO.calm) this.idle = 'home';
    else if (this.idle !== 'home') this.idle = 'ready';
  }

  goal() {
    return HOLDS.has(this.idle) ? DaggerPose.action(this.idle).keys.at(-1).pose : DaggerPose.named(this.idle);
  }

  finish(action) {
    this.idle = action.ends ?? 'ready';
    this.action = null;
  }

  walk({ x, y, speed }, dt) {
    const moving = x !== 0 || y !== 0;
    this.pace += ((moving ? 1 : 0) - this.pace) * (1 - Math.exp(-DAGGER_TEMPO.pace * dt));
    if (!moving) return;
    this.heading = Math.atan2(y, x);
    this.stride += (speed * dt) / DAGGER_TEMPO.stride;
  }

  shown(clock) {
    const { pose, pace } = this;
    const { sway, walk } = DAGGER_TEMPO;
    const calm = this.action ? 0 : 1;
    const heading = this.heading - this.facing;
    const beat = Math.sin(this.stride * Math.PI) * pace;
    const loose = Math.sin(clock * sway.rate) * calm * (1 - pace);
    const rise = Math.sin(clock * sway.rise.rate) * sway.rise.size * calm;
    const drift = Math.sin(clock * sway.chain.rate) * sway.chain.size * calm;
    const [apart, along] = walk.feet;
    const step = (x, y, side) => [
      x + (-Math.sin(heading) * apart * side + Math.cos(heading) * beat * along * side - x) * pace,
      y + (Math.cos(heading) * apart * side + Math.sin(heading) * beat * along * side - y) * pace,
    ];
    const [footLX, footLY] = step(pose.footLX, pose.footLY, -1);
    const [footRX, footRY] = step(pose.footRX, pose.footRY, 1);
    return {
      ...pose,
      footLX, footLY, footRX, footRY,
      leanX: pose.leanX + Math.cos(heading) * walk.lean * pace + loose * sway.lean,
      leanY: pose.leanY + Math.sin(heading) * walk.lean * pace + rise + beat * walk.bob,
      turn: pose.turn + beat * walk.turn,
      rightX: pose.rightX + beat * walk.hand * calm,
      rightY: pose.rightY + loose * sway.hand,
      leftX: pose.leftX - beat * walk.hand * calm,
      leftY: pose.leftY - loose * sway.hand,
      rightBlade: pose.rightBlade + beat * walk.blade * calm + loose * sway.blade,
      leftBlade: pose.leftBlade - beat * walk.blade * 0.6 * calm - loose * sway.blade * 0.6,
      chainX: pose.chainX + loose * sway.chain.reach,
      chainY: pose.chainY + drift,
      look: this.look,
      pace,
    };
  }
}
