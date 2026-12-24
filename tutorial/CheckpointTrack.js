import { CONFIG } from '../data/config.js';
import { ThemePanel } from '../ui/ThemePanel.js';
import { CheckpointSystem } from '../systems/CheckpointSystem.js';

export class CheckpointTrack {
  static render(ctx, difficulty, top, label) {
    const settings = CONFIG.tutorial.checkpointTrack;
    const { theme } = CONFIG;
    const cap = CONFIG.difficulty.levels[difficulty - 1].levelCap;
    const gap = 4;
    const cell = (settings.width - gap * (settings.levelsPerRow - 1)) / settings.levelsPerRow;
    const rows = Math.ceil(cap / settings.levelsPerRow);
    const left = (CONFIG.canvas.width - settings.width) / 2;
    const y = Math.max(settings.top, top);
    const height = settings.header + rows * settings.rowHeight;
    ctx.save();
    ThemePanel.parchment(ctx, left - settings.margin, y, settings.width + settings.margin * 2, height + settings.margin - 8, settings.seed);
    ctx.fillStyle = theme.text;
    ctx.font = `bold 16px ${theme.font}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, left, y + settings.header / 2 + 4);
    ctx.textAlign = 'center';
    ctx.font = `bold ${settings.labelSize}px ${theme.font}`;
    for (let level = 1; level <= cap; level++) {
      const index = level - 1;
      const x = left + (index % settings.levelsPerRow) * (cell + gap);
      const rowY = y + settings.header + Math.floor(index / settings.levelsPerRow) * settings.rowHeight;
      const checkpoint = level === 1 || CheckpointSystem.isCheckpointLevel(level, difficulty);
      ctx.beginPath();
      ctx.roundRect(x, rowY, cell, settings.rowHeight - settings.tick, 5);
      ctx.fillStyle = checkpoint ? settings.color : settings.idle;
      ctx.fill();
      ctx.fillStyle = theme.textInverse;
      ctx.fillText(String(level), x + cell / 2, rowY + (settings.rowHeight - settings.tick) / 2 + 1);
    }
    ctx.restore();
    return y + height + settings.margin - 8;
  }
}
