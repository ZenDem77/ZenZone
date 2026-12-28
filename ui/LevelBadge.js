import { CONFIG } from '../data/config.js';

export class LevelBadge {
  get settings() {
    return CONFIG.hud.levelBadge;
  }

  render(ctx, level, rightX, centerY) {
    const { fontSize, outline } = this.settings;
    const text = `Lv ${level}`;
    ctx.save();
    ctx.font = `bold ${fontSize}px ${CONFIG.theme.font}`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = outline.color;
    ctx.lineWidth = outline.width;
    ctx.strokeText(text, rightX, centerY + 1);
    ctx.fillStyle = CONFIG.theme.textInverse;
    ctx.fillText(text, rightX, centerY + 1);
    ctx.restore();
  }
}
