import { MOON_COLORS, MOON_DISC } from '../../data/moonglassScreen.js';
import { GlowDisc } from '../../effects/GlowDisc.js';
import { MoonShape } from '../MoonShape.js';

const TAU = Math.PI * 2;
const COLORS = MOON_COLORS.disc;

export class MoonDisc {
  static render(ctx, x, y, radius, { lit, gold = 0 }, time = 0) {
    const { size, grow, opacity, bright } = MOON_DISC.halo;
    ctx.save();
    ctx.translate(x, y);
    if (lit > 0) {
      const reach = radius * (size + lit * grow);
      GlowDisc.render(ctx, 0, 0, reach, COLORS.glow, (opacity + lit * bright) * (1 - gold));
      GlowDisc.render(ctx, 0, 0, reach, COLORS.goldGlow, (opacity + lit * bright) * gold);
    }
    if (gold > 0) MoonDisc.renderCorona(ctx, radius, gold, time);
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, TAU);
    ctx.fillStyle = COLORS.dark;
    ctx.fill();
    ctx.strokeStyle = COLORS.edge;
    ctx.lineWidth = Math.max(1, radius * 0.008);
    ctx.stroke();
    if (lit > 0) {
      MoonShape.trace(ctx, radius, lit);
      ctx.clip();
      MoonDisc.renderFace(ctx, radius, COLORS.face, COLORS.crater, 1);
      if (gold > 0) MoonDisc.renderFace(ctx, radius, COLORS.goldFace, COLORS.goldCrater, gold);
    }
    ctx.restore();
  }

  static renderFace(ctx, radius, face, crater, opacity) {
    ctx.save();
    ctx.globalAlpha *= opacity;
    ctx.fillStyle = face;
    ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
    ctx.globalAlpha *= MOON_DISC.crater;
    ctx.fillStyle = crater;
    for (const [x, y, size] of MOON_DISC.craters) {
      ctx.beginPath();
      ctx.arc(x * radius, y * radius, size * radius, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  static renderCorona(ctx, radius, opacity, time) {
    const { ring, from, to, short, long, every, count, turn, least, width } = MOON_DISC.corona;
    ctx.save();
    ctx.globalAlpha *= opacity;
    ctx.strokeStyle = COLORS.corona;
    ctx.lineWidth = Math.max(1.4, radius * width);
    ctx.beginPath();
    ctx.arc(0, 0, radius * ring, 0, TAU);
    ctx.stroke();
    if (radius > least) {
      ctx.beginPath();
      for (let index = 0; index < count; index++) {
        const angle = (index / count) * TAU + time * turn;
        const reach = to + (index % every ? short : long) + 0.01 * Math.sin(time * 2 + index);
        ctx.moveTo(Math.cos(angle) * radius * from, Math.sin(angle) * radius * from);
        ctx.lineTo(Math.cos(angle) * radius * reach, Math.sin(angle) * radius * reach);
      }
      ctx.stroke();
    }
    ctx.restore();
  }
}
