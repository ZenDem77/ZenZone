import { BLOOD } from '../data/reaper/blood.js';
import { BANDAGE_COLORS, DROP_SIGN } from '../data/reaper/scroll.js';

const MARKS = BLOOD.marks.length;

export class BloodSign {
  static path(ctx, size) {
    ctx.beginPath();
    ctx.moveTo(0, -size);
    ctx.bezierCurveTo(size * 0.3, -size * 0.35, size * 0.78, -size * 0.05, size * 0.74, size * 0.38);
    ctx.bezierCurveTo(size * 0.7, size * 1.1, -size * 0.7, size * 1.1, -size * 0.74, size * 0.38);
    ctx.bezierCurveTo(-size * 0.78, -size * 0.05, -size * 0.3, -size * 0.35, 0, -size);
    ctx.closePath();
  }

  static drop(ctx, size, filled, opacity = 1) {
    const { line, ink, empty, blood, light } = DROP_SIGN;
    ctx.save();
    ctx.globalAlpha *= opacity;
    BloodSign.path(ctx, size);
    ctx.fillStyle = empty;
    ctx.fill();
    if (filled > 0) {
      ctx.save();
      ctx.clip();
      ctx.fillStyle = blood;
      const top = size * 0.92 - size * 1.92 * Math.min(1, filled);
      ctx.fillRect(-size, top, size * 2, size - top);
      ctx.fillStyle = light;
      ctx.beginPath();
      ctx.ellipse(-size * 0.3, size * 0.42, size * 0.12, size * 0.24, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    BloodSign.path(ctx, size);
    ctx.strokeStyle = ink;
    ctx.lineWidth = line;
    ctx.stroke();
    ctx.restore();
  }

  static chapter(ctx, size, lit) {
    BloodSign.drop(ctx, size, lit);
  }

  static goal(ctx, size, done) {
    BloodSign.drop(ctx, size, done ? 1 : 0, done ? 1 : 0.75);
  }

  static phase(ctx, size, index, reached) {
    BloodSign.drop(ctx, size, index / MARKS, reached ? 1 : 0.6);
  }

  static dot(ctx, radius) {
    BloodSign.drop(ctx, radius * 1.2, 1);
  }

  static mark(ctx, size) {
    BloodSign.drop(ctx, size, 1);
  }

  static get light() {
    return BANDAGE_COLORS.halo;
  }
}
