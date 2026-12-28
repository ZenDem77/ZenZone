import { LAKE_DRESSING } from '../../data/kiyo/dressing.js';
import { SeededRandom } from '../SeededRandom.js';

const TAU = Math.PI * 2;
const LOOK = LAKE_DRESSING.shed;

export class ShedSkin {
  static spine(start, look = LOOK) {
    const { angle, turn, length, step, width, sway, wave, curl } = look;
    const count = Math.round(length / step);
    const spine = [];
    let heading = angle + turn;
    let point = start;
    for (let index = 0; index <= count; index++) {
      const share = index / count;
      const half = width * (0.72 + 0.28 * Math.sin(share * Math.PI)) * (1 - 0.55 * share ** 3) + Math.sin(index * 1.7) * 2.4;
      spine.push({ ...point, nx: -Math.sin(heading), ny: Math.cos(heading), half });
      heading += curl * step + Math.cos(((index * step) / wave) * TAU) * (sway / wave) * (step / 22);
      point = { x: point.x + Math.cos(heading) * step, y: point.y + Math.sin(heading) * step };
    }
    return spine;
  }

  static shape(ctx, spine, grow = 0) {
    ctx.beginPath();
    spine.forEach(({ x, y, nx, ny, half }) => ctx.lineTo(x + nx * (half + grow), y + ny * (half + grow)));
    [...spine].reverse().forEach(({ x, y, nx, ny, half }) => ctx.lineTo(x - nx * (half + grow), y - ny * (half + grow)));
    ctx.closePath();
  }

  static paint(ctx, start, look = LOOK) {
    const { fill, fold, light, shadow, opacity } = look;
    const spine = ShedSkin.spine(start, look);
    ctx.save();
    ctx.save();
    ctx.translate(5, 9);
    ctx.globalAlpha = 0.34;
    ctx.fillStyle = shadow;
    ShedSkin.shape(ctx, spine, 3);
    ctx.fill();
    ctx.restore();
    ctx.globalAlpha = opacity;
    ctx.fillStyle = fill;
    ShedSkin.shape(ctx, spine);
    ctx.fill();
    ctx.save();
    ShedSkin.shape(ctx, spine);
    ctx.clip();
    ShedSkin.volume(ctx, spine, look);
    ShedSkin.blotches(ctx, spine, look);
    ShedSkin.scales(ctx, spine, look);
    ShedSkin.wear(ctx, spine, look);
    ctx.restore();
    ctx.globalAlpha = opacity;
    ctx.strokeStyle = fold;
    ctx.lineWidth = 2;
    ShedSkin.shape(ctx, spine);
    ctx.stroke();
    ctx.strokeStyle = light;
    ctx.globalAlpha = opacity * 0.7;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    spine.forEach(({ x, y, nx, ny, half }) => ctx.lineTo(x - nx * half * 0.62, y - ny * half * 0.62));
    ctx.stroke();
    ctx.restore();
  }

  static band(ctx, spine, from, to) {
    ctx.beginPath();
    spine.forEach(({ x, y, nx, ny, half }) => ctx.lineTo(x + nx * half * from, y + ny * half * from));
    [...spine].reverse().forEach(({ x, y, nx, ny, half }) => ctx.lineTo(x + nx * half * to, y + ny * half * to));
    ctx.closePath();
    ctx.fill();
  }

  static volume(ctx, spine, { fold, light, opacity, bands }) {
    bands.forEach(([from, to, tone, share]) => {
      ctx.globalAlpha = opacity * share;
      ctx.fillStyle = tone === 'light' ? light : fold;
      ShedSkin.band(ctx, spine, from, to);
    });
  }

  static blotches(ctx, spine, { fold, opacity }) {
    ctx.fillStyle = fold;
    ctx.globalAlpha = opacity * 0.42;
    for (let index = 3; index < spine.length - 4; index += 5) {
      const { x, y, nx, ny, half } = spine[index];
      const way = Math.atan2(-nx, ny);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(way);
      ctx.beginPath();
      ctx.moveTo(-24, 0);
      ctx.quadraticCurveTo(-8, -half * 0.34, 0, -half * 0.62);
      ctx.quadraticCurveTo(8, -half * 0.34, 24, 0);
      ctx.quadraticCurveTo(8, half * 0.34, 0, half * 0.62);
      ctx.quadraticCurveTo(-8, half * 0.34, -24, 0);
      ctx.fill();
      ctx.restore();
    }
  }

  static scales(ctx, spine, { line, opacity }) {
    ctx.strokeStyle = line;
    ctx.lineWidth = 1.4;
    ctx.globalAlpha = opacity * 0.8;
    ctx.beginPath();
    for (let index = 0; index < spine.length - 3; index++) {
      for (const way of [-1, 1]) {
        for (let part = 0; part <= 6; part++) {
          const at = spine[Math.min(spine.length - 1, index + Math.round(part / 2.4))];
          const across = way * ((part / 6) * 2 - 1) * at.half;
          if (part === 0) ctx.moveTo(at.x + at.nx * across, at.y + at.ny * across);
          else ctx.lineTo(at.x + at.nx * across, at.y + at.ny * across);
        }
      }
    }
    ctx.stroke();
  }

  static wear(ctx, spine, { fold, holes, shadow, opacity, seed }) {
    const random = new SeededRandom(seed);
    ctx.strokeStyle = fold;
    ctx.globalAlpha = opacity * 0.8;
    ctx.lineWidth = 3;
    for (let index = 3; index < spine.length; index += 5) {
      const { x, y, nx, ny, half } = spine[index];
      const bend = random.range(-8, 8);
      const reach = random.range(-0.5, 0.2) * half;
      ctx.beginPath();
      ctx.moveTo(x + nx * half, y + ny * half);
      ctx.quadraticCurveTo(x + bend, y + bend, x + nx * reach, y + ny * reach);
      ctx.stroke();
    }
    ctx.fillStyle = shadow;
    ctx.globalAlpha = 0.45;
    for (let hole = 0; hole < holes; hole++) {
      const { x, y, nx, ny, half } = spine[random.int(4, spine.length - 5)];
      const across = random.range(-0.6, 0.6) * half;
      ctx.beginPath();
      ctx.ellipse(x + nx * across, y + ny * across, random.range(6, 15), random.range(4, 9), random.next() * TAU, 0, TAU);
      ctx.fill();
    }
    const [end] = spine;
    ctx.beginPath();
    ctx.ellipse(end.x, end.y, 12, end.half * 0.9, Math.atan2(end.ny, end.nx) - Math.PI / 2, 0, TAU);
    ctx.fill();
  }
}
