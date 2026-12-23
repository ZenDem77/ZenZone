import { ZEN_COLORS } from '../../data/zenSkills.js';
import { Easing } from '../../cinematics/Easing.js';
import { SeededRandom } from '../SeededRandom.js';

const TAU = Math.PI * 2;

export class ShardBurst {
  static render(ctx, x, y, progress, { count, reach, size, colors, seed = 7 }) {
    if (progress < 0 || progress >= 1) return;
    const random = new SeededRandom(seed);
    const out = Easing.out(progress);
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha *= 1 - Easing.in(progress);
    ctx.strokeStyle = ZEN_COLORS.ink;
    ctx.lineWidth = 2.5;
    ctx.lineJoin = 'round';
    for (let index = 0; index < count; index++) {
      const angle = ((index + random.range(-0.35, 0.35)) / count) * TAU;
      const far = reach * random.range(0.45, 1.1) * out;
      const long = size * random.range(0.6, 1.3) * (1 - progress * 0.75);
      const spin = angle + random.range(-3, 3) * progress;
      ctx.save();
      ctx.translate(Math.cos(angle) * far, Math.sin(angle) * far);
      ctx.rotate(spin);
      ctx.beginPath();
      [[long, 0], [-long * 0.5, long * 0.45], [-long * 0.7, -long * 0.35]].forEach((point) => ctx.lineTo(...point));
      ctx.closePath();
      ctx.fillStyle = colors[index % colors.length];
      ctx.stroke();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }
}
