import { CONFIG } from '../../data/config.js';
import { StatSystem } from '../../systems/StatSystem.js';
import { CharacterTab } from './CharacterTab.js';

export class StatsTab extends CharacterTab {
  render(ctx, rect, { player }) {
    const top = this.heading(ctx, rect, this.label, `Level ${player.level} ${player.className}`);
    const rowHeight = (rect.y + rect.height - top) / CONFIG.stats.length;
    CONFIG.stats.forEach((stat, index) => this.renderRow(ctx, rect, top + index * rowHeight, rowHeight, stat, player));
  }

  renderRow(ctx, rect, y, height, stat, player) {
    const { text, stats } = this.settings;
    const breakdown = StatSystem.breakdown(player, stat.key);
    const baseline = y + stats.nameOffset;
    const value = StatSystem.format(stat.key, breakdown.total);
    ctx.save();
    ctx.globalAlpha *= stats.swatchOpacity;
    ctx.fillStyle = stat.color;
    ctx.beginPath();
    ctx.arc(rect.x + stats.swatch / 2, baseline - stats.swatch / 2 - 1, stats.swatch / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    const nameX = rect.x + stats.swatch + 8;
    this.text(ctx, stat.label, nameX, baseline, { size: text.heading, bold: true });
    this.text(ctx, value, rect.x + rect.width, baseline, { size: stats.valueSize, bold: true, align: 'right' });
    const from = nameX + this.measure(stat.label, text.heading) + stats.leaderGap;
    const to = rect.x + rect.width - this.measure(value, stats.valueSize) - stats.leaderGap;
    this.leader(ctx, from, to, baseline - 3);
    this.describe(stat.key, breakdown).forEach((line, index) => {
      this.text(ctx, line, nameX, baseline + stats.detailGap + index * stats.detailLineHeight, { size: text.small, color: text.muted });
    });
    ctx.save();
    ctx.globalAlpha *= stats.ruleOpacity;
    ctx.strokeStyle = text.color;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(rect.x, y + height - 6);
    ctx.lineTo(rect.x + rect.width, y + height - 6);
    ctx.stroke();
    ctx.restore();
  }

  leader(ctx, from, to, y) {
    const { stats, text } = this.settings;
    ctx.save();
    ctx.fillStyle = text.color;
    ctx.globalAlpha *= stats.leaderOpacity;
    for (let x = from; x <= to; x += stats.leaderSpacing) {
      ctx.beginPath();
      ctx.arc(x, y, stats.leaderDot, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  describe(key, { base, growth, flat, percent }) {
    const first = [`Base ${StatSystem.format(key, base)}`];
    if (growth !== 0) first.push(`level growth +${StatSystem.format(key, growth)}`);
    const lines = [first.join(' · ')];
    const modifiers = [...flat, ...percent];
    if (modifiers.length === 0) return [...lines, 'No modifiers'];
    const bySource = new Map();
    for (const modifier of modifiers) {
      const sign = modifier.value < 0 ? '' : '+';
      const label = modifier.type === 'percent' ? `${sign}${Number((modifier.value * 100).toFixed(1))}%` : `${sign}${StatSystem.format(key, modifier.value)}`;
      bySource.set(modifier.source, [...(bySource.get(modifier.source) ?? []), label]);
    }
    return [...lines, [...bySource].map(([source, labels]) => `${source}: ${labels.join(' ')}`).join(' · ')];
  }
}
