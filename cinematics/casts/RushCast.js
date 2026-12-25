import { Easing } from '../Easing.js';
import { Ribbon } from '../ultimates/Ribbon.js';
import { CastArt } from './CastArt.js';

const TAU = Math.PI * 2;

export class RushCast extends CastArt {
  plan(random) {
    const { eyes, trails } = this.settings;
    this.eyes = Array.from({ length: eyes }, (_, index) => ({ angle: this.angle + Math.PI + ((index + 0.5) / eyes - 0.5) * 4.2 + random.range(-0.12, 0.12), far: random.range(0.85, 1.2), at: random.range(0, 0.3), size: random.range(8, 13) }));
    this.trails = Array.from({ length: trails }, (_, index) => ({ side: ((index + 0.5) / trails - 0.5) * 150 + random.range(-8, 8), late: random.range(0, 0.25), width: random.range(9, 17) }));
  }

  renderUnder(ctx, share) {
    const { rings, reach } = this.settings;
    ctx.save();
    ctx.strokeStyle = this.colors.mid;
    for (let index = 0; index < rings; index++) {
      const t = Easing.clamp01(share * 1.7 - index * 0.28);
      if (t <= 0 || t >= 1) continue;
      ctx.globalAlpha = 1 - t;
      ctx.lineWidth = 7 * (1 - t);
      ctx.beginPath();
      ctx.arc(0, 0, reach * Easing.out(t), 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
  }

  renderOver(ctx, share) {
    const { from, to } = this.settings;
    this.eyes.forEach(({ angle, far, at, size }) => {
      const come = Easing.clamp01((share - at) / 0.62);
      if (come <= 0) return;
      const distance = (from + (to - from) * Easing.inOut(come)) * far;
      const open = Math.min(1, come * 4);
      ctx.save();
      ctx.translate(Math.cos(angle) * distance, Math.sin(angle) * distance);
      ctx.rotate(angle + Math.PI / 2);
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(side * size * 0.95, 0);
        ctx.rotate(side * -0.42);
        for (const [color, scale] of [[this.colors.deep, 1.5], [this.colors.core, 1]]) {
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.ellipse(0, 0, size * 0.72 * scale, size * 0.34 * open * scale, 0, 0, TAU);
          ctx.fill();
        }
        ctx.fillStyle = this.colors.dark;
        ctx.beginPath();
        ctx.ellipse(0, 0, size * 0.12, size * 0.3 * open, 0, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    });
  }

  renderRelease(ctx, share) {
    ctx.save();
    ctx.rotate(this.angle);
    this.trails.forEach(({ side, late, width }) => {
      const t = Easing.clamp01((share - late) / (1 - late));
      if (t <= 0 || t >= 1) return;
      const head = -90 + 420 * Easing.out(t);
      Ribbon.line(ctx, { x: head - 190 * (1 - t), y: side }, { x: head, y: side * 0.8 }, { width: width * (1 - t * 0.6), colors: this.colors, opacity: 1 - t ** 2 });
    });
    ctx.restore();
  }
}
