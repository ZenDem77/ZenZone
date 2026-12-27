import { SLASH_COLORS } from '../../data/katana/slashes.js';
import { SeededRandom } from '../../render/SeededRandom.js';
import { Dust } from './Dust.js';

const TAU = Math.PI * 2;
const STEPS = 18;

export class LineCut {
  constructor({ from, to, settings, seed = 1, night = false, anchor = null, dust = 0, colors = SLASH_COLORS }) {
    Object.assign(this, { from, to, settings, night, anchor, colors });
    this.age = -settings.wait;
    const random = new SeededRandom(seed);
    this.tears = Array.from({ length: 5 }, () => ({ at: random.range(0.1, 0.9), size: random.range(0.02, 0.07), side: random.next() < 0.5 ? -1 : 1 }));
    this.bow = random.range(-0.02, 0.02);
    this.stars = Array.from({ length: settings.stars ?? 0 }, () => ({ t: random.range(0.05, 0.95), depth: random.range(-0.85, 0.7), size: random.range(0.6, 1.7), beat: random.range(0, TAU), fast: random.range(6, 14) }));
    this.dust = new Dust(Array.from({ length: dust }, () => this.flake(random)), undefined, colors);
  }

  get alive() {
    const { line, open, close } = this.settings;
    return this.age < line + open + Math.max(close, this.dust.flakes.length > 0 ? 0.36 : 0);
  }

  update(realDt) {
    this.age += realDt;
    if (this.age > this.settings.line) this.dust.update(realDt);
  }

  flake(random) {
    const at = random.range(0.3, 0.9);
    const dx = this.to.x - this.from.x;
    const dy = this.to.y - this.from.y;
    const length = Math.hypot(dx, dy) || 1;
    const speed = random.range(150, 420);
    const side = random.range(-70, 70);
    return { x: this.from.x + dx * at, y: this.from.y + dy * at, vx: (dx / length) * speed - (dy / length) * side, vy: (dy / length) * speed + (dx / length) * side, size: random.range(1.8, 3.8), life: random.range(0.2, 0.42), turn: random.range(0, 6), wait: 0 };
  }

  get state() {
    const { line, open, close } = this.settings;
    if (this.age < 0) return null;
    if (this.age < line) return { width: 0, left: 1, eaten: 0, drawn: Math.min(1, this.age / 0.017 + 0.4) };
    const opening = Math.min(1, (this.age - line) / open);
    const closing = Math.min(1, Math.max(0, (this.age - line - open) / close));
    return { width: (1 - (1 - opening) ** 3) * (1 - closing) ** 1.4, left: 1 - closing, eaten: closing ** 1.5, drawn: 1 };
  }

  trace(ctx, length, half, from, to) {
    const swell = (t) => half * Math.max(0, Math.sin(Math.PI * ((t - from) / (to - from)))) ** 0.7;
    const bend = (t) => Math.sin(Math.PI * t) * length * this.bow;
    ctx.beginPath();
    for (let index = 0; index <= STEPS; index++) {
      const t = from + (to - from) * (index / STEPS);
      ctx.lineTo(t * length, bend(t) - swell(t));
    }
    for (let index = STEPS; index >= 0; index--) {
      const t = from + (to - from) * (index / STEPS);
      ctx.lineTo(t * length, bend(t) + swell(t) * 0.8);
    }
    ctx.closePath();
  }

  place(ctx, draw) {
    const { state } = this;
    if (!state || state.left <= 0) return;
    const dx = this.to.x - this.from.x;
    const dy = this.to.y - this.from.y;
    const length = Math.hypot(dx, dy);
    if (length < 1) return;
    ctx.save();
    if (this.anchor) ctx.translate(this.anchor.x, this.anchor.y);
    ctx.translate(this.from.x, this.from.y);
    ctx.rotate(Math.atan2(dy, dx));
    draw(state, length, state.eaten * 0.5);
    ctx.restore();
  }

  renderUnder(ctx) {
    if (this.night) this.place(ctx, (state, length, from) => this.renderOpening(ctx, state, length, from));
  }

