import { CONFIG } from '../data/config.js';
import { ParchmentRenderer } from '../guide/ParchmentRenderer.js';

export class ThemePanel {
  static sheets = new Map();

  static get settings() {
    return CONFIG.menus.panel;
  }

  static parchment(ctx, x, y, width, height, seed = ThemePanel.settings.seed) {
    if (!ThemePanel.sheets.has(seed)) ThemePanel.sheets.set(seed, new ParchmentRenderer(seed));
    ThemePanel.sheets.get(seed).render(ctx, x, y, width, height);
  }

  static board(ctx, x, y, width, height) {
    const { board } = ThemePanel.settings;
    const { cover } = CONFIG.characterScreen.book;
    const { edge } = board;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x - edge, y - edge, width + edge * 2, height + edge * 2, cover.radius);
    ctx.fillStyle = cover.color;
    ctx.fill();
    ctx.strokeStyle = cover.edge;
    ctx.lineWidth = board.outline;
    ctx.stroke();
    ctx.strokeStyle = cover.stitch.color;
    ctx.lineWidth = cover.stitch.width;
    ctx.setLineDash(cover.stitch.dash);
    ctx.beginPath();
    ctx.roundRect(x - edge / 2, y - edge / 2, width + edge, height + edge, cover.radius / 2);
    ctx.stroke();
    ctx.restore();
    ThemePanel.parchment(ctx, x, y, width, height);
  }

  static divider(ctx, centerX, y, width, color = CONFIG.theme.accent) {
    const { gem, gap, lineWidth } = ThemePanel.settings.divider;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.beginPath();
    for (const side of [-1, 1]) {
      ctx.moveTo(centerX + side * gap, y);
      ctx.lineTo(centerX + (side * width) / 2, y);
    }
    ctx.stroke();
    ThemePanel.gem(ctx, centerX, y, gem);
    for (const side of [-1, 1]) ThemePanel.gem(ctx, centerX + (side * width) / 2, y, gem / 2);
    ctx.restore();
  }

  static gem(ctx, x, y, size) {
    ctx.beginPath();
    ctx.moveTo(x, y - size);
    ctx.lineTo(x + size, y);
    ctx.lineTo(x, y + size);
    ctx.lineTo(x - size, y);
    ctx.closePath();
    ctx.fill();
  }

  static heading(ctx, text, y, subtitle = null) {
    const { theme, canvas } = CONFIG;
    const { size, subtitleSize, subtitleGap, dividerGap, dividerWidth, color, muted, outline, outlineWidth } = ThemePanel.settings.heading;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = outline;
    ctx.lineWidth = outlineWidth;
    ctx.font = `bold ${size}px ${theme.font}`;
    ctx.strokeText(text, canvas.width / 2, y);
    ctx.fillStyle = color;
    ctx.fillText(text, canvas.width / 2, y);
    if (subtitle) {
      ctx.font = `italic ${subtitleSize}px ${theme.font}`;
      ctx.strokeText(subtitle, canvas.width / 2, y + subtitleGap);
      ctx.fillStyle = muted;
      ctx.fillText(subtitle, canvas.width / 2, y + subtitleGap);
    }
    ctx.restore();
    if (!subtitle) ThemePanel.divider(ctx, canvas.width / 2, y + dividerGap, dividerWidth, color);
  }
}
