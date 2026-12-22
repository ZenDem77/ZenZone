import { CONFIG } from '../../data/config.js';
import { RARITIES } from '../../data/items.js';
import { SeededRandom } from '../../render/SeededRandom.js';
import { ItemIcon } from '../ItemIcon.js';
import { CharacterTab } from './CharacterTab.js';

export class InventoryTab extends CharacterTab {
  constructor(definition) {
    super(definition);
    this.scroll = 0;
    this.hoveredId = null;
  }

  get layout() {
    return this.settings.inventory;
  }

  onOpen() {
    this.scroll = 0;
  }

  entries(player) {
    return player.inventory.entries().sort((a, b) => a.item.difficulty - b.item.difficulty || a.item.exp - b.item.exp);
  }

  grid(rect) {
    const top = rect.y + this.settings.text.title + this.settings.text.heading + 4;
    const { slotSize, slotGap, footer } = this.layout;
    const columns = Math.max(1, Math.floor((rect.width + slotGap) / (slotSize + slotGap)));
    const width = columns * (slotSize + slotGap) - slotGap;
    return { x: rect.x + (rect.width - width) / 2, y: top, width, height: rect.y + rect.height - footer - top, columns };
  }

  slotRect(grid, index) {
    const { slotSize, slotGap } = this.layout;
    return {
      x: grid.x + (index % grid.columns) * (slotSize + slotGap),
      y: grid.y + Math.floor(index / grid.columns) * (slotSize + slotGap) - this.scroll,
      size: slotSize,
    };
  }

  contentHeight(count, columns) {
    const { slotSize, slotGap } = this.layout;
    return Math.ceil(count / columns) * (slotSize + slotGap) - slotGap;
  }

  maxScroll(grid, count) {
    return Math.max(0, this.contentHeight(count, grid.columns) - grid.height);
  }

  inside(point, area) {
    return point.x >= area.x && point.x <= area.x + area.width && point.y >= area.y && point.y <= area.y + area.height;
  }

  slotAt(point, grid, entries) {
    if (!this.inside(point, grid)) return null;
    const index = entries.findIndex((_, i) => {
      const slot = this.slotRect(grid, i);
      return point.x >= slot.x && point.x <= slot.x + slot.size && point.y >= slot.y && point.y <= slot.y + slot.size;
    });
    return index === -1 ? null : entries[index];
  }

  update(input, rect, { player }) {
    const entries = this.entries(player);
    const grid = this.grid(rect);
    const wheel = input.takeWheel();
    if (wheel !== 0 && this.inside(input.mouse, grid)) {
      this.scroll = Math.min(Math.max(0, this.scroll + Math.sign(wheel) * this.layout.scrollStep), this.maxScroll(grid, entries.length));
    }
    this.hoveredId = this.slotAt(input.mouse, grid, entries)?.item.id ?? null;
  }

  isHovering() {
    return false;
  }

  render(ctx, rect, { player, mouse }) {
    const entries = this.entries(player);
    const total = entries.reduce((sum, { item, count }) => sum + item.exp * count, 0);
    this.heading(ctx, rect, this.label, `${total} exp in materials`);
    const grid = this.grid(rect);
    this.scroll = Math.min(this.scroll, this.maxScroll(grid, entries.length));
    this.renderGrid(ctx, grid, entries);
    const { text } = this.settings;
    const hint = entries.length === 0 ? this.layout.emptyText : this.layout.spendHint;
    this.text(ctx, hint, rect.x + rect.width / 2, rect.y + rect.height - 8, { size: text.small, color: text.muted, align: 'center' });
    const hovered = entries.find((entry) => entry.item.id === this.hoveredId);
    if (hovered) this.renderTooltip(ctx, hovered, mouse, rect);
  }

  renderGrid(ctx, grid, entries) {
    const { slotSize, slotGap, scrollbarWidth } = this.layout;
    const { text } = this.settings;
    const visibleRows = Math.max(1, Math.floor((grid.height + slotGap) / (slotSize + slotGap)));
    const slots = Math.max(entries.length, visibleRows * grid.columns);
    ctx.save();
    ctx.beginPath();
    ctx.rect(grid.x - 6, grid.y - 6, grid.width + 12, grid.height + 12);
    ctx.clip();
    for (let index = 0; index < slots; index++) {
      const slot = this.slotRect(grid, index);
      if (slot.y + slot.size < grid.y || slot.y > grid.y + grid.height) continue;
      this.renderSlot(ctx, slot, index, entries[index]);
    }
    ctx.restore();
    const content = this.contentHeight(entries.length, grid.columns);
    if (content > grid.height) {
      const barHeight = grid.height * (grid.height / content);
      const barY = grid.y + (grid.height - barHeight) * (this.scroll / (content - grid.height));
      ctx.fillStyle = text.muted;
      ctx.beginPath();
      ctx.roundRect(grid.x + grid.width + 4, barY, scrollbarWidth, barHeight, scrollbarWidth / 2);
      ctx.fill();
    }
  }

