import { MOON_CUTS, SLASH_COLORS } from '../../data/katana/slashes.js';
import { SeededRandom } from '../../render/SeededRandom.js';
import { Comfort } from '../../systems/Comfort.js';
import { Dust } from './Dust.js';

const TAU = Math.PI * 2;
const STEPS = 56;

export class MoonCut {
  constructor({ x, y, angle, reach, arcDegrees, phase, view = null, seed = 1 }) {
    Object.assign(this, { x, y, angle, reach, phase, view });
    this.settings = MOON_CUTS[phase];
    this.half = (arcDegrees * Math.PI) / 360;
    this.age = 0;
    const random = new SeededRandom(seed);
    this.stars = Array.from({ length: this.settings.stars }, () => ({ t: random.range(0.04, 0.96), depth: random.range(0.08, 0.94), size: random.range(0.5, 1.9), beat: random.range(0, TAU), fast: random.range(5, 13) }));
    this.strands = Array.from({ length: this.settings.strands }, (_, index) => ({ depth: random.range(0.02, 0.98), from: random.range(0, 0.45), to: random.range(0.55, 1), width: random.range(0.6, 2.4) * (1 + phase * 0.3), slide: random.range(0.05, 0.3), tone: index % 3 === 0 ? 'core' : 'lilac' }));
    this.dust = new Dust(Array.from({ length: this.settings.dust }, () => this.flake(random)));
  }

  get opensAt() {
    return this.settings.freeze;
  }

  get alive() {
    const { freeze, open, hold, close, ground } = this.settings;
    return this.age < freeze + open + hold + close + Math.max(0.3, ground);
  }

  update(realDt) {
    this.age += realDt;
    if (this.age > this.opensAt) this.dust.update(realDt);
  }

  flake(random) {
    const t = random.range(0.03, 0.97);
    const angle = -this.half + this.half * 2 * t;
    const radius = this.reach * random.range(0.8, 1);
    const speed = random.range(60, 260);
    const side = random.range(0.5, 1.2);
    return {
      x: Math.cos(angle) * radius,
      y: Math.sin(angle) * radius,
      vx: Math.cos(angle) * speed * 0.55 - Math.sin(angle) * speed * side,
      vy: Math.sin(angle) * speed * 0.55 + Math.cos(angle) * speed * side,
      size: random.range(1.8, 4.6),
      life: random.range(0.35, 0.8),
      turn: random.range(0, TAU),
      wait: random.range(0, 0.12),
    };
  }

  get opened() {
    const { freeze, open, hold, close } = this.settings;
    const age = this.age - freeze;
    if (age <= 0) return { width: 0, closing: 0 };
    const opening = Math.min(1, age / open);
    const closing = Math.min(1, Math.max(0, (age - open - hold) / close));
    return { width: 1 - (1 - opening) ** 4, closing };
  }

  point(t, depth) {
    const angle = -this.half + this.half * 2 * t;
    return { x: Math.cos(angle) * (this.reach - depth), y: Math.sin(angle) * (this.reach - depth) };
  }

