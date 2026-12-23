import { CONFIG } from '../data/config.js';

export class LevelBadge {
  get settings() {
    return CONFIG.hud.levelBadge;
  }

  render(ctx, level, rightX, centerY) {
    const { width, height, fontSize, background, backgroundOpacity, outline } = this.settings;
    const x = rightX - width;
    const y = centerY - height / 2;
    const opacity = ctx.globalAlpha;
    ctx.save();
    ctx.globalAlpha = opacity * backgroundOpacity;
    ctx.fillStyle = background;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, height / 2);
    ctx.fill();
    ctx.globalAlpha = opacity * outline.opacity;
    ctx.strokeStyle = outline.color;
    ctx.lineWidth = outline.width;
    ctx.stroke();
    ctx.globalAlpha = opacity;
    ctx.fillStyle = CONFIG.theme.textInverse;
    ctx.font = `bold ${fontSize}px ${CONFIG.theme.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`Lv ${level}`, x + width / 2, centerY + 1);
    ctx.restore();
  }
}
