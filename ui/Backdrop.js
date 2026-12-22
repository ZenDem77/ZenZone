import { CONFIG } from '../data/config.js';

export class Backdrop {
  static render(ctx, name) {
    const { width, height } = CONFIG.canvas;
    const { center, edge, fill } = CONFIG.menus.backdrops[name];
    ctx.fillStyle = fill ?? Backdrop.gradient(ctx, width, height, center, edge);
    ctx.fillRect(0, 0, width, height);
  }

  static gradient(ctx, width, height, center, edge) {
    const outer = Math.hypot(width, height) / 2;
    const gradient = ctx.createRadialGradient(width / 2, height / 2, 0, width / 2, height / 2, outer);
    gradient.addColorStop(0, center);
    gradient.addColorStop(1, edge);
    return gradient;
  }
}
