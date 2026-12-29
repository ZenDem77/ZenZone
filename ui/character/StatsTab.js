import { CHARACTER_TEXT } from '../../data/characterText.js';
import { CONFIG } from '../../data/config.js';
import { StatSystem } from '../../systems/StatSystem.js';
import { TouchTargets } from '../../systems/TouchTargets.js';
import { TextFit } from '../TextFit.js';
import { UiSounds } from '../UiSounds.js';
import { PanelTab } from './PanelTab.js';

export class StatsTab extends PanelTab {
  constructor(definition) {
    super(definition);
    this.chosen = CONFIG.stats[0].key;
    this.hovered = null;
  }

  get tile() {
    return this.view.stats.tile;
  }

  get top() {
    return this.words.title + this.words.heading;
  }

  tileRect(rect, index) {
    const { height, gap, columns } = this.tile;
    const width = (rect.width - gap * (columns - 1)) / columns;
    return { x: rect.x + (index % columns) * (width + gap), y: rect.y + this.top + Math.floor(index / columns) * (height + gap), width, height };
  }

  detailRect(rect) {
    const { gap } = this.view.stats.detail;
    const last = this.tileRect(rect, CONFIG.stats.length - 1);
    const y = last.y + last.height + gap;
    return { x: rect.x, y, width: rect.width, height: rect.y + rect.height - y };
  }

  update(input, rect) {
    const over = CONFIG.stats.find((_, index) => TouchTargets.holding(this.tileRect(rect, index), input.mouse));
    this.hovered = over && over.key !== this.chosen ? over.key : null;
    if (!this.hovered) return;
    UiSounds.hover(`stat-${over.key}`);
    if (!input.wasPressed('Mouse0')) return;
    this.chosen = over.key;
    UiSounds.emit('uiTick');
  }

  isHovering() {
    return this.hovered !== null;
  }

  parts(player, key, state) {
    const { stats: words } = CHARACTER_TEXT;
    const { base, growth, flat, percent } = StatSystem.breakdown(player, key);
    const grown = StatSystem.gain(key, base, base + growth);
    const bySource = new Map();
    for (const { source, type, value } of [...flat, ...percent]) {
      const sign = value < 0 ? '' : '+';
      const shown = type === 'percent' ? `${sign}${Number((value * 100).toFixed(1))}%` : `${sign}${StatSystem.format(key, value)}`;
      bySource.set(source, [...(bySource.get(source) ?? []), shown]);
    }
    return [
      [this.pick(words.base, state), StatSystem.format(key, base)],
      ...(grown === null ? [] : [[this.pick(words.growth, state), grown]]),
      ...[...bySource].map(([source, values]) => [source, values.join(' ')]),
    ];
  }

  render(ctx, rect, { player, state }) {
    this.heading(ctx, rect, this.label, player.className);
    CONFIG.stats.forEach((stat, index) => this.renderTile(ctx, this.tileRect(rect, index), stat, player));
    this.renderDetail(ctx, this.detailRect(rect), CONFIG.stats.find(({ key }) => key === this.chosen), player, state);
  }

  renderTile(ctx, rect, stat, player) {
    const { bar, padding, labelY, valueY, value, chosen, chosenLine, wash, beside } = this.tile;
    const text = this.words;
    const active = stat.key === this.chosen;
    TouchTargets.add(rect);
    this.plate(ctx, rect, active ? { fill: wash, edge: chosen, line: chosenLine, faint: false } : { faint: this.hovered !== stat.key });
    ctx.save();
    ctx.globalAlpha *= this.settings.stats.swatchOpacity;
    ctx.fillStyle = stat.color;
    ctx.beginPath();
    ctx.roundRect(rect.x + bar, rect.y + bar * 2, bar, rect.height - bar * 4, bar / 2);
    ctx.fill();
    ctx.restore();
    const left = rect.x + padding + bar;
    const right = rect.x + rect.width - padding;
    ctx.fillStyle = text.muted;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    TextFit.fillLine(ctx, stat.label, left, rect.y + labelY, rect.x + rect.width - left, text.small, { family: this.font });
    this.text(ctx, StatSystem.format(stat.key, StatSystem.breakdown(player, stat.key).total), beside ? right : left, rect.y + valueY, { size: value, bold: true, align: beside ? 'right' : 'left' });
  }

  renderDetail(ctx, rect, stat, player, state) {
    const { padding, title, line } = this.view.stats.detail;
    const text = this.words;
    const parts = this.parts(player, stat.key, state);
    const left = rect.x + padding;
    const right = rect.x + rect.width - padding;
    this.plate(ctx, rect);
    this.text(ctx, stat.label, left, rect.y + padding + title * 0.7, { size: text.heading, bold: true });
    this.text(ctx, StatSystem.format(stat.key, StatSystem.breakdown(player, stat.key).total), right, rect.y + padding + title * 0.7, { size: text.heading, bold: true, align: 'right', color: text.accent });
    const top = rect.y + padding + title + line * 0.8;
    const bare = parts.length === 1 || (parts.length === 2 && StatSystem.breakdown(player, stat.key).growth !== 0);
    const step = Math.min(line, (rect.y + rect.height - padding * 0.5 - top) / Math.max(1, parts.length - 1 + (bare ? 1 : 0)));
    parts.forEach(([name, value], index) => {
      const y = top + index * step;
      this.text(ctx, value, right, y, { size: text.small, bold: true, align: 'right' });
      ctx.fillStyle = text.muted;
      ctx.textAlign = 'left';
      TextFit.fillLine(ctx, name, left, y, right - left - this.measure(value, text.small) - padding, text.small, { family: this.font });
    });
    if (bare) this.text(ctx, this.pick(CHARACTER_TEXT.stats.none, state), left, top + parts.length * step, { size: text.small, color: text.muted });
  }
}
