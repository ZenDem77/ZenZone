import { CONFIG } from '../data/config.js';

export class HintArrow {
  static render(ctx, x, y, time, pointsUp = false) {
    const { amplitude, frequency, size, gap, color } = CONFIG.tutorial.idleHint.arrow;
    const bob = amplitude * Math.sin(Math.PI * 2 * frequency * time);
    const tipY = y - gap - Math.abs(bob);
    ctx.save();
    if (pointsUp) {
      ctx.translate(0, y * 2);
      ctx.scale(1, -1);
    }
    ctx.beginPath();
    ctx.moveTo(x, tipY);
    ctx.lineTo(x - size / 2, tipY - size);
    ctx.lineTo(x - size / 5, tipY - size);
    ctx.lineTo(x - size / 5, tipY - size * 1.8);
    ctx.lineTo(x + size / 5, tipY - size * 1.8);
    ctx.lineTo(x + size / 5, tipY - size);
    ctx.lineTo(x + size / 2, tipY - size);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = CONFIG.theme.outline;
    ctx.stroke();
    ctx.restore();
  }
}
