import { Easing } from '../../cinematics/Easing.js';
import { MOON } from '../../data/katana/moon.js';
import { PAGE_DRIFT, SCROLL_COLORS } from '../../data/katana/scroll.js';
import { MoonShape } from '../../render/MoonShape.js';
import { SeededRandom } from '../../render/SeededRandom.js';
import { GlowDisc } from '../GlowDisc.js';

const TAU = Math.PI * 2;

export class PageDrift {
  constructor(from, side, { goal, arrive }) {
    Object.assign(this, { from, side, goal, arrive });
    this.age = 0;
    this.nextTrail = 0;
    this.trail = [];
    this.arrived = false;
    this.random = new SeededRandom(PAGE_DRIFT.seed);
  }

  static get duration() {
    const { fall, rest, fly } = PAGE_DRIFT;
    return fall + rest + fly;
  }

  get alive() {
    return !this.arrived || this.trail.length > 0;
  }

  update(realDt) {
    const { trail } = PAGE_DRIFT;
    this.age += realDt;
    this.trail = this.trail.filter((spark) => this.age - spark.at < trail.life);
    if (this.arrived) return;
    if (this.flight > 0 && this.age >= this.nextTrail) this.leaveSpark();
    if (this.age < PageDrift.duration) return;
    this.arrived = true;
    this.arrive();
  }

  leaveSpark() {
    const { every, spread } = PAGE_DRIFT.trail;
    const { x, y } = this.place();
    this.nextTrail = this.age + every;
    this.trail.push({ at: this.age, x: x + this.random.range(-spread, spread) * 0.4, y: y + this.random.range(-spread, spread) * 0.4, vx: this.random.range(-spread, spread), vy: this.random.range(4, spread * 1.6) });
  }

  get flight() {
    const { fall, rest, fly } = PAGE_DRIFT;
    return Easing.clamp01((this.age - fall - rest) / fly);
  }

  get landing() {
    const { rise, aside } = PAGE_DRIFT;
    return { x: this.from.x + this.side * aside, y: this.from.y + rise * 0.42 };
  }

  place() {
    const { fall, rise, swing, curve } = PAGE_DRIFT;
    const { landing, flight, from, side } = this;
    if (flight > 0) {
      const goal = this.goal();
      const share = Easing.inOut(flight) * 0.35 + Easing.in(flight) * 0.65;
      const lift = Math.sin(Math.PI * share) * curve;
      return { x: landing.x + (goal.x - landing.x) * share, y: landing.y + (goal.y - landing.y) * share - lift * (1 - share) };
    }
    const share = Easing.clamp01(this.age / fall);
    const up = Math.sin(Math.PI * Math.min(1, share * 1.18)) * rise * (1 - share * 0.4);
    const sway = Math.sin(share * swing.turns * TAU) * swing.width * share * (1 - share) * 2.4;
    const along = Easing.out(share);
    return { x: from.x + (landing.x - from.x) * along + sway * side, y: from.y + (landing.y - from.y) * share - up };
  }

  pose() {
    const { fall, unroll, swing } = PAGE_DRIFT;
    const { flight, side } = this;
    const share = Easing.clamp01(this.age / fall);
    const loose = 1 - Easing.out(share);
    const open = Easing.out(Easing.clamp01(this.age / unroll));
    if (flight > 0) return { open: 1, wide: 1 - 0.25 * Math.abs(Math.sin(flight * TAU)), tilt: side * 0.22 + flight * 1.1 * side, size: 1 - 0.45 * Easing.in(flight) };
    return { open, wide: 0.55 + 0.45 * Math.abs(Math.cos(share * swing.turns * TAU * 1.15)) * loose + 0.45 * (1 - loose), tilt: side * 0.22 + Math.cos(share * swing.turns * TAU) * swing.tilt * loose, size: 1 };
  }

  get shine() {
    const { fall, rest } = PAGE_DRIFT;
    return Easing.clamp01((this.age - fall * 0.92) / (rest * 0.6));
  }

  render(ctx) {
    this.renderTrail(ctx);
    if (this.arrived) return;
    const { size, glow } = PAGE_DRIFT;
    const { x, y } = this.place();
    const { open, wide, tilt, size: scale } = this.pose();
    const { shine } = this;
    GlowDisc.render(ctx, x, y, glow.radius * (0.7 + 0.3 * shine), this.tones.glow, glow.opacity * shine);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.scale(scale * Math.max(0.16, open * wide), scale);
    this.renderSheet(ctx, { x: size.width / 2, y: size.height / 2 }, open, shine);
    ctx.restore();
  }

  get tones() {
    return { glow: SCROLL_COLORS.glow, spark: MOON.colors.light };
  }

  renderSheet(ctx, half, open, shine) {
    ctx.fillStyle = MOON.colors.light;
    ctx.strokeStyle = MOON.colors.ink;
    ctx.lineWidth = 1.6;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-half.x, -half.y);
    ctx.quadraticCurveTo(0, -half.y - 2.4 * open, half.x, -half.y);
    ctx.quadraticCurveTo(half.x + 1.4, 0, half.x, half.y);
    ctx.quadraticCurveTo(0, half.y + 2.4 * open, -half.x, half.y);
    ctx.quadraticCurveTo(-half.x - 1.4, 0, -half.x, -half.y);
    ctx.fill();
    ctx.stroke();
    this.renderWriting(ctx, half, open, shine);
  }

  renderWriting(ctx, half, open, shine) {
    if (open < 0.6) return;
    ctx.globalAlpha *= (open - 0.6) / 0.4;
    ctx.strokeStyle = MOON.colors.shade;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    for (const [row, width] of [[0.34, 0.62], [0.52, 0.5], [0.7, 0.56]]) {
      ctx.moveTo(-half.x * width, half.y * row);
      ctx.lineTo(half.x * width, half.y * row);
    }
    ctx.stroke();
    ctx.translate(0, -half.y * 0.32);
    MoonShape.render(ctx, half.x * 0.52, 0.12 + 0.13 * shine, { colors: MOON.colors, tilt: -0.5, line: 0.9, back: 0.85 });
  }

  renderTrail(ctx) {
    const { life, size } = PAGE_DRIFT.trail;
    ctx.save();
    const base = ctx.globalAlpha;
    ctx.fillStyle = this.tones.spark;
    for (const { at, x, y, vx, vy } of this.trail) {
      const age = this.age - at;
      const share = age / life;
      const reach = size * (1 - share);
      ctx.globalAlpha = base * (1 - share);
      ctx.beginPath();
      ctx.moveTo(x + vx * age - reach, y + vy * age);
      ctx.lineTo(x + vx * age, y + vy * age - reach * 1.7);
      ctx.lineTo(x + vx * age + reach, y + vy * age);
      ctx.lineTo(x + vx * age, y + vy * age + reach * 1.7);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
}
