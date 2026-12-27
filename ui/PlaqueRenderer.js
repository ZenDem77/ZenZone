import { CONFIG } from '../data/config.js';
import { ThemePanel } from './ThemePanel.js';

export class PlaqueRenderer {
  static trace(ctx, x, y, width, height, cut) {
    ctx.beginPath();
    ctx.moveTo(x + cut, y);
    ctx.lineTo(x + width - cut, y);
    ctx.quadraticCurveTo(x + width - cut, y + cut, x + width, y + cut);
    ctx.lineTo(x + width, y + height - cut);
    ctx.quadraticCurveTo(x + width - cut, y + height - cut, x + width - cut, y + height);
    ctx.lineTo(x + cut, y + height);
    ctx.quadraticCurveTo(x + cut, y + height - cut, x, y + height - cut);
    ctx.lineTo(x, y + cut);
    ctx.quadraticCurveTo(x + cut, y + cut, x + cut, y);
    ctx.closePath();
  }

  static render(ctx, { x, y, width, height }, { fill, trim, ink, lit, enabled, gems = true }) {
    const { cut, inset, outline, trimWidth, sheen, gem, gemInset, gemFrom, glow, idleTrim } = CONFIG.menus.plaque;
    const corner = Math.min(cut, height * 0.2);
    ctx.save();
    if (lit) {
      ctx.shadowColor = trim;
      ctx.shadowBlur = glow;
    }
    PlaqueRenderer.trace(ctx, x, y, width, height, corner);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.shadowBlur = 0;
    const shine = ctx.createLinearGradient(0, y, 0, y + height);
    shine.addColorStop(0, `rgba(255, 255, 255, ${sheen})`);
    shine.addColorStop(0.5, 'rgba(255, 255, 255, 0)');
    shine.addColorStop(1, `rgba(0, 0, 0, ${sheen})`);
    ctx.fillStyle = shine;
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = outline;
    ctx.stroke();
    ctx.globalAlpha *= enabled ? 1 : idleTrim;
    ctx.strokeStyle = trim;
    ctx.lineWidth = trimWidth;
    PlaqueRenderer.trace(ctx, x + inset, y + inset, width - inset * 2, height - inset * 2, corner);
    ctx.stroke();
    if (gems && height >= gemFrom && width > height * 2) {
      ctx.fillStyle = trim;
      for (const side of [x + gemInset, x + width - gemInset]) ThemePanel.gem(ctx, side, y + height / 2, gem);
    }
    ctx.restore();
  }
}
