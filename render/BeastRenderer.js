import { BEAST_RULES } from '../data/beasts.js';
import { ShapePainter } from './ShapePainter.js';

const TAU = Math.PI * 2;

export class BeastRenderer {
  static render(ctx, beast, clock, time, { size = 1, trim = null } = {}) {
    const lift = beast.lift(clock);
    const lunge = beast.reachOut(clock);
    const alpha = Math.max(0, Math.min(1, beast.opacity)) * BEAST_RULES.opacity;
    if (alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha *= alpha;
    BeastRenderer.renderSmoke(ctx, beast);
    beast.renderStrike(ctx, clock);
    BeastRenderer.renderShadow(ctx, beast, lift, size);
    ctx.translate(beast.x + Math.cos(beast.angle) * lunge, beast.y + Math.sin(beast.angle) * lunge - lift);
    ctx.rotate(beast.angle);
    BeastRenderer.draw(ctx, beast.settings.look, beast.radius * size * (1 + lift * 0.0025), { stride: beast.stride, time, airborne: lift > 0, trim });
    ctx.restore();
  }

  static renderSmoke(ctx, { smoke, radius }) {
    const { color, count, gap, size, opacity, drift } = BEAST_RULES.smoke;
    ctx.save();
    ctx.fillStyle = color;
    const base = ctx.globalAlpha;
    smoke.forEach(({ x, y, age }) => {
      const share = Math.min(1, age / (gap * count * 2));
      ctx.globalAlpha = base * opacity * (1 - share);
      ctx.beginPath();
      ctx.arc(x, y - radius * drift * share, radius * size * (0.8 + share), 0, TAU);
      ctx.fill();
    });
    ctx.restore();
  }

  static renderShadow(ctx, { x, y, radius }, lift, size) {
    const { color, opacity } = BEAST_RULES.shadow;
    const shrink = size * (1 - Math.min(0.4, lift * 0.004));
    ctx.save();
    ctx.globalAlpha *= opacity;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x + 3, y + 5, radius * 1.25 * shrink, radius * 0.95 * shrink, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  static draw(ctx, { legs, parts, trims }, unit, { stride = 0, time = 0, airborne = false, trim = null } = {}) {
    legs.forEach((part) => [1, -1].forEach((side) => {
      const { reach, late } = part.step;
      const swing = airborne ? 0.9 * (part.at[0] > 0 ? 1 : -1) : Math.sin(stride / (unit * 0.62) + (late + (side < 0 ? 0.5 : 0)) * TAU);
      ShapePainter.drawPart(ctx, { ...part, at: [part.at[0] + swing * reach, part.at[1]] }, unit, time, side);
    }));
    ShapePainter.draw(ctx, parts, unit, time);
    ShapePainter.draw(ctx, trims?.[trim], unit, time);
  }
}
