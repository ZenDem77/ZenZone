import { CONFIG } from '../../data/config.js';
import { AGONY_LIDS } from '../../data/reaper/agony.js';

const STEPS = 40;

export class EyeLids {
  static edge(share, open, side) {
    const { arch, tilt, reach } = AGONY_LIDS;
    const { height } = CONFIG.canvas;
    const bent = Math.max(0, 4 * share * (1 - share)) ** arch;
    return height * (0.5 + tilt * (0.5 - share) * 2) + side * height * reach * open * bent;
  }

  static render(ctx, open) {
    if (open >= 1) return;
    const { width, height } = CONFIG.canvas;
    const { color, soft } = AGONY_LIDS;
    ctx.save();
    ctx.fillStyle = color;
    if (open <= 0) ctx.fillRect(0, 0, width, height);
    else for (const [extra, alpha] of [[0, 1], [soft, 0.4], [soft * 2.2, 0.22]]) {
      ctx.globalAlpha = alpha;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(-10, side < 0 ? -10 : height + 10);
        for (let index = 0; index <= STEPS; index++) {
          const share = index / STEPS;
          const wide = 1.3;
          const y = EyeLids.edge(0.5 + (share - 0.5) / wide, open, side) - side * extra * Math.min(1, open * 4);
          ctx.lineTo(share * width, y);
        }
        ctx.lineTo(width + 10, side < 0 ? -10 : height + 10);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
  }
}
