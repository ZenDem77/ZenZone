import { Easing } from '../../cinematics/Easing.js';
import { YORI_VIEW } from '../../data/yori/fight.js';
import { YORI_STROKE } from '../../data/yori/look.js';

const PARTS = 18;

export class BladeStroke {
  constructor(boss, kind, color) {
    Object.assign(this, { boss, angle: boss.angle, color, age: 0, look: YORI_STROKE[kind] });
  }

  get alive() {
    return this.age < this.look.time;
  }

  update(dt) {
    this.age += dt;
  }

  renderUnder() {}

  renderOver(ctx) {
    const { boss, angle, color, look: { time, radius, half, width, sweep } } = this;
    const drawn = Easing.out(Easing.clamp01(this.age / sweep));
    const gone = Easing.clamp01((this.age - sweep) / (time - sweep));
    const [from, to] = [-half + half * 1.5 * Easing.in(gone), -half + half * 2 * drawn];
    ctx.save();
    ctx.translate(boss.x, boss.y);
    ctx.rotate(angle);
    ctx.globalAlpha = 1 - gone * 0.7;
    for (const [paint, share] of [[YORI_VIEW.ink, 1.18], [color, 1], [YORI_VIEW.edge, 0.42]]) {
      const thick = width * share * (1 - gone * 0.75);
      ctx.beginPath();
      for (let index = 0; index <= PARTS; index++) {
        const at = from + ((to - from) * index) / PARTS;
        ctx.lineTo(Math.cos(at) * radius, Math.sin(at) * radius);
      }
      for (let index = PARTS; index >= 0; index--) {
        const at = from + ((to - from) * index) / PARTS;
        const inner = radius - thick * Math.sin((index / PARTS) ** 1.6 * Math.PI);
        ctx.lineTo(Math.cos(at) * inner, Math.sin(at) * inner);
      }
      ctx.closePath();
      ctx.fillStyle = paint;
      ctx.fill();
    }
    ctx.restore();
  }
}
