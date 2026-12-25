import { Easing } from '../Easing.js';
import { CastArt } from './CastArt.js';

const TAU = Math.PI * 2;
const STEPS = 16;

export class UndertowCast extends CastArt {
  plan(random) {
    const { arms, drops } = this.settings;
    this.arms = Array.from({ length: arms }, (_, index) => ({ angle: (index / arms) * TAU, wide: random.range(0.8, 1.2) }));
    this.drops = Array.from({ length: drops }, () => ({ angle: random.range(0, TAU), late: random.range(0, 0.5), far: random.range(0.7, 1.15), size: random.range(3, 7) }));
  }

  lift(share) {
    return 9 * Easing.out(share);
  }

  renderUnder(ctx, share) {
    const { reach } = this.settings;
    const grown = Easing.out(share);
    ctx.save();
    ctx.rotate(share * 4.2);
    this.arms.forEach(({ angle, wide }, index) => {
      for (const [color, scale] of [[this.colors.deep, 1], [index % 2 ? this.colors.core : this.colors.mid, 0.55]]) {
        ctx.fillStyle = color;
        ctx.beginPath();
        for (let step = 0; step <= STEPS * 2; step++) {
          const outward = step <= STEPS;
          const t = (outward ? step : STEPS * 2 - step) / STEPS;
          const far = 28 + (reach - 28) * t * grown;
          const thick = 26 * wide * scale * Math.sin(t * Math.PI) * grown * (outward ? -0.5 : 0.5);
          const at = angle - t * 2.4;
          ctx.lineTo(Math.cos(at) * (far + thick), Math.sin(at) * (far + thick));
        }
        ctx.fill();
      }
    });
    ctx.restore();
  }

  renderOver(ctx, share) {
    const { reach } = this.settings;
    ctx.fillStyle = this.colors.core;
    this.drops.forEach(({ angle, late, far, size }) => {
      const t = Easing.clamp01((share - late) / (1 - late));
      if (t <= 0) return;
      const at = angle + t * 2.6;
      const distance = reach * far * (1 - 0.55 * t);
      ctx.save();
      ctx.translate(Math.cos(at) * distance, Math.sin(at) * distance - Math.sin(t * Math.PI) * 30);
      ctx.rotate(at);
      ctx.beginPath();
      ctx.ellipse(0, 0, size * 0.7, size * 1.5, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    });
  }

  renderRelease(ctx, share) {
    const { reach } = this.settings;
    ctx.save();
    ctx.globalAlpha = 1 - share;
    for (const [color, late] of [[this.colors.mid, 0], [this.colors.core, 0.2]]) {
      const t = Easing.clamp01((share - late) / (1 - late));
      ctx.strokeStyle = color;
      ctx.lineWidth = 16 * (1 - t) + 1;
      ctx.beginPath();
      ctx.arc(0, 0, reach * (0.4 + 1.3 * Easing.out(t)), share * 5, share * 5 + 4.6);
      ctx.stroke();
    }
    ctx.restore();
  }
}
