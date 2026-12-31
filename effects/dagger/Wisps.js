import { DAGGER_WISPS } from '../../data/dagger/effects.js';
import { FlameTongue } from '../../entities/dagger/FlameTongue.js';
import { SeededRandom } from '../../render/SeededRandom.js';
import { Easing } from '../../cinematics/Easing.js';

const { colors: COLORS, inner: INNER, rise: RISE, slow: SLOW, shape: SHAPE } = DAGGER_WISPS;

export class Wisps {
  constructor(spots, kind, { seed = 1, angle = null, owner = null } = {}) {
    const { count, life, size, speed, spread, opacity } = DAGGER_WISPS[kind];
    const random = new SeededRandom(seed);
    Object.assign(this, { owner, opacity });
    this.age = 0;
    this.tongues = spots.flatMap(({ x, y, late = 0 }) => Array.from({ length: count }, (_, index) => {
      const way = angle === null ? ((index + random.next()) / count) * Math.PI * 2 : angle + random.range(-0.6, 0.6);
      const fast = random.range(...speed);
      return {
        x: x + random.range(-spread, spread),
        y: y + random.range(-spread, spread),
        vx: Math.cos(way) * fast,
        vy: Math.sin(way) * fast,
        size: random.range(...size),
        life: random.range(...life),
        late,
        turn: random.range(-0.5, 0.5),
        phase: random.range(0, 6),
        rate: random.range(5, 8),
      };
    }));
    this.length = Math.max(...this.tongues.map(({ life: lasts, late }) => lasts + late));
  }

  get alive() {
    return this.age < this.length;
  }

  update(realDt) {
    this.age += realDt;
  }

  renderUnder(ctx) {
    ctx.save();
    const alpha = ctx.globalAlpha * this.opacity * (this.owner?.hushed ?? 1);
    COLORS.forEach((color, layer) => {
      ctx.fillStyle = color;
      for (const tongue of this.tongues) this.renderTongue(ctx, tongue, layer, alpha);
    });
    ctx.restore();
  }

  renderTongue(ctx, { x, y, vx, vy, size, life, late, turn, phase, rate }, layer, alpha) {
    const age = this.age - late;
    const share = Easing.clamp01(age / life);
    if (age < 0 || share >= 1) return;
    const far = (1 - Math.exp(-SLOW * age)) / SLOW;
    const up = RISE * age;
    const grown = size * Math.min(1, 0.55 + share * 2) * (1 - share ** 2) * (layer === 0 ? 1 : INNER);
    ctx.globalAlpha = alpha * (1 - share) ** 0.7;
    ctx.beginPath();
    FlameTongue.trace(ctx, {
      x: x + vx * far,
      y: y + vy * far - up,
      direction: Math.atan2(vy * 0.35 - RISE * 1.6, vx * 0.35) + turn,
      length: grown * SHAPE.long,
      width: grown * SHAPE.wide,
      phase,
      rate,
      sway: SHAPE.sway,
    }, this.age);
    ctx.fill();
  }
}
