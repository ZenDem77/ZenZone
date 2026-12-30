import { DAGGER_COLORS, DAGGER_LIVE_WIRE } from '../../data/dagger/effects.js';
import { SeededRandom } from '../../render/SeededRandom.js';

const { life: LIFE, count: COUNT, long: LONG, wide: WIDE, off: OFF, fan: FAN } = DAGGER_LIVE_WIRE;

export class FootSparks {
  constructor({ x, y }, angle, { seed = 1, owner = null } = {}) {
    const random = new SeededRandom(seed);
    Object.assign(this, { x, y, owner });
    this.age = 0;
    this.lines = Array.from({ length: COUNT }, () => ({ angle: angle + random.range(-FAN, FAN), long: random.range(...LONG), far: random.range(...OFF) }));
  }

  get alive() {
    return this.age < LIFE;
  }

  update(realDt) {
    this.age += realDt;
  }

  renderUnder(ctx) {
    const left = 1 - this.age / LIFE;
    ctx.save();
    ctx.globalAlpha *= left * (this.owner?.hushed ?? 1);
    ctx.translate(this.x, this.y);
    ctx.lineCap = 'round';
    ctx.strokeStyle = DAGGER_COLORS.edge;
    ctx.lineWidth = WIDE * left;
    ctx.beginPath();
    for (const { angle, long, far } of this.lines) {
      const from = far * (1.4 - left * 0.4);
      ctx.moveTo(Math.cos(angle) * from, Math.sin(angle) * from);
      ctx.lineTo(Math.cos(angle) * (from + long), Math.sin(angle) * (from + long));
    }
    ctx.stroke();
    ctx.restore();
  }
}
