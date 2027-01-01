import { Easing } from '../../cinematics/Easing.js';
import { YORI_VIEW } from '../../data/yori/fight.js';
import { YORI_WHEEL_LOOK } from '../../data/yori/look.js';

const CUTS = 4;

export class WheelScar {
  constructor({ x, y }) {
    Object.assign(this, { x, y, age: 0 });
  }

  get alive() {
    return this.age < YORI_WHEEL_LOOK.scar.time;
  }

  update(dt) {
    this.age += dt;
  }

  renderUnder(ctx) {
    const { time, radius, width } = YORI_WHEEL_LOOK.scar;
    const drawn = Easing.clamp01(this.age / 0.22);
    const left = 1 - Easing.in(Easing.clamp01(this.age / time));
    const hot = 1 - Easing.clamp01(this.age / 0.5);
    ctx.save();
    ctx.translate(this.x, this.y);
    for (let index = 0; index < CUTS; index++) {
      const from = (index / CUTS) * Math.PI * 2 + 0.12;
      const long = (Math.PI * 2 / CUTS - 0.24) * drawn;
      for (const [color, wide, opacity] of [[YORI_VIEW.ink, width, 0.75 * left], [YORI_VIEW.edge, width * 0.35, 0.9 * hot]]) {
        ctx.globalAlpha = opacity;
        ctx.strokeStyle = color;
        ctx.lineWidth = wide;
        ctx.beginPath();
        ctx.arc(0, 0, radius + (index % 2) * 9, from, from + long);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  renderOver() {}
}
