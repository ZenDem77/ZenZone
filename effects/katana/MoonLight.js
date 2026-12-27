import { MOON } from '../../data/katana/moon.js';
import { Easing } from '../../cinematics/Easing.js';
import { GlowDisc } from '../GlowDisc.js';

const TAU = Math.PI * 2;

export class MoonLight {
  constructor() {
    this.reset();
  }

  reset() {
    this.time = 0;
    this.pool = 0;
    this.full = null;
    this.sweep = null;
  }

  update(realDt, { x, y, moon, heavy }) {
    const { pool, sweep } = MOON.light;
    this.time += realDt;
    if (moon.full && this.full === false) this.sweep = { x, y, at: this.time };
    this.full = moon.full;
    this.pool += ((moon.full && !heavy.charging ? 1 : 0) - this.pool) * (1 - Math.exp(-pool.rate * realDt));
    if (this.sweep && this.time - this.sweep.at >= sweep.duration + sweep.fade) this.sweep = null;
  }

  renderGround(ctx, { x, y }, cue = 0) {
    const { pool, dimmed } = MOON.light;
    const shown = 1 - (1 - dimmed) * cue;
    if (this.pool > 0.01) {
      const beat = 0.88 + 0.12 * Math.sin(this.time * pool.beat);
      GlowDisc.render(ctx, x, y, pool.radius, MOON.colors.rim, pool.opacity * this.pool * beat * shown);
    }
    if (this.sweep) this.renderSweep(ctx, this.sweep, shown);
  }

  renderSweep(ctx, { x, y, at }, shown) {
    const { from, reach, duration, fade, line, band, opacity } = MOON.light.sweep;
    const age = this.time - at;
    const radius = from + (reach - from) * Easing.out(Easing.clamp01(age / duration));
    const left = 1 - Easing.clamp01((age - duration * 0.5) / (duration * 0.5 + fade));
    const inner = Math.max(0, radius - band);
    const light = ctx.createRadialGradient(x, y, inner, x, y, radius);
    light.addColorStop(0, `${MOON.colors.rim}00`);
    light.addColorStop(1, MOON.colors.rim);
    ctx.save();
    ctx.globalAlpha *= opacity * left * shown;
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.arc(x, y, inner, 0, TAU, true);
    ctx.fill();
    ctx.strokeStyle = MOON.colors.light;
    ctx.lineWidth = line * (0.4 + 0.6 * left);
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }
}
