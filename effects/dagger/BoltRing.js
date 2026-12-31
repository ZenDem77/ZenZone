import { DAGGER_HEAVY_ART } from '../../data/dagger/effects.js';
import { Easing } from '../../cinematics/Easing.js';
import { SeededRandom } from '../../render/SeededRandom.js';
import { Comfort } from '../../systems/Comfort.js';

const TAU = Math.PI * 2;
const { ring: RING } = DAGGER_HEAVY_ART;

export class BoltRing {
  constructor({ x, y }, seed) {
    Object.assign(this, { x, y, age: 0 });
    const random = new SeededRandom(seed);
    this.points = Array.from({ length: RING.points }, (_, index) => ({ angle: ((index + random.range(-0.3, 0.3)) / RING.points) * TAU, out: random.range(-1, 1) }));
    this.forks = Array.from({ length: RING.forks }, (_, index) => ({ from: Math.floor(((index + random.next()) / RING.forks) * RING.points), long: random.range(...RING.fork), turn: random.range(-0.9, 0.9) }));
  }

  get radius() {
    return RING.from + (RING.reach - RING.from) * Easing.out(Easing.clamp01(this.age / RING.duration));
  }

  get left() {
    return 1 - Easing.clamp01((this.age - RING.duration * 0.5) / (RING.duration * 0.5 + RING.fade));
  }

  get gone() {
    return this.age >= RING.duration + RING.fade;
  }

  update(realDt) {
    this.age += realDt;
  }

  spot({ angle, out }) {
    const reach = this.radius + out * RING.jag;
    return [this.x + Math.cos(angle) * reach, this.y + Math.sin(angle) * reach];
  }

  trace(ctx) {
    ctx.beginPath();
    this.points.forEach((point, index) => (index === 0 ? ctx.moveTo(...this.spot(point)) : ctx.lineTo(...this.spot(point))));
    ctx.closePath();
    for (const { from, long, turn } of this.forks) {
      const point = this.points[from % this.points.length];
      const [x, y] = this.spot(point);
      const angle = point.angle + turn;
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(angle) * long * 0.5, y + Math.sin(angle) * long * 0.5);
      ctx.lineTo(x + Math.cos(angle - turn) * long, y + Math.sin(angle - turn) * long);
    }
  }

  render(ctx, strength = 1) {
    const { x, y, radius, left } = this;
    const { band, light, lines } = RING;
    const shown = ctx.globalAlpha * Comfort.flash(1) * left * strength;
    const inner = Math.max(0, radius - band);
    const fill = ctx.createRadialGradient(x, y, inner, x, y, radius);
    fill.addColorStop(0, `${light.color}00`);
    fill.addColorStop(1, light.color);
    ctx.save();
    ctx.globalAlpha = shown * light.opacity;
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.arc(x, y, inner, 0, TAU, true);
    ctx.fill();
    ctx.lineJoin = 'miter';
    for (const { color, width, opacity } of lines) {
      ctx.globalAlpha = shown * opacity;
      ctx.strokeStyle = color;
      ctx.lineWidth = width * (0.4 + 0.6 * left);
      this.trace(ctx);
      ctx.stroke();
    }
    ctx.restore();
  }
}