  bulge(t) {
    return Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, t)))) ** 0.78;
  }

  trace(ctx, from, to, outer, inner) {
    ctx.beginPath();
    for (let index = 0; index <= STEPS; index++) {
      const t = from + (to - from) * (index / STEPS);
      const { x, y } = this.point(t, outer(t));
      if (index === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    for (let index = STEPS; index >= 0; index--) {
      const t = from + (to - from) * (index / STEPS);
      const { x, y } = this.point(t, inner(t));
      ctx.lineTo(x, y);
    }
    ctx.closePath();
  }

  get thick() {
    return this.reach * this.settings.thick;
  }

  renderUnder(ctx) {
    const { freeze, open, hold, close, night, glow, ground } = this.settings;
    this.renderShade(ctx);
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);
    if (ground > 0) this.renderGround(ctx, freeze + open + hold + close + ground);
    const { width, closing } = this.opened;
    if (width > 0 && closing < 1) {
      const thick = this.thick * width;
      const near = (t) => thick * this.bulge(t) * closing ** 1.3 * 0.25;
      const far = (t) => thick * this.bulge(t) * (1 - closing) ** 0.85;
      const left = 1 - closing;
      ctx.globalAlpha = glow * left;
      ctx.fillStyle = SLASH_COLORS.violet;
      this.trace(ctx, 0, 1, (t) => -16 * this.bulge(t), (t) => far(t) + 22 * this.bulge(t));
      ctx.fill();
      ctx.globalAlpha = 0.85 * left ** 0.5;
      ctx.fillStyle = SLASH_COLORS.ink;
      this.trace(ctx, 0, 1, (t) => -5 * this.bulge(t), (t) => far(t) + 6 * this.bulge(t) + Math.sin(t * 61) * 2.4);
      ctx.fill();
      ctx.save();
      this.trace(ctx, 0, 1, near, far);
      ctx.clip();
      ctx.globalAlpha = Math.min(1, left * 2.2);
      if (night > 0) this.renderNight(ctx, thick, left);
      else {
        ctx.fillStyle = SLASH_COLORS.lilac;
        ctx.fillRect(-this.reach, -this.reach, this.reach * 2, this.reach * 2);
      }
      this.renderStrands(ctx, thick, closing);
      ctx.restore();
      ctx.globalAlpha = left ** 0.7;
      ctx.fillStyle = SLASH_COLORS.silver;
      this.trace(ctx, 0.04, 0.96, (t) => far(t) - 1.4 * this.bulge(t), (t) => far(t) + (1.2 + this.phase * 0.5) * this.bulge(t));
      ctx.fill();
    }
    ctx.restore();
  }

  renderShade(ctx) {
    const { shade, freeze, open, hold } = this.settings;
    if (!shade || !this.view) return;
    const until = freeze + open + hold;
    const opacity = this.age < until ? Math.min(1, this.age / 0.03 + 0.35) : 1 - (this.age - until) / 0.22;
    if (opacity <= 0) return;
    const { left, top, right, bottom } = this.view;
    ctx.save();
    ctx.globalAlpha = shade * opacity * (Comfort.reduceFlashes ? 0.5 : 1);
    ctx.fillStyle = SLASH_COLORS.ink;
    ctx.fillRect(left - 60, top - 60, right - left + 120, bottom - top + 120);
    ctx.restore();
  }

  renderNight(ctx, thick, left) {
    const { reach } = this;
    const sky = ctx.createRadialGradient(0, 0, Math.max(1, reach - thick), 0, 0, reach);
    sky.addColorStop(0, SLASH_COLORS.night);
    sky.addColorStop(0.6, SLASH_COLORS.deep);
    sky.addColorStop(0.9, SLASH_COLORS.violet);
    sky.addColorStop(1, SLASH_COLORS.silver);
    ctx.fillStyle = sky;
    ctx.fillRect(-reach, -reach, reach * 2, reach * 2);
    ctx.fillStyle = SLASH_COLORS.star;
    const base = ctx.globalAlpha;
    this.stars.forEach(({ t, depth, size, beat, fast }) => {
      const { x, y } = this.point(t + (1 - left) * 0.03, depth * thick * this.bulge(t));
      ctx.globalAlpha = base * (0.35 + 0.65 * Math.abs(Math.sin(beat + this.age * fast)));
      ctx.beginPath();
      ctx.arc(x, y, size, 0, TAU);
      if (size > 1.5) {
        ctx.moveTo(x - size * 4, y);
        ctx.lineTo(x, y - size * 0.5);
        ctx.lineTo(x + size * 4, y);
        ctx.lineTo(x, y + size * 0.5);
        ctx.closePath();
      }
      ctx.fill();
    });
    ctx.globalAlpha = base;
  }

  renderStrands(ctx, thick, closing) {
    this.strands.forEach(({ depth, from, to, width, slide, tone }) => {
      const start = Math.min(to - 0.02, from + slide * closing * 3);
      const middle = (t) => depth * thick * this.bulge(t);
      const swell = (t) => width * (1 - closing) * Math.sin(Math.PI * ((t - start) / (to - start))) ** 0.6;
      ctx.fillStyle = SLASH_COLORS[tone];
      this.trace(ctx, start, to, (t) => middle(t) - swell(t), (t) => middle(t) + swell(t));
      ctx.fill();
    });
  }

  renderGround(ctx, life) {
    const share = this.age / life;
    if (share >= 1) return;
    ctx.globalAlpha = 0.5 * (1 - share) ** 1.5;
    ctx.fillStyle = SLASH_COLORS.ink;
    this.trace(ctx, 0.03, 0.97, (t) => this.reach * 0.1 - 1.6 * this.bulge(t), (t) => this.reach * 0.1 + 2.6 * this.bulge(t));
    ctx.fill();
    ctx.globalAlpha *= 0.8;
    ctx.fillStyle = SLASH_COLORS.lilac;
    this.trace(ctx, 0.08, 0.92, (t) => this.reach * 0.1 + 2.2 * this.bulge(t), (t) => this.reach * 0.1 + 3.6 * this.bulge(t));
    ctx.fill();
  }

  render(ctx) {
    const { freeze, line, close, open, hold } = this.settings;
    const { closing } = this.opened;
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);
    const left = 1 - closing;
    if (left > 0) {
      const thin = this.age < freeze ? 0.55 : 1;
      const drawn = Math.min(1, this.age / 0.02 + 0.55);
      ctx.fillStyle = SLASH_COLORS.core;
      ctx.globalAlpha = left ** 0.5;
      this.trace(ctx, closing * 0.4, Math.max(closing * 0.4 + 0.02, drawn - closing * 0.1), (t) => -line * 0.5 * thin * this.bulge(t), (t) => line * thin * this.bulge(t));
      ctx.fill();
      if (this.age < freeze) this.renderGleam(ctx, this.age / freeze);
    }
    const after = (this.age - freeze - open - hold) / (close + 0.25);
    if (after > 0 && after < 1) {
      ctx.fillStyle = SLASH_COLORS.lilac;
      ctx.globalAlpha = 0.75 * (1 - after) ** 1.3;
      const drift = 4 + 16 * after;
      this.trace(ctx, 0.05 + after * 0.4, 0.95 - after * 0.05, (t) => -drift - 0.8 * this.bulge(t), (t) => -drift + 0.8 * this.bulge(t));
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (this.age > this.opensAt) this.dust.render(ctx);
    ctx.restore();
  }

  renderGleam(ctx, share) {
    const { x, y } = this.point(share, 0);
    const size = 9 + this.phase * 6;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-this.half + this.half * 2 * share);
    ctx.globalAlpha = 0.95;
    ctx.beginPath();
    ctx.moveTo(0, -size * 2.4);
    ctx.lineTo(size * 0.16, 0);
    ctx.lineTo(0, size * 2.4);
    ctx.lineTo(-size * 0.16, 0);
    ctx.closePath();
    ctx.moveTo(-size, 0);
    ctx.lineTo(0, -size * 0.13);
    ctx.lineTo(size, 0);
    ctx.lineTo(0, size * 0.13);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}
