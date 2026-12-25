import { SHEATH_SOUNDS } from '../../data/katana/motion.js';
import { KatanaPose } from './KatanaPose.js';

const TAU = Math.PI * 2;
const TURN = 20;
const RELAX = 11;
const REST = 1.9;
const STRIDE = 30;
const LOOK = 1.15;
const PUSH = [0, 0.055, 0.105, 0.165];
const BACK = 1.70158;
const HOLDS = new Set(['charge', 'guard']);
const FOLLOW_THROUGH = 0.07;

export class KatanaMotion {
  constructor() {
    this.reset();
  }

  reset() {
    this.clock = null;
    this.facing = null;
    this.look = 0;
    this.action = null;
    this.idle = 'home';
    this.pose = KatanaPose.named('home');
    this.pushed = { phase: 0, from: 0, at: -Infinity };
    this.stride = 0;
    this.pace = 0;
    this.heading = 0;
    this.lag = { x: 0, y: 0 };
    this.usedAt = -Infinity;
    this.sounded = 0;
  }

  rest() {
    this.action = null;
    this.idle = 'home';
    this.pose = KatanaPose.named('home');
  }

  static between(from, to) {
    return Math.atan2(Math.sin(to - from), Math.cos(to - from));
  }

  static overshoot(t) {
    return 1 + (BACK + 1) * (t - 1) ** 3 + BACK * (t - 1) ** 2;
  }

  get armed() {
    return this.pose.free > 0.5;
  }

  isPlaying(id) {
    return this.action?.id === id;
  }

  play(id, clock, facing) {
    this.facing ??= facing;
    const start = KatanaPose.rebase(this.pose, KatanaMotion.between(facing, this.facing));
    this.facing = facing;
    this.pose = start;
    this.action = { ...KatanaPose.action(id), id, start, startedAt: clock };
    if (!HOLDS.has(id)) this.idle = this.action.ends ?? 'ready';
    this.usedAt = clock;
    this.sounded = 0;
  }

  dash(clock, angle) {
    this.play(this.armed ? 'dashArmed' : 'dash', clock, angle);
  }

  get locked() {
    const { action } = this;
    if (!action) return false;
    return this.clock - action.startedAt <= (action.locks ?? (action.hit === undefined ? 0 : action.hit + FOLLOW_THROUGH));
  }

  push(phase, clock) {
    if (phase === this.pushed.phase) return;
    this.pushed = { phase, from: this.pushAt(clock), at: clock };
  }

  pushAt(clock) {
    const { phase, from, at } = this.pushed;
    const share = Math.min(1, Math.max(0, (clock - at) / 0.09));
    return from + (PUSH[phase] - from) * KatanaMotion.overshoot(share);
  }

  advance(clock, { aim, move, calm, charging, phase, guarding }) {
    const dt = this.clock === null ? 0 : Math.min(0.1, Math.max(0, clock - this.clock));
    this.clock = clock;
    this.facing ??= aim;
    this.chooseIdle(clock, { charging, guarding, calm });
    this.push(charging ? phase : 0, clock);
    const { action } = this;
    const age = action ? clock - action.startedAt : 0;
    if (!this.locked) this.turnToward(aim, dt);
    this.look = Math.max(-LOOK, Math.min(LOOK, KatanaMotion.between(this.facing, aim)));
    const before = this.pose;
    if (action) {
      this.pose = KatanaPose.sample(action, age, action.start);
      if (age >= action.length) this.finish(action);
    } else {
      const goal = this.goal();
      this.pose = KatanaPose.mix(this.pose, KatanaPose.toward(goal, this.pose), 1 - Math.exp(-RELAX * dt));
    }
    this.follow(before, move, dt);
  }

  chooseIdle(clock, { charging, guarding, calm }) {
    if (charging) {
      if (this.idle !== 'charge' && !this.isPlaying('charge')) this.play('charge', clock, this.facing);
      return;
    }
    if (guarding) {
      if (this.idle !== 'guard' && !this.isPlaying('guard')) this.play('guard', clock, this.facing);
      return;
    }
    if (HOLDS.has(this.action?.id)) this.action = null;
    if (HOLDS.has(this.idle)) this.idle = 'home';
    if (!this.action && this.idle === 'ready' && calm && clock - this.usedAt > REST) this.play('sheathe', clock, this.facing);
  }

  goal() {
    if (HOLDS.has(this.idle)) return KatanaPose.action(this.idle).keys.at(-1).pose;
    return KatanaPose.named(this.idle);
  }

  finish(action) {
    this.idle = action.ends ?? 'ready';
    this.pose = { ...this.pose, turn: this.pose.turn % TAU, blade: this.pose.blade % TAU };
    this.action = null;
  }

  sheathed(clock) {
    const { action } = this;
    const next = SHEATH_SOUNDS[this.sounded];
    if (!action?.clicks || !next || clock - action.startedAt < action.clicks - next.before) return null;
    this.sounded++;
    return next.sound;
  }

  turnToward(aim, dt) {
    this.facing += KatanaMotion.between(this.facing, aim) * (1 - Math.exp(-TURN * dt));
  }

  follow(before, { x, y, speed }, dt) {
    if (dt <= 0) return;
    const keep = Math.exp(-14 * dt);
    this.lag.x = this.lag.x * keep + (this.pose.handX - before.handX) * (1 - keep) / dt * 0.05;
    this.lag.y = this.lag.y * keep + (this.pose.handY - before.handY) * (1 - keep) / dt * 0.05;
    const moving = x !== 0 || y !== 0;
    this.pace += ((moving ? 1 : 0) - this.pace) * (1 - Math.exp(-12 * dt));
    if (!moving) return;
    this.heading = Math.atan2(y, x);
    this.stride += (speed * dt) / STRIDE;
  }

  shown(clock) {
    const { pose, pace } = this;
    const heading = this.heading - this.facing;
    const beat = Math.sin(this.stride * Math.PI);
    const breath = Math.sin(clock * 1.9);
    const reach = beat * 12 * pace;
    const step = (x, y, side) => [
      x + (-Math.sin(heading) * 8 * side + Math.cos(heading) * reach * side - x) * pace,
      y + (Math.cos(heading) * 8 * side + Math.sin(heading) * reach * side - y) * pace,
    ];
    const calm = this.action ? 0 : 1;
    const [footLX, footLY] = step(pose.footLX, pose.footLY, -1);
    const [footRX, footRY] = step(pose.footRX, pose.footRY, 1);
    const push = this.idle === 'charge' || this.isPlaying('charge') ? this.pushAt(clock) : 0;
    return {
      ...pose,
      footLX, footLY, footRX, footRY,
      leanX: pose.leanX + Math.cos(heading) * 3.2 * pace + breath * 0.5 * calm,
      leanY: pose.leanY + Math.sin(heading) * 3.2 * pace,
      turn: pose.turn + beat * 0.07 * pace,
      handX: pose.handX + breath * 0.7 * calm,
      handY: pose.handY + beat * 1.6 * pace * calm,
      blade: pose.blade + breath * 0.02 * calm,
      out: Math.max(pose.out, push),
      look: this.look,
    };
  }
}
