import { CONFIG } from '../data/config.js';
import { StatSystem } from '../systems/StatSystem.js';

export class StatPanel {
  constructor(x, bottomY) {
    this.x = x;
    this.rowWidth = 250;
    this.rowHeight = 22;
    this.rowGap = 6;
    this.plusSize = 22;
    this.headerHeight = 26;
    const rowsHeight = CONFIG.stats.length * (this.rowHeight + this.rowGap) - this.rowGap;
    this.y = bottomY - rowsHeight - this.headerHeight;
    this.width = this.rowWidth + this.rowGap + this.plusSize;
    this.height = rowsHeight + this.headerHeight;
  }

  rowY(index) {
    return this.y + this.headerHeight + index * (this.rowHeight + this.rowGap);
  }

  plusRect(index) {
    return { x: this.x + this.rowWidth + this.rowGap, y: this.rowY(index), size: this.plusSize };
  }

  contains(point) {
    return point.x >= this.x && point.x <= this.x + this.width
      && point.y >= this.y && point.y <= this.y + this.height;
  }

  statAt(point) {
    const index = CONFIG.stats.findIndex((stat, i) => {
      const rect = this.plusRect(i);
      return point.x >= rect.x && point.x <= rect.x + rect.size && point.y >= rect.y && point.y <= rect.y + rect.size;
    });
    return index === -1 ? null : CONFIG.stats[index].key;
  }

  render(ctx, player, mouse) {
    const { theme } = CONFIG;
    ctx.textBaseline = 'middle';
    if (player.unspentPoints > 0) {
      ctx.fillStyle = theme.text;
      ctx.font = `bold 16px ${theme.font}`;
      ctx.textAlign = 'left';
      ctx.fillText(`x${player.unspentPoints} stat point${player.unspentPoints > 1 ? 's' : ''}`, this.x, this.y + 8);
    }
    CONFIG.stats.forEach((stat, index) => this.renderRow(ctx, player, stat, index, mouse));
  }

  renderRow(ctx, player, stat, index, mouse) {
    const { theme } = CONFIG;
    const y = this.rowY(index);
    const points = StatSystem.pointsIn(player, stat.key);
    const inner = 3;
    const segmentWidth = (this.rowWidth - inner * 2) / stat.cap;

    ctx.fillStyle = theme.statRowBack;
    ctx.beginPath();
    ctx.roundRect(this.x, y, this.rowWidth, this.rowHeight, this.rowHeight / 2);
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(this.x + inner, y + inner, this.rowWidth - inner * 2, this.rowHeight - inner * 2, (this.rowHeight - inner * 2) / 2);
    ctx.clip();
    ctx.fillStyle = stat.color;
    ctx.fillRect(this.x + inner, y + inner, segmentWidth * points, this.rowHeight - inner * 2);
    ctx.strokeStyle = theme.statRowBack;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 1; i < stat.cap; i++) {
      const sx = this.x + inner + segmentWidth * i;
      ctx.moveTo(sx, y);
      ctx.lineTo(sx, y + this.rowHeight);
    }
    ctx.stroke();
    ctx.restore();

    ctx.font = `bold 13px ${theme.font}`;
    ctx.fillStyle = theme.textInverse;
    ctx.strokeStyle = theme.outline;
    ctx.lineWidth = 3;
    ctx.textAlign = 'center';
    const label = StatSystem.isCapped(player, stat.key) ? `${stat.label} (MAX)` : stat.label;
    ctx.strokeText(label, this.x + this.rowWidth / 2, y + this.rowHeight / 2 + 1);
    ctx.fillText(label, this.x + this.rowWidth / 2, y + this.rowHeight / 2 + 1);
    ctx.textAlign = 'right';
    ctx.strokeText(`[${index + 1}]`, this.x + this.rowWidth - 8, y + this.rowHeight / 2 + 1);
    ctx.fillText(`[${index + 1}]`, this.x + this.rowWidth - 8, y + this.rowHeight / 2 + 1);

    if (!StatSystem.canAllocate(player, stat.key)) return;
    const rect = this.plusRect(index);
    const hovered = this.statAt(mouse) === stat.key;
    ctx.fillStyle = hovered ? stat.color : theme.statPlus;
    ctx.strokeStyle = theme.outline;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(rect.x, rect.y, rect.size, rect.size, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = theme.outline;
    ctx.font = `bold 18px ${theme.font}`;
    ctx.textAlign = 'center';
    ctx.fillText('+', rect.x + rect.size / 2, rect.y + rect.size / 2 + 1);
  }
}
