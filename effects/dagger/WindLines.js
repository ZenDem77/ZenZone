import { DAGGER_WIRE_ART } from '../../data/dagger/wire.js';
import { SeededRandom } from '../../render/SeededRandom.js';

const { lines: LINES } = DAGGER_WIRE_ART.speed;

export class WindLines {
  constructor() {
    const random = new SeededRandom(LINES.seed);
    this.lines = Array.from({ length: LINES.count }, (_, index) => ({
      side: index % 2 ? 1 : -1,
      away: LINES.clear + (1 - LINES.clear) * ((index + random.next()) / LINES.count),
      at: random.next(),
      long: random.range(...LINES.long),
      wide: random.range(...LINES.wide),
      pace: random.range(...LINES.pace),
      color: LINES.colors[Math.floor(random.next() * LINES.colors.length)],
    }));
  }

  update(realDt) {
    this.lines.forEach((line) => { line.at = (line.at + line.pace * realDt) % 1; });
  }

  render(ctx, { left, right, top, bottom }, angle, strength) {
    const half = Math.hypot(right - left, bottom - top) / 2;
    const across = (Math.abs(Math.sin(angle)) * (right - left) + Math.abs(Math.cos(angle)) * (bottom - top)) / 2;
    ctx.save();
    ctx.translate((left + right) / 2, (top + bottom) / 2);
    ctx.rotate(angle);
    const alpha = ctx.globalAlpha * strength * LINES.opacity;
    for (const { side, away, at, long, wide, pace, color } of this.lines) {
      const x = half + long - at * (half * 2 + long * 2);
      const y = side * away * across;
      ctx.globalAlpha = alpha * Math.min(1, pace / LINES.pace[1]);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(x - long * 0.2, y - wide / 2);
      ctx.lineTo(x, y);
      ctx.lineTo(x - long * 0.2, y + wide / 2);
      ctx.lineTo(x + long, y);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
}
