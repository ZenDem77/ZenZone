import { CONFIG } from '../../data/config.js';
import { CompanionRenderer } from '../../render/CompanionRenderer.js';

const TAU = Math.PI * 2;

export class SealRenderer {
  static snow(ctx, x, y, radius) {
    const { fill, edge, mark } = CONFIG.menus.seal.snow;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = fill;
    ctx.strokeStyle = edge;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = mark;
    ctx.lineCap = 'round';
    ctx.beginPath();
    CompanionRenderer.flake(ctx, radius * 0.66);
    ctx.stroke();
    ctx.restore();
  }

  static render(ctx, x, y, radius, index, won) {
    const { idle, idleOpacity, dash, colors, ink, mark } = CONFIG.menus.seal;
    ctx.save();
    ctx.translate(x, y);
    if (!won) {
      ctx.globalAlpha *= idleOpacity;
      ctx.strokeStyle = idle;
      ctx.lineWidth = 1.5;
      ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.86, 0, TAU);
      ctx.stroke();
      ctx.restore();
      return;
    }
    ctx.fillStyle = colors[index];
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let step = 0; step <= 40; step++) {
      const angle = (step / 40) * TAU;
      const size = radius * (1 + 0.07 * Math.sin(angle * 5 + index) + 0.04 * Math.sin(angle * 9 + index * 3));
      ctx.lineTo(Math.cos(angle) * size, Math.sin(angle) * size);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = mark;
    ctx.globalAlpha *= 0.85;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.72, 0, TAU);
    ctx.stroke();
    ctx.fillStyle = mark;
    ctx.beginPath();
    for (let point = 0; point < 8; point++) {
      const angle = (point / 8) * TAU - Math.PI / 2;
      const size = radius * (point % 2 ? 0.17 : 0.52);
      ctx.lineTo(Math.cos(angle) * size, Math.sin(angle) * size);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}
