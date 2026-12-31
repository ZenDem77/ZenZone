import { DAGGER_BOLT } from '../../data/dagger/effects.js';
import { CONFIG } from '../../data/config.js';
import { SeededRandom } from '../../render/SeededRandom.js';

const { life: LIFE, steps: STEPS, jitter: JITTER, fade: FADE, width: WIDTH, thin: THIN, halo: HALO, core: CORE, dark: DARK, branches: BRANCHES, taper: TAPER } = DAGGER_BOLT;
const PALE = [[HALO.color, HALO.width, HALO.opacity], [CORE, 1, 1]];
const BLACK = [[HALO.color, HALO.width, HALO.opacity], [CORE, DARK.edge, 1], [DARK.color, DARK.core, 1]];

export class BoltArt {
  static strike(from, to, options) {
    return BoltArt.along((share) => ({ x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share }), options);
  }

  static along(pointAt, { seed, size = 1, spread = 1 }) {
    const random = new SeededRandom(seed);
    const [from, to] = [pointAt(0), pointAt(1)];
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    const steps = Math.round(Math.min(STEPS.most, Math.max(STEPS.least, length / STEPS.every)));
    const wide = Math.min(JITTER.most, JITTER.base + length * JITTER.share) * spread;
    let side = random.next() < 0.5 ? 1 : -1;
    const points = Array.from({ length: steps + 1 }, (_, index) => {
      if (index === 0 || index === steps) return { ...pointAt(index / steps) };
      const { x, y } = pointAt((index + random.range(-JITTER.along, JITTER.along)) / steps);
      const [before, after] = [pointAt((index - 1) / steps), pointAt((index + 1) / steps)];
      const angle = Math.atan2(after.y - before.y, after.x - before.x);
      const away = side * random.range(JITTER.least, 1) * wide;
      if (random.next() > JITTER.stays) side = -side;
      return { x: x - Math.sin(angle) * away, y: y + Math.cos(angle) * away };
    });
    return { points, age: 0, size };
  }

  static branches({ points, size }, { seed, count }) {
    const random = new SeededRandom(seed).fork(count);
    const [first, last] = [points[0], points.at(-1)];
    const length = Math.hypot(last.x - first.x, last.y - first.y);
    const heading = Math.atan2(last.y - first.y, last.x - first.x);
    return Array.from({ length: count }, (_, index) => {
      const share = BRANCHES.from[0] + ((BRANCHES.from[1] - BRANCHES.from[0]) * (index + random.next())) / count;
      const start = points[Math.min(points.length - 2, Math.max(1, Math.round(share * (points.length - 1))))];
      const angle = heading + random.range(...BRANCHES.turn) * (index % 2 === 0 ? 1 : -1);
      const long = length * random.range(...BRANCHES.long);
      const end = { x: start.x + Math.cos(angle) * long, y: start.y + Math.sin(angle) * long };
      return BoltArt.strike(start, end, { seed: seed + index + 1, size: size * BRANCHES.width, spread: BRANCHES.wide });
    });
  }

  static pass(bolt, dt) {
    bolt.age += dt;
  }

  static gone({ age }) {
    return age >= LIFE - CONFIG.loop.timeEpsilon;
  }

  static strength({ age }) {
    return Math.max(0, 1 - age / LIFE) ** FADE;
  }

  static render(ctx, bolt, opacity = 1, { dark = false } = {}) {
    if (BoltArt.gone(bolt)) return;
    const strength = BoltArt.strength(bolt);
    const wide = WIDTH * bolt.size * (THIN + (1 - THIN) * strength);
    ctx.save();
    ctx.lineJoin = 'miter';
    ctx.lineCap = 'round';
    const alpha = ctx.globalAlpha * opacity * strength;
    for (const [color, share, shown] of dark ? BLACK : PALE) {
      ctx.globalAlpha = alpha * shown;
      if (bolt.size >= TAPER.from) BoltArt.fill(ctx, bolt.points, wide * share, color);
      else BoltArt.line(ctx, bolt.points, wide * share, color);
    }
    ctx.restore();
  }

  static line(ctx, points, width, color) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    points.forEach(({ x, y }, index) => (index === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.stroke();
  }

  static fill(ctx, points, width, color) {
    const last = points.length - 1;
    const sides = points.map(({ x, y }, index) => {
      const [before, after] = [points[Math.max(0, index - 1)], points[Math.min(last, index + 1)]];
      const angle = Math.atan2(after.y - before.y, after.x - before.x);
      const half = (width / 2) * (TAPER.ends + (1 - TAPER.ends) * Math.sin(Math.PI * Math.min(1, (index / last) * TAPER.lean)));
      const [nx, ny] = [-Math.sin(angle) * half, Math.cos(angle) * half];
      return [x + nx, y + ny, x - nx, y - ny];
    });
    ctx.fillStyle = color;
    ctx.beginPath();
    sides.forEach(([x, y], index) => (index === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    for (let index = last; index >= 0; index--) ctx.lineTo(sides[index][2], sides[index][3]);
    ctx.closePath();
    ctx.fill();
  }
}
