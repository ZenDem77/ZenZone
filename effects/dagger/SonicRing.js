import { DAGGER_WIRE_ART } from '../../data/dagger/wire.js';
import { Comfort } from '../../systems/Comfort.js';

const { speed: SPEED, calm: CALM } = DAGGER_WIRE_ART;
const { rings: RINGS, life: LIFE, flat: FLAT } = SPEED.launch.ring;
const TAU = Math.PI * 2;

export class SonicRing {
  constructor({ x, y }, angle) {
    Object.assign(this, { x, y, angle, age: 0, calm: Comfort.reduceFlashes ? CALM : 1 });
  }

  get alive() {
    return this.age < LIFE + RINGS.at(-1).late;
  }

  update(realDt) {
    this.age += realDt;
  }

  render(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);
    const alpha = ctx.globalAlpha;
    for (const { late, reach, back, wide, color } of RINGS) {
      const share = (this.age - late) / LIFE;
      if (share <= 0 || share >= 1) continue;
      const grown = 1 - (1 - share) ** 3;
      ctx.globalAlpha = alpha * (1 - share) * this.calm;
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(0.5, wide * (1 - share));
      ctx.beginPath();
      ctx.ellipse(-back, 0, reach * grown * FLAT, reach * grown, 0, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
  }
}
