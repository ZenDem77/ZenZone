import { SeededRandom } from '../../render/SeededRandom.js';
import { Easing } from '../../cinematics/Easing.js';

const TAU = Math.PI * 2;
const STEPS = 22;

export class WhirlpoolArt {
  constructor(settings) {
    this.settings = settings;
    const { look } = settings;
    const random = new SeededRandom(look.seed);
    this.arms = Array.from({ length: look.arms }, (_, index) => ({ angle: (index / look.arms) * TAU, width: random.range(0.8, 1.25), curl: random.range(2.6, 3.4) }));
    this.drops = Array.from({ length: look.drops }, () => ({ angle: random.range(0, TAU), phase: random.range(0, 1), rate: random.range(0.5, 0.9), size: random.range(2, 4.2) }));
  }

  render(ctx, { x, y }, age) {
    const { radius, duration, close, colors, look } = this.settings;
    const open = Easing.out(Math.min(1, age / look.open));
    const fade = 1 - Easing.clamp01((age - duration) / close);
    const reach = radius * open * (0.6 + 0.4 * fade);
    const turn = age * look.spin * (1 + age * 0.12);
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = 0.5 * fade;
    ctx.fillStyle = colors.deep;
    ctx.beginPath();
    ctx.arc(0, 0, reach, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 0.45 * fade;
    ctx.fillStyle = colors.dark;
    ctx.beginPath();
    ctx.arc(0, 0, reach * 0.5, 0, TAU);
    ctx.fill();
    ctx.lineCap = 'round';
    this.arms.forEach(({ angle, width, curl }, index) => {
      ctx.fillStyle = index % 2 ? colors.core : colors.mid;
      ctx.globalAlpha = (index % 2 ? 0.75 : 0.9) * fade;
      ctx.beginPath();
      for (let step = 0; step <= STEPS * 2; step++) {
        const outward = step <= STEPS;
        const share = (outward ? step : STEPS * 2 - step) / STEPS;
        const far = reach * (0.1 + 0.88 * share);
        const thick = look.line * width * Math.sin(share * Math.PI) * (outward ? 0 : 1);
        const at = angle + turn - share * curl;
        ctx.lineTo(Math.cos(at) * (far - thick), Math.sin(at) * (far - thick));
      }
      ctx.closePath();
      ctx.fill();
    });
    ctx.globalAlpha = 0.9 * fade;
    ctx.strokeStyle = colors.core;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([18, 12]);
    ctx.lineDashOffset = -turn * reach * 0.4;
    ctx.beginPath();
    ctx.arc(0, 0, reach, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = colors.core;
    this.drops.forEach(({ angle, phase, rate, size }) => {
      const share = (age * rate + phase) % 1;
      const far = reach * (1 - share);
      const at = angle + turn + share * 3;
      ctx.globalAlpha = fade * Math.sin(share * Math.PI);
      ctx.beginPath();
      ctx.arc(Math.cos(at) * far, Math.sin(at) * far, size, 0, TAU);
      ctx.fill();
    });
    ctx.restore();
  }
}