  render(ctx) {
    this.place(ctx, (state, length, from) => {
      if (!this.night) this.renderOpening(ctx, state, length, from);
      this.renderEdge(ctx, state, length, from);
    });
    if (this.age <= this.settings.line) return;
    ctx.save();
    if (this.anchor) ctx.translate(this.anchor.x, this.anchor.y);
    this.dust.render(ctx);
    ctx.restore();
  }

  renderOpening(ctx, state, length, from) {
    if (state.width <= 0) return;
    const half = (this.settings.thick / 2) * state.width;
    ctx.globalAlpha = 0.55 * state.left;
    ctx.fillStyle = this.colors.ink;
    this.trace(ctx, length, half + Math.min(8, half * 0.5) + 2, from, 1);
    ctx.fill();
    ctx.globalAlpha = Math.min(1, state.left * 1.6);
    ctx.fillStyle = this.colors.violet;
    this.trace(ctx, length, half + 1.2, from, 1);
    ctx.fill();
    if (this.night) this.renderNight(ctx, length, half, from, state.left);
    else {
      ctx.fillStyle = this.colors.lilac;
      this.trace(ctx, length, half * 0.82, from, 1);
      ctx.fill();
      ctx.fillStyle = this.colors.core;
      this.trace(ctx, length, half * 0.42, from * 1.1, 1);
      ctx.fill();
      this.renderTears(ctx, length, half, state);
    }
  }

  renderEdge(ctx, state, length, from) {
    ctx.fillStyle = this.colors.core;
    ctx.globalAlpha = state.left ** 0.6;
    if (this.night && state.width > 0) {
      this.rims(ctx, length, (this.settings.thick / 2) * state.width, from);
      return;
    }
    this.trace(ctx, length, 1.1 + 0.6 * (1 - state.width), from * 0.8, Math.max(from * 0.8 + 0.05, state.drawn));
    ctx.fill();
  }

  rims(ctx, length, half, from) {
    const bow = (t) => Math.sin(Math.PI * t) * length * this.bow;
    [[-1, 2.6], [0.8, 1.3]].forEach(([side, thick]) => {
      const swell = (t) => Math.max(0, Math.sin(Math.PI * ((t - from) / (1 - from))));
      ctx.beginPath();
      for (let index = 0; index <= STEPS; index++) {
        const t = from + (1 - from) * (index / STEPS);
        ctx.lineTo(t * length, bow(t) + side * half * swell(t) ** 0.7);
      }
      for (let index = STEPS; index >= 0; index--) {
        const t = from + (1 - from) * (index / STEPS);
        ctx.lineTo(t * length, bow(t) + side * (half * swell(t) ** 0.7 + thick * swell(t)));
      }
      ctx.closePath();
      ctx.fill();
    });
  }

  renderNight(ctx, length, half, from, left) {
    ctx.save();
    this.trace(ctx, length, half, from, 1);
    ctx.clip();
    const sky = ctx.createLinearGradient(0, -half, 0, half);
    [[0, 'silver'], [0.12, 'violet'], [0.45, 'deep'], [1, 'night']].forEach(([at, tone]) => sky.addColorStop(at, this.colors[tone]));
    ctx.fillStyle = sky;
    ctx.fillRect(0, -half * 2, length, half * 4);
    ctx.fillStyle = this.colors.star;
    this.stars.forEach(({ t, depth, size, beat, fast }) => {
      ctx.globalAlpha = Math.min(1, left * 1.6) * (0.35 + 0.65 * Math.abs(Math.sin(beat + this.age * fast)));
      ctx.beginPath();
      ctx.arc(t * length, depth * half * Math.sin(Math.PI * t) ** 0.7, size, 0, TAU);
      ctx.fill();
    });
    ctx.restore();
  }

  renderTears(ctx, length, half, { left }) {
    ctx.globalAlpha = left;
    this.tears.forEach(({ at, size, side }) => {
      const x = at * length;
      const reach = half * 1.2 * Math.sin(Math.PI * at);
      ctx.beginPath();
      ctx.moveTo(x - size * length, side * reach * 0.6);
      ctx.lineTo(x + size * length * 1.8, side * (reach + 3 + 7 * (1 - left)));
      ctx.lineTo(x + size * length * 0.4, side * reach * 0.4);
      ctx.closePath();
      ctx.fill();
    });
  }
}
