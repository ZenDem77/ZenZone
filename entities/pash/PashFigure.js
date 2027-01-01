import { PASH_MOTION, PASH_POSES } from '../../data/pash/look.js';
import { PashPoses } from './PashPoses.js';

const STEP = 1 / 120;
const LONGEST = 0.1;

export class PashFigure {
  constructor(boss, { echo = false } = {}) {
    this.boss = boss;
    this.echo = echo;
    this.hands = [0, 1].map(() => ({ x: 0, y: 0, vx: 0, vy: 0, open: 0, tail: { x: 0, y: 0 } }));
    this.lift = 0;
    this.lean = 0;
    this.squash = 1;
    this.speeds = { lift: 0, lean: 0, squash: 0 };
    this.cloth = Object.fromEntries(Object.keys(this.motion.cloth).map((part) => [part, { x: 0, y: 0, vx: 0, vy: 0 }]));
    this.blow = null;
    this.bow = 0;
    this.last = null;
    this.staged = null;
  }

  get motion() {
    return PASH_MOTION;
  }

  get blows() {
    return PASH_POSES.blows;
  }

  get punching() {
    return (this.blow !== null && this.boss.time < this.blow.until + 0.12) || Boolean(this.boss.storm);
  }

  get pose() {
    if (this.staged) return this.staged;
    return this.echo ? PashPoses.echo(this.boss) : PashPoses.at(this.boss, this);
  }

  strike(id) {
    const blow = this.blows[id];
    if (blow) this.blow = { id, until: this.boss.time + blow.time };
  }

  settle() {
    const { hands, open, lift, lean, squash } = this.pose;
    hands.forEach(({ x, y }, index) => Object.assign(this.hands[index], { x, y, vx: 0, vy: 0, open: open[index], tail: { x, y } }));
    Object.assign(this, { lift, lean, squash, last: { x: this.boss.x, y: this.boss.y } });
  }

  update(dt) {
    if (dt <= 0) return;
    if (!this.last) this.settle();
    const { x, y } = this.boss;
    const time = Math.min(dt, LONGEST);
    const speed = { x: (x - this.last.x) / dt, y: (y - this.last.y) / dt };
    this.last = { x, y };
    const { pose } = this;
    for (let left = time; left > 1e-6; left -= STEP) this.advance(Math.min(STEP, left), pose, speed);
  }

  advance(dt, pose, speed) {
    const { stiff } = pose;
    const damp = 2 * Math.sqrt(stiff);
    this.hands.forEach((hand, index) => {
      const to = pose.hands[index];
      hand.vx += ((to.x - hand.x) * stiff - hand.vx * damp) * dt;
      hand.vy += ((to.y - hand.y) * stiff - hand.vy * damp) * dt;
      hand.x += hand.vx * dt;
      hand.y += hand.vy * dt;
      hand.open += (pose.open[index] - hand.open) * Math.min(1, dt * 22);
      const lag = Math.min(1, dt * this.motion.ribbon.lag);
      hand.tail.x += (hand.x - hand.tail.x) * lag;
      hand.tail.y += (hand.y - hand.tail.y) * lag;
    });
    const { body } = this.motion;
    Object.keys(this.speeds).forEach((part) => {
      this.speeds[part] += ((pose[part] - this[part]) * body - this.speeds[part] * 2 * 0.8 * Math.sqrt(body)) * dt;
      this[part] += this.speeds[part] * dt;
    });
    Object.entries(this.motion.cloth).forEach(([part, settings]) => this.blowCloth(this.cloth[part], settings, dt, speed));
  }

  blowCloth(cloth, { stiff, damp, drag, most, wind, rate }, dt, speed) {
    const { time, surge, storm } = this.boss;
    const gust = surge ? 0.12 + 0.2 * surge.progress : storm ? 0.14 : 0;
    const limit = (value) => Math.max(-most, Math.min(most, value));
    const to = {
      x: limit(-speed.x * drag - this.lean * 0.7 + Math.sin(time * rate) * wind + Math.sin(time * 19) * gust),
      y: limit(-speed.y * drag - this.speeds.lift * 0.12 - gust * 1.6 + Math.sin(time * 23) * gust * 0.4),
    };
    cloth.vx += ((to.x - cloth.x) * stiff - cloth.vx * damp) * dt;
    cloth.vy += ((to.y - cloth.y) * stiff - cloth.vy * damp) * dt;
    cloth.x += cloth.vx * dt;
    cloth.y += cloth.vy * dt;
  }

  apply(ctx, { x, y }, radius) {
    if (!this.last) this.settle();
    ctx.translate(x, y + (this.lift + 1 - this.squash) * radius);
    ctx.rotate(this.lean);
    ctx.scale(2 - this.squash, this.squash);
    ctx.translate(-x, -y);
  }
}
