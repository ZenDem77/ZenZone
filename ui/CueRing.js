import { CONFIG } from '../data/config.js';

export class CueRing {
  static render(ctx, x, y, targetRadius, color, remaining) {
    const { flashDuration, cueRing } = CONFIG.combat;
    const closing = Math.min(1, Math.max(0, remaining / flashDuration));
    ctx.save();
    const outline = CONFIG.theme.telegraphOutline;
    ctx.globalAlpha = 0.5 + 0.5 * (1 - closing);
    ctx.beginPath();
    ctx.arc(x, y, targetRadius + cueRing.startOffset * closing, 0, Math.PI * 2);
    ctx.strokeStyle = outline.color;
    ctx.lineWidth = cueRing.lineWidth + outline.width * 2;
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = cueRing.lineWidth;
    ctx.stroke();
    ctx.restore();
  }
}
