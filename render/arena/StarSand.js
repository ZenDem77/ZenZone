import { YORI_STAR } from '../../data/yori/ultimate.js';
import { GlowDisc } from '../../effects/GlowDisc.js';
import { Smoothness } from '../../systems/Smoothness.js';
import { SeededRandom } from '../SeededRandom.js';

const TAU = Math.PI * 2;
const PARTS = 8;

export class StarSand {
  constructor() {
    const { seed, count, reach, long, width } = YORI_STAR.sand;
    const random = new SeededRandom(seed);
    this.streaks = Array.from({ length: count }, () => ({ reach: random.range(...reach), angle: random.next() * TAU, long: random.range(...long), width: random.range(...width), phase: random.next() }));
  }

  get some() {
    return this.streaks.slice(0, Math.ceil(this.streaks.length * Smoothness.look.sparks));
  }

  pull(ctx, { x, y }, time, strength) {
    if (strength <= 0) return;
    const { speed, turn, color, opacity } = YORI_STAR.sand;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color;
    this.some.forEach(({ reach, angle, long, width, phase }) => {
      const share = (phase + time * speed) % 1;
      const spot = (behind, side) => {
        const at = Math.max(0, share - behind * long * 0.35);
        const far = 40 + reach * (1 - at) ** 1.4 + side * width * Math.sin(behind * Math.PI) * 0.5;
        const around = angle + at * turn + 0.5 * at * at;
        ctx.lineTo(Math.cos(around) * far, Math.sin(around) * far);
      };
      ctx.globalAlpha = opacity * strength * Math.sin(share * Math.PI);
      ctx.beginPath();
      for (let part = 0; part <= PARTS; part++) spot(part / PARTS, 1);
      for (let part = PARTS; part >= 0; part--) spot(part / PARTS, -1);
      ctx.fill();
    });
    ctx.restore();
  }

  gust(ctx, { x, y }, age, strength) {
    if (strength <= 0) return;
    const { color, gust: { rings, every, time, reach, width, opacity } } = YORI_STAR.sand;
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    for (let ring = 0; ring < rings; ring++) {
      const share = ((age - ring * every) % time) / time;
      if (share <= 0) continue;
      const far = 60 + reach * share;
      ctx.globalAlpha = opacity * strength * (1 - share);
      ctx.lineWidth = width * (0.3 + share);
      for (let part = 0; part < 5; part++) {
        const at = (part / 5) * TAU + ring * 1.3 + age * 0.9;
        ctx.beginPath();
        ctx.arc(0, 0, far * (1 + 0.05 * Math.sin(part * 2.1)), at, at + 0.75);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  static wall(ctx, { x, y, radius, angle, turn }, strength) {
    const { count, size, ahead, opacity, color } = YORI_STAR.wall;
    const wanted = Math.ceil(count * Smoothness.look.sparks);
    for (let index = 0; index < wanted; index++) {
      const spread = ((index + 0.5) / wanted - 0.5) * 2.1;
      const puff = Math.abs(Math.sin(index * 12.9 + turn * 0.8));
      const reach = radius + ahead * (0.4 + puff);
      GlowDisc.render(ctx, x + Math.cos(angle + spread) * reach, y + Math.sin(angle + spread) * reach, size[0] + (size[1] - size[0]) * puff * 2, color, opacity * strength);
    }
  }
}
