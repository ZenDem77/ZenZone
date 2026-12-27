import { SLASH_COLORS } from '../../data/katana/slashes.js';
import { SeededRandom } from '../../render/SeededRandom.js';
import { Dust } from './Dust.js';

const DEGREES = Math.PI / 180;
const STEPS = 34;

export class SlashCut {
  constructor({ x, y, angle, reach, shape, anchor = null, seed = 1, strength = 1, wait = 0, colors = SLASH_COLORS }) {
    Object.assign(this, { x, y, angle, reach, shape, anchor, strength, colors });
    this.age = (anchor ? -shape.lead : 0) - wait;
    const random = new SeededRandom(seed);
    this.from = shape.sweep[0] * DEGREES;
    this.to = shape.sweep[1] * DEGREES;
    this.tilt = shape.tilt * DEGREES;
    this.strands = Array.from({ length: shape.strands }, (_, index) => this.strand(index, random));
    this.streaks = Array.from({ length: shape.smear.streaks }, (_, index) => this.streak((index + 0.5) / shape.smear.streaks, random));
    this.splashes = Array.from({ length: 3 }, () => ({ from: random.range(0.02, 0.12), long: random.range(0.05, 0.13), at: random.range(0.15, 0.85), wide: random.range(0.04, 0.09) }));
    this.dust = new Dust(Array.from({ length: Math.round(shape.dust * strength) }, () => this.flake(random)), undefined, colors);
  }

  get alive() {
    return this.age < this.shape.life + this.shape.thread;
  }

  update(realDt) {
    if (this.age < 0) Object.assign(this, { x: this.anchor.x, y: this.anchor.y });
    this.age += realDt;
    if (this.age > 0) this.dust.update(realDt);
  }

  get drawn() {
    return this.age >= 0 ? 1 : Math.max(0, 1 + this.age / this.shape.lead);
  }

  strand(index, random) {
    const { strands, dry } = this.shape;
    const depth = (index + random.range(0.1, 0.9)) / strands;
    const gaps = Array.from({ length: random.next() < dry ? 2 : 1 }, () => ({ at: random.range(0.12, 0.8), size: random.range(0.01, 0.05) * (0.4 + dry * 2) }));
    return {
      depth,
      width: random.range(0.7, 1.5) / strands,
      from: random.range(0, 0.16) + depth * 0.1,
      to: 1 - depth * random.range(0.02, 0.2),
      late: random.range(0, 0.4),
      gaps: gaps.sort((a, b) => a.at - b.at),
      tone: ['core', 'silver', 'silver', 'lilac', 'lilac', 'violet'][Math.min(5, Math.floor(depth * 5 + random.range(0, 1.4)))],
    };
  }

  streak(depth, random) {
    const near = 1 - depth;
    return {
      depth,
      from: 0.98 - near * random.range(0.35, 0.62) - 0.08,
      to: random.range(0.955, 0.995),
      width: random.range(2.2, 5) * (0.5 + near * 0.8),
      tone: random.next() < 0.45 ? 'silver' : random.next() < 0.6 ? 'lilac' : 'core',
      opacity: random.range(0.35, 0.8) * (0.35 + 0.65 * near),
    };
  }

  flake(random) {
    const t = random.range(0.25, 1);
    const { x, y } = this.point(t, random.range(-6, this.shape.thick * 0.4));
    const ahead = this.point(Math.min(1.05, t + 0.03), 0);
    const here = this.point(t, 0);
    const length = Math.hypot(ahead.x - here.x, ahead.y - here.y) || 1;
    const speed = random.range(110, 300);
    return { x, y, vx: ((ahead.x - here.x) / length) * speed + random.range(-24, 24), vy: ((ahead.y - here.y) / length) * speed + random.range(-24, 24), size: random.range(1.8, 4), life: random.range(0.22, 0.46), turn: random.range(0, 6), wait: random.range(0, 0.05) };
  }

  point(t, depth) {
    const angle = this.from + (this.to - this.from) * t;
    const radius = this.reach * (1 - this.shape.coil * Math.max(0, 1 - t) ** 1.4) - depth;
    const x = Math.cos(angle - this.tilt) * radius * this.shape.squish[0];
    const y = Math.sin(angle - this.tilt) * radius * this.shape.squish[1];
    return { x: x * Math.cos(this.tilt) - y * Math.sin(this.tilt) + this.shape.shift[0], y: x * Math.sin(this.tilt) + y * Math.cos(this.tilt) + this.shape.shift[1] };
  }

  bulge(t) {
    if (t <= 0 || t >= 1) return 0;
    const bend = Math.log(0.5) / Math.log(this.shape.peak);
    return Math.sin(Math.PI * t ** bend) ** 0.82;
  }

