import { BLOOD_GROUND } from '../../data/reaper/slashes.js';

const TAU = Math.PI * 2;
const grounds = new WeakMap();

export class BloodGround {
  constructor() {
    this.spots = [];
    this.age = 0;
  }

  static of(effects) {
    const kept = grounds.get(effects);
    if (kept?.alive && effects.worldEffects.includes(kept)) return kept;
    const ground = effects.add(new BloodGround());
    grounds.set(effects, ground);
    return ground;
  }

  get alive() {
    return this.spots.length > 0 || this.age < 1;
  }

  land(x, y, size, angle, stretch = 1) {
    const { most, life } = BLOOD_GROUND;
    this.spots.push({ x, y, size, angle, stretch, left: life, born: 0, dots: Array.from({ length: size > 4.5 ? 3 : 1 }, () => ({ turn: (Math.random() - 0.5) * 1.6, far: 1.3 + Math.random() * 1.5, size: 0.18 + Math.random() * 0.26 })) });
    if (this.spots.length > most) this.spots.splice(0, this.spots.length - most);
  }

  update(realDt) {
    this.age += realDt;
    for (const spot of this.spots) {
      spot.left -= realDt;
      spot.born += realDt;
    }
    this.spots = this.spots.filter(({ left }) => left > 0);
  }

  renderUnder(ctx) {
    const { fade, grow, color, light, opacity } = BLOOD_GROUND;
    ctx.save();
    const base = ctx.globalAlpha * opacity;
    for (const { x, y, size, angle, stretch, left, born, dots } of this.spots) {
      const grown = Math.min(1, 0.4 + born / grow);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.globalAlpha = base * Math.min(1, left / fade);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(0, 0, size * stretch * grown, size * 0.72 * grown, 0, 0, TAU);
      for (const dot of dots) {
        const far = size * stretch * dot.far * grown;
        ctx.moveTo(Math.cos(dot.turn) * far + size * dot.size, Math.sin(dot.turn) * far);
        ctx.arc(Math.cos(dot.turn) * far, Math.sin(dot.turn) * far, size * dot.size, 0, TAU);
      }
      ctx.fill();
      if (size > 4) {
        ctx.fillStyle = light;
        ctx.beginPath();
        ctx.ellipse(-size * 0.2, -size * 0.16, size * 0.42 * grown, size * 0.18 * grown, 0, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
  }
}
