import { CONFIG } from '../data/config.js';
import { HAZARD_VIEW } from '../data/dungeonBosses.js';

export class WarningZone {
  static paint(ctx, trace, color, progress) {
    const { floor, fill, line } = HAZARD_VIEW;
    const outline = CONFIG.theme.telegraphOutline;
    ctx.fillStyle = color;
    ctx.globalAlpha = floor;
    trace(1);
    ctx.fill();
    ctx.globalAlpha = fill;
    trace(progress);
    ctx.fill();
    ctx.globalAlpha = 0.6 + 0.4 * progress;
    trace(1);
    ctx.strokeStyle = outline.color;
    ctx.lineWidth = line + outline.width;
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = line;
    ctx.stroke();
  }
}
