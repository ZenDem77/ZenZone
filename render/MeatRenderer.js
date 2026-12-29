import { BAIT } from '../data/usableItems.js';

const TAU = Math.PI * 2;

export class MeatRenderer {
  static render(ctx, { x, y, height = 0, turn = 0 }, { left = 1, time = 0, smells = false }) {
    const { size, shade, outline } = BAIT.look;
    ctx.save();
    ctx.translate(x, y);
    ctx.save();
    ctx.globalAlpha *= shade;
    ctx.fillStyle = outline;
    ctx.beginPath();
    ctx.ellipse(0, size * 0.55, size * 1.1, size * 0.42, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.translate(0, -height);
    ctx.rotate(-0.45 + turn);
    MeatRenderer.piece(ctx, size, left);
    ctx.restore();
    if (smells) MeatRenderer.smell(ctx, time, left);
    ctx.restore();
  }

  static piece(ctx, size, left) {
    const { flesh, fat, seared, bone, outline } = BAIT.look;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = outline;
    ctx.lineWidth = Math.max(1.5, size * 0.12);
    ctx.fillStyle = bone;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(size * 1.28 * side, -size * 0.15, size * 0.24, 0, TAU);
      ctx.moveTo(size * 1.28 * side + size * 0.24, size * 0.17);
      ctx.arc(size * 1.28 * side, size * 0.17, size * 0.24, 0, TAU);
      ctx.stroke();
      ctx.fill();
    }
    ctx.beginPath();
    ctx.roundRect(-size * 1.25, -size * 0.17, size * 2.5, size * 0.34, size * 0.15);
    ctx.stroke();
    ctx.fill();
    if (left <= 0) return;
    const wide = size * 0.95 * (0.3 + 0.7 * left);
    const high = size * 0.72 * (0.45 + 0.55 * left);
    ctx.beginPath();
    ctx.ellipse(0, 0, wide, high, 0, 0, TAU);
    ctx.fillStyle = seared;
    ctx.stroke();
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(-wide * 0.06, -high * 0.12, wide * 0.8, high * 0.74, 0, 0, TAU);
    ctx.fillStyle = flesh;
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(-wide * 0.24, -high * 0.36, wide * 0.36, high * 0.18, -0.2, 0, TAU);
    ctx.fillStyle = fat;
    ctx.fill();
  }

  static smell(ctx, time, left) {
    const { color, count, rise, period, sway, opacity } = BAIT.look.smell;
    const { size } = BAIT.look;
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    ctx.lineWidth = 2.5;
    for (let index = 0; index < count; index++) {
      const progress = (time / period + index / count) % 1;
      const x = (index - (count - 1) / 2) * size * 0.7;
      const y = -size * 0.8 - progress * rise;
      const bend = Math.sin(time * 2.4 + index * 2) * sway;
      ctx.save();
      ctx.globalAlpha *= Math.sin(Math.PI * progress) * opacity * (0.4 + 0.6 * left);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.bezierCurveTo(x + bend, y - 6, x - bend, y - 12, x + bend * 0.4, y - 18);
      ctx.stroke();
      ctx.restore();
    }
  }
}