  renderSlot(ctx, slot, index, entry) {
    const { sketch, countSize, iconScale, washOpacity } = this.layout;
    const { text } = this.settings;
    const random = new SeededRandom(CONFIG.characterScreen.book.bookSeed + index * 31);
    const hovered = entry && entry.item.id === this.hoveredId;
    if (entry) {
      ctx.save();
      ctx.globalAlpha *= washOpacity;
      ctx.fillStyle = RARITIES[entry.item.rarity].ink;
      ctx.beginPath();
      ctx.ellipse(slot.x + slot.size / 2 + random.range(-4, 4), slot.y + slot.size / 2 + random.range(-4, 4), slot.size * random.range(0.36, 0.44), slot.size * random.range(0.32, 0.42), random.range(0, Math.PI), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.save();
    ctx.strokeStyle = text.color;
    ctx.globalAlpha *= entry ? (hovered ? 1 : sketch.opacity) : sketch.emptyOpacity;
    ctx.lineWidth = hovered ? sketch.hoverWidth : sketch.width;
    ctx.lineJoin = 'round';
    for (let pass = 0; pass < sketch.passes; pass++) this.sketchSquare(ctx, slot, random);
    ctx.restore();
    if (!entry) return;
    ItemIcon.draw(ctx, entry.item, slot.x + slot.size / 2, slot.y + slot.size / 2 - 2, CONFIG.itemDrops.size[entry.item.kind] * iconScale);
    this.text(ctx, `${entry.count}`, slot.x + slot.size - 6, slot.y + slot.size - 6, { size: countSize, bold: true, align: 'right' });
    if (entry.item.type === 'material') this.text(ctx, `D${entry.item.difficulty}`, slot.x + 6, slot.y + 15, { size: countSize - 2, color: text.muted });
  }

  sketchSquare(ctx, slot, random) {
    const { jitter } = this.layout.sketch;
    const corners = [[slot.x, slot.y], [slot.x + slot.size, slot.y], [slot.x + slot.size, slot.y + slot.size], [slot.x, slot.y + slot.size]]
      .map(([x, y]) => [x + random.range(-jitter, jitter), y + random.range(-jitter, jitter)]);
    ctx.beginPath();
    corners.forEach(([x, y], index) => {
      const [nextX, nextY] = corners[(index + 1) % corners.length];
      if (index === 0) ctx.moveTo(x, y);
      ctx.quadraticCurveTo((x + nextX) / 2 + random.range(-jitter, jitter), (y + nextY) / 2 + random.range(-jitter, jitter), nextX, nextY);
    });
    ctx.closePath();
    ctx.stroke();
  }

  renderTooltip(ctx, { item, count }, mouse, rect) {
    const { text } = this.settings;
    const { tooltipWidth, tooltipPadding, tooltipOffset, tooltipFirstLine, tooltipLineHeight, tooltipHint } = this.layout;
    const ink = RARITIES[item.rarity].ink;
    const height = tooltipPadding * 2 + tooltipLineHeight * (item.type === 'material' ? 4 : 5) + 2;
    const x = Math.min(mouse.x + tooltipOffset, rect.x + rect.width - tooltipWidth);
    const y = Math.min(mouse.y + tooltipOffset, rect.y + rect.height - height);
    this.tooltipBox(ctx, x, y, tooltipWidth, height, ink);
    this.text(ctx, item.name, x + tooltipPadding, y + tooltipPadding + tooltipFirstLine, { bold: true, color: ink });
    if (item.type !== 'material') {
      [RARITIES[item.rarity].name, ...item.lines, item.hint].forEach((line, index, lines) => {
        const color = index === 0 ? text.muted : index === lines.length - 1 ? text.accent : text.color;
        this.text(ctx, line, x + tooltipPadding, y + tooltipPadding + tooltipFirstLine + tooltipLineHeight * (index + 1), { size: text.small, color });
      });
      return;
    }
    this.text(ctx, `${RARITIES[item.rarity].name} · ${this.difficultyName(item.difficulty)}`, x + tooltipPadding, y + tooltipPadding + tooltipFirstLine + tooltipLineHeight, { size: text.small, color: text.muted });
    this.text(ctx, `${item.exp} exp each · ${count} held · ${item.exp * count} total`, x + tooltipPadding, y + tooltipPadding + tooltipFirstLine + tooltipLineHeight * 2, { size: text.small });
    this.text(ctx, tooltipHint, x + tooltipPadding, y + tooltipPadding + tooltipFirstLine + tooltipLineHeight * 3, { size: text.small, color: text.accent });
  }
}
