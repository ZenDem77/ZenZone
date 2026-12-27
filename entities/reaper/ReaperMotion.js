import { REAPER_TEMPO } from '../../data/reaper/motion.js';
import { ReaperPose } from './ReaperPose.js';

const TAU = Math.PI * 2;
const HOLDS = new Set(['charge', 'guard']);

export class ReaperMotion {
  constructor() {
    this.reset();
  }

  reset() {
    this.clock = null;
    this.facing = null;
    this.look = 0;
    this.action = null;
    this.idle = 'home';
    this.pose = ReaperPose.named('home');
    this.stride = 0;
    this.pace = 0;
    this.heading = 0;
    this.usedAt = -Infinity;
  }

  static between(from, to) {
    return Math.atan2(Math.sin(to - from), Math.cos(to - from));
  }

  isPlaying(id) {
    return this.action?.id === id;
  }

  play(id, clock, facing) {
    this.facing ??= facing;
    const start = ReaperPose.rebase(this.pose, ReaperMotion.between(facing, this.facing));
    this.facing = facing;
    this.pose = start;
    this.action = { ...ReaperPose.action(id), id, start, startedAt: clock };
    if (!HOLDS.has(id)) this.idle = 'ready';
    this.usedAt = clock;
  }

  get locked() {
    const { action } = this;
    if (!action) return false;
    return this.clock - action.startedAt <= (action.locks ?? (action.hit === undefined ? 0 : action.hit + REAPER_TEMPO.follow));
  }

  advance(clock, { aim, move, calm, charging, guarding, wild }) {
    const dt = this.clock === null ? 0 : Math.min(0.1, Math.max(0, clock - this.clock));
    this.clock = clock;
    this.facing ??= aim;
    this.chooseIdle(clock, { charging, guarding, calm, wild });
    if (!this.locked) this.facing += ReaperMotion.between(this.facing, aim) * (1 - Math.exp(-REAPER_TEMPO.turn * dt));
    this.look = Math.max(-REAPER_TEMPO.look, Math.min(REAPER_TEMPO.look, ReaperMotion.between(this.facing, aim)));
    const { action } = this;
    if (action) {
      const age = clock - action.startedAt;
      this.pose = ReaperPose.sample(action, age, action.start);
      if (age >= action.length) this.finish(action);
    } else this.pose = ReaperPose.mix(this.pose, ReaperPose.toward(this.goal(), this.pose), 1 - Math.exp(-REAPER_TEMPO.relax * dt));
    this.walk(move, dt);
  }

  chooseIdle(clock, { charging, guarding, calm, wild }) {
    const held = charging ? 'charge' : guarding ? 'guard' : null;
    if (held) {
      if (this.idle !== held && !this.isPlaying(held)) this.play(held, clock, this.facing);
      return;
    }
    if (HOLDS.has(this.action?.id)) this.action = null;
    if (this.action) return;
    if (wild) this.idle = 'wild';
    else if (calm && clock - this.usedAt > REAPER_TEMPO.calm) this.idle = 'home';
    else if (this.idle !== 'home') this.idle = 'ready';
  }

  goal() {
    return HOLDS.has(this.idle) ? ReaperPose.action(this.idle).keys.at(-1).pose : ReaperPose.named(this.idle);
  }

  finish(action) {
    this.idle = action.ends ?? 'ready';
    this.pose = { ...this.pose, turn: this.pose.turn % TAU, pole: this.pose.pole % TAU };
    this.action = null;
  }

  walk({ x, y, speed }, dt) {
    const moving = x !== 0 || y !== 0;
    this.pace += ((moving ? 1 : 0) - this.pace) * (1 - Math.exp(-11 * dt));
    if (!moving) return;
    this.heading = Math.atan2(y, x);
    this.stride += (speed * dt) / REAPER_TEMPO.stride;
  }

  shown(clock, laugh = 0) {
    const { pose, pace } = this;
    const { sway, laugh: shake } = REAPER_TEMPO;
    const heading = this.heading - this.facing;
    const beat = Math.sin(this.stride * Math.PI);
    const calm = this.action ? 0 : 1;
    const loose = Math.sin(clock * sway.rate) * calm;
    const giggle = Math.sin(clock * shake.rate) * laugh;
    const step = (x, y, side) => [
      x + (-Math.sin(heading) * 9 * side + Math.cos(heading) * beat * 12 * pace * side - x) * pace,
      y + (Math.cos(heading) * 9 * side + Math.sin(heading) * beat * 12 * pace * side - y) * pace,
    ];
    const [footLX, footLY] = step(pose.footLX, pose.footLY, -1);
    const [footRX, footRY] = step(pose.footRX, pose.footRY, 1);
    return {
      ...pose,
      footLX, footLY, footRX, footRY,
      leanX: pose.leanX + Math.cos(heading) * 3.6 * pace + giggle * shake.lean,
      leanY: pose.leanY + Math.sin(heading) * 3.6 * pace + loose * sway.lean + beat * 2 * pace,
      turn: pose.turn + beat * 0.13 * pace + loose * sway.turn,
      gripY: pose.gripY + beat * 2 * pace * calm,
      pole: pose.pole + beat * 0.07 * pace + loose * 0.05,
      tip: pose.tip - Math.max(0, laugh - 1) * shake.back * calm,
      look: this.look,
    };
  }
}
