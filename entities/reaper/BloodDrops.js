import { BLOOD } from '../../data/reaper/blood.js';

const TAU = Math.PI * 2;
const { drops: DROPS } = BLOOD;

export class BloodDrops {
  constructor() {
    this.reset();
  }

  reset() {
    this.time = 0;
    this.shown = 0;
    this.popped = 1;
    this.fallen = [];
  }

  pop() {
    this.popped = 0;
  }

  fall() {
    this.popped = 0;
  }

  update(realDt, filled) {
    this.time += realDt;
    this.popped = Math.min(1, this.popped + realDt * 4);
    this.shown += (filled * DROPS.most - this.shown) * (1 - Math.exp(-9 * realDt));
  }

  render(ctx, { x, y, radius }, front, wild) {
    const { most, partial, orbit, size, rate, bob, ink, color, light } = DROPS;
    if (this.shown < 0.05) return;
    ctx.save();
    ctx.translate(x, y);
    for (let index = 0; index < most; index++) {
      const share = Math.min(1, Math.max(0, this.shown - index));
      const grown = share > DROPS.whole ? 1 : share * partial;
      if (grown <= 0.05) continue;
      const angle = this.time * rate * (wild ? 2 : 1) + (index / most) * TAU;
      const high = Math.sin(angle);
      if (high > 0 !== front) continue;
      const far = radius + orbit - radius * 0.7 + (1 - this.popped) * 9;
      const wide = (size[0] + (size[1] - size[0]) * ((index * 0.37) % 1)) * grown * (1 + (1 - this.popped) * 0.5);
      ctx.save();
      ctx.translate(Math.cos(angle) * far, high * far * 0.55 + Math.sin(this.time * 2.3 + index) * bob * 0.4);
      ctx.rotate(angle + Math.PI / 2 + (high > 0 ? 0.3 : -0.3));
      ctx.beginPath();
      ctx.moveTo(0, -wide * 1.9);
      ctx.quadraticCurveTo(wide * 1.15, -wide * 0.2, wide * 0.8, wide * 0.6);
      ctx.arc(0, wide * 0.4, wide * 0.85, 0.2, Math.PI - 0.2);
      ctx.quadraticCurveTo(-wide * 1.15, -wide * 0.2, 0, -wide * 1.9);
      ctx.closePath();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.8;
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.fill();
      ctx.fillStyle = light;
      ctx.beginPath();
      ctx.ellipse(-wide * 0.28, wide * 0.1, wide * 0.18, wide * 0.38, 0.3, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }
}