  ribbon(ctx, from, until, outer, inner) {
    const to = Math.min(until, this.drawn);
    if (to - from < 0.004) return;
    const steps = Math.max(3, Math.ceil(STEPS * (to - from) * (Math.abs(this.to - this.from) / 2.6)));
    ctx.beginPath();
    for (let index = 0; index <= steps; index++) {
      const t = from + (to - from) * (index / steps);
      const { x, y } = this.point(t, outer(t));
      if (index === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    for (let index = steps; index >= 0; index--) {
      const t = from + (to - from) * (index / steps);
      const { x, y } = this.point(t, inner(t));
      ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
  }

  get opened() {
    const { open, life, lead } = this.shape;
    const before = this.anchor ? lead : 0;
    const grown = 0.5 + 0.5 * Math.min(1, (this.age + before) / (open + before));
    const left = Math.min(1, Math.max(0, 1 - this.age / life));
    return grown * (0.3 + 0.7 * left ** 0.7);
  }

  torn(late) {
    const { tear, life } = this.shape;
    const share = (this.age - tear - late * tear) / (life - tear);
    return share <= 0 ? 0 : Math.min(1, share) ** 0.8;
  }

  place(ctx, draw) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);
    draw();
    ctx.restore();
  }

  renderUnder(ctx) {
    const { smear, life, thick, ink, glow, lit = false } = this.shape;
    if (this.age >= life || this.drawn <= 0) return;
    const left = Math.min(1, 1 - this.age / life);
    const depth = thick * this.opened;
    this.place(ctx, () => {
      ctx.globalAlpha = glow * left * this.strength;
      ctx.fillStyle = lit ? this.colors.silver : this.colors.violet;
      this.ribbon(ctx, this.torn(0), 1, (t) => -9 * this.bulge(t), (t) => depth * 1.5 * this.bulge(t));
      ctx.fillStyle = this.colors.ink;
      this.renderInk(ctx, depth, ink * left ** 0.6);
      if (this.age < smear.time) this.renderSmear(ctx, smear);
      this.strands.forEach((strand) => this.renderStrand(ctx, strand, depth, left));
    });
  }

  renderInk(ctx, depth, opacity) {
    ctx.globalAlpha = opacity * this.strength;
    const start = this.torn(0.15) * 0.9;
    const taper = (t) => Math.min(1, (t - start) / 0.14) ** 0.7;
    this.ribbon(ctx, start, 1, (t) => -3.4 * this.bulge(t) * taper(t), (t) => (depth * 1.08 + Math.sin(t * 47) * 2.2) * this.bulge(t) * taper(t));
    if (start <= 0.02) return;
    this.splashes.forEach(({ from, long, at, wide }) => {
      const tail = Math.max(0.02, start - from);
      const swell = (t) => wide * depth * Math.max(0, Math.sin(Math.PI * ((t - tail) / long))) ** 0.8;
      this.ribbon(ctx, tail, tail + long, (t) => depth * at * this.bulge(t) - swell(t), (t) => depth * at * this.bulge(t) + swell(t));
    });
  }

  renderSmear(ctx, { time, inner }) {
    const left = 1 - 0.6 * Math.max(0, this.age / time);
    const deep = this.reach * (1 - inner);
    const back = 1 - this.drawn;
    this.streaks.forEach(({ depth, width, tone, opacity, ...streak }) => {
      const from = Math.max(0, streak.from - back);
      const to = streak.to - back;
      if (to - from < 0.05) return;
      const swell = (t) => width * ((t - from) / (to - from)) ** 1.4 * Math.min(1, (to - t) / 0.03);
      ctx.fillStyle = this.colors[tone];
      ctx.globalAlpha = opacity * left * this.strength;
      this.ribbon(ctx, from, to, (t) => deep * depth - swell(t), (t) => deep * depth + swell(t));
    });
  }

  renderStrand(ctx, strand, depth, left) {
    const eaten = this.torn(strand.late);
    const from = strand.from + (strand.to - strand.from) * eaten;
    if (from >= strand.to) return;
    ctx.fillStyle = this.colors[strand.tone];
    ctx.globalAlpha = Math.min(1, 0.35 + left) * this.strength;
    const half = strand.width * depth * 0.62 * (0.35 + 0.65 * left);
    const middle = (t) => depth * strand.depth * this.bulge(t);
    const swell = (t) => half * Math.sin(Math.PI * Math.min(1, Math.max(0, (t - from) / (strand.to - from)))) ** 0.5;
    let start = from;
    for (const { at, size } of strand.gaps) {
      const wide = size * (1 + eaten * 5);
      if (at - wide > start) this.ribbon(ctx, start, Math.min(at - wide, strand.to), (t) => middle(t) - swell(t), (t) => middle(t) + swell(t));
      start = Math.max(start, at + wide);
    }
    if (start < strand.to) this.ribbon(ctx, start, strand.to, (t) => middle(t) - swell(t), (t) => middle(t) + swell(t));
  }

  render(ctx) {
    const { life, thread } = this.shape;
    if (this.drawn <= 0) return;
    const left = Math.min(1, 1 - this.age / life);
    this.place(ctx, () => {
      if (left > 0) {
        ctx.fillStyle = this.colors.core;
        ctx.globalAlpha = Math.min(1, left * 1.5) * this.strength;
        this.ribbon(ctx, this.torn(0) * 0.98, 1, (t) => -1.5 * this.bulge(t), (t) => (1 + 2.4 * left) * this.bulge(t));
      }
      const share = Math.max(0, this.age / (life + thread));
      const drift = 3 + 9 * share;
      ctx.fillStyle = this.colors.lilac;
      ctx.globalAlpha = 0.7 * (1 - share) ** 1.2 * this.strength;
      this.ribbon(ctx, 0.1 + share * 0.62, 0.99, (t) => -drift - 0.65 * this.bulge(t), (t) => -drift + 0.65 * this.bulge(t));
      if (this.age >= 0) this.dust.render(ctx);
    });
  }
}
