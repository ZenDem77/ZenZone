import { CONFIG } from '../data/config.js';

export class NewsDot {
  static render(ctx, x, y, radius) {
    const { color, outline, line } = CONFIG.hud.newsDot;
    ctx.save();
    ctx.fillStyle = color;
    ctx.strokeStyle = outline;
    ctx.lineWidth = line;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}
