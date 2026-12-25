import { SeededRandom } from './SeededRandom.js';

const TAU = Math.PI * 2;
const CRATERS = (() => {
  const random = new SeededRandom(77);
  return Array.from({ length: 7 }, () => ({ angle: random.range(0, TAU), far: random.range(0.12, 0.72), size: random.range(0.08, 0.2) }));
})();

export class MoonShape {
  static trace(ctx, radius, lit) {
    const bulge = Math.cos(Math.PI * Math.min(1, Math.max(0, lit)));
    ctx.beginPath();
    ctx.arc(0, 0, radius, -Math.PI / 2, Math.PI / 2);
    ctx.ellipse(0, 0, Math.abs(bulge) * radius, radius, 0, Math.PI / 2, -Math.PI / 2, bulge > 0);
    ctx.closePath();
  }

  static render(ctx, radius, lit, { colors, tilt = 0, line = 1.5, back = 0.7, opacity = 1 }) {
    ctx.save();
    ctx.globalAlpha *= opacity;
    ctx.rotate(tilt);
    ctx.save();
    ctx.globalAlpha *= back;
    ctx.fillStyle = colors.dark;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, TAU);
    ctx.fill();
    ctx.restore();
    ctx.lineWidth = line * 2.2;
    ctx.strokeStyle = colors.ink;
    ctx.beginPath();
    ctx.arc(0, 0, radius + line * 0.5, 0, TAU);
    ctx.stroke();
    ctx.lineWidth = line * 0.8;
    ctx.strokeStyle = colors.rim;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, TAU);
    ctx.stroke();
    if (lit > 0.01) MoonShape.renderLight(ctx, radius, lit, colors);
    ctx.restore();
  }

  static renderLight(ctx, radius, lit, colors) {
    ctx.save();
    MoonShape.trace(ctx, radius, lit);
    ctx.clip();
    const fill = ctx.createRadialGradient(radius * 0.35, -radius * 0.2, radius * 0.1, 0, 0, radius * 1.05);
    fill.addColorStop(0, colors.light);
    fill.addColorStop(0.62, colors.body);
    fill.addColorStop(1, colors.shade);
    ctx.fillStyle = fill;
    ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
    ctx.globalAlpha *= 0.3;
    ctx.fillStyle = colors.shade;
    CRATERS.forEach(({ angle, far, size }) => {
      ctx.beginPath();
      ctx.arc(Math.cos(angle) * far * radius, Math.sin(angle) * far * radius, size * radius, 0, TAU);
      ctx.fill();
    });
    ctx.restore();
  }
}
