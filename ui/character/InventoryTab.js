import { CONFIG } from '../../data/config.js';
import { RARITIES } from '../../data/items.js';
import { SeededRandom } from '../../render/SeededRandom.js';
import { ItemIcon } from '../ItemIcon.js';
import { ITEM_TEXT } from '../../data/usableItems.js';
import { ItemUseSystem } from '../../systems/ItemUseSystem.js';
import { TutorialText } from '../../tutorial/TutorialText.js';
import { UiSounds } from '../UiSounds.js';
import { Inventory } from '../../systems/Inventory.js';
import { JOURNAL_ASIDE } from '../../data/journalAside.js';
import { AsidePage } from './AsidePage.js';
import { CharacterTab } from './CharacterTab.js';
import { TouchWords } from '../../tutorial/TouchWords.js';
import { TouchTargets } from '../../systems/TouchTargets.js';
import { WholeNumber } from '../../systems/WholeNumber.js';

export class InventoryTab extends CharacterTab {
  constructor(definition) {
    super(definition);
    this.scroll = 0;
    this.hoveredId = null;
    this.shownId = null;
    this.selectedId = null;
    this.asking = false;
    this.pressable = false;
    this.fresh = false;
  }

  get layout() {
    return this.settings.inventory;
  }

  onOpen() {
    this.scroll = 0;
    this.select(null);
  }

  select(id) {
    this.selectedId = id;
    this.asking = false;
    this.fresh = id !== null;
  }

  takeReveal(rect) {
    const { fresh } = this;
    this.fresh = false;
    return fresh ? this.usePanel(rect) : null;
  }

  selected(entries) {
    return entries.find(({ item }) => item.id === this.selectedId) ?? null;
  }

  usePanel(rect) {
    const { footer, use } = this.layout;
    return { x: rect.x, y: rect.y + rect.height - footer - use.height, width: rect.width, height: use.height };
  }

  useButton(rect, item, state) {
    const { use } = this.layout;
    const panel = this.usePanel(rect);
    const { height } = this.settings.button;
    const label = this.pick(this.asking ? ItemUseSystem.question(item, state).label : ITEM_TEXT.use, state);
    return this.button({ x: panel.x + panel.width - use.padding - use.buttonWidth, y: panel.y + (panel.height - height) / 2, width: use.buttonWidth, label, enabled: ItemUseSystem.reason(item, state) === null, sound: null });
  }

  pick(entry, state, values = {}) {
    return TutorialText.pick(entry, state.game.tutorialProgress.simpleMode, { ...TutorialText.values(), ...values });
  }

  limitText({ stackLimit }, state) {
    return TutorialText.pick(ITEM_TEXT.limit, state.game.tutorialProgress.simpleMode, { limit: stackLimit });
  }

  press(item, state) {
    if (ItemUseSystem.asksFirst(item, state) && !this.asking) {
      this.asking = true;
      UiSounds.emit('uiWarn');
      return;
    }
    UiSounds.emit('uiConfirm');
    this.select(null);
    state.queueItem(item);
  }

  entries(player) {
    return player.inventory.entries().sort((a, b) => a.item.difficulty - b.item.difficulty || a.item.exp - b.item.exp);
  }

  grid(rect) {
    const top = rect.y + this.settings.text.title + this.settings.text.heading + 4;
    const { slotSize, slotGap, footer, use } = this.layout;
    const panel = this.selectedId ? use.height + use.gap : 0;
    const columns = Math.max(1, Math.floor((rect.width + slotGap) / (slotSize + slotGap)));
    const width = columns * (slotSize + slotGap) - slotGap;
    return { x: rect.x + (rect.width - width) / 2, y: top, width, height: rect.y + rect.height - footer - panel - top, columns };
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

  update(input, rect, { player, state, readOnly = false }) {
    const entries = this.entries(player);
    const chosen = this.selected(entries);
    if (this.selectedId && !chosen) this.select(null);
    this.pressable = false;
    if (chosen) {
      const button = this.useButton(rect, chosen.item, state);
      this.pressable = button.isHovered(input.mouse);
      if (button.isClicked(input)) {
        this.press(chosen.item, state);
        return;
      }
    }
    const grid = this.grid(rect);
    const wheel = input.takeWheel();
    if (wheel !== 0 && this.inside(input.mouse, grid)) {
      this.scroll = Math.min(Math.max(0, this.scroll + Math.sign(wheel) * this.layout.scrollStep), this.maxScroll(grid, entries.length));
    }
    const under = this.slotAt(input.mouse, grid, entries)?.item ?? null;
    this.hoveredId = under?.id ?? null;
    this.shownId = this.hoveredId ?? this.selectedId ?? this.shownId;
    if (readOnly || under?.type !== 'usable') return;
    this.pressable = true;
    if (input.wasPressed('Mouse0') === null) return;
    this.select(under.id === this.selectedId ? null : under.id);
    UiSounds.emit('uiTick');
  }

  isHovering() {
    return this.pressable;
  }

  renderUse(ctx, rect, { item }, state, mouse) {
    const { use } = this.layout;
    const { text } = this.settings;
    const panel = this.usePanel(rect);
    const reason = ItemUseSystem.reason(item, state);
    const ink = RARITIES[item.rarity].ink;
    const left = panel.x + use.textX;
    this.card(ctx, panel.x, panel.y, panel.width, panel.height);
    ItemIcon.draw(ctx, item, panel.x + use.icon, panel.y + panel.height / 2, CONFIG.itemDrops.size[item.kind] * this.layout.iconScale);
    this.text(ctx, item.name, left, panel.y + use.padding + 11, { bold: true, color: ink });
    this.text(ctx, this.limitText(item, state), left + this.measure(item.name, text.body) + 10, panel.y + use.padding + 11, { size: text.small, color: text.muted });
    item.lines.forEach((line, index) => this.text(ctx, line, left, panel.y + use.padding + 11 + use.line * (index + 1), { size: text.small }));
    const { note, values } = this.asking && !reason ? ItemUseSystem.question(item, state) : { note: reason, values: {} };
    if (note) this.text(ctx, this.pick(note, state, values), left, panel.y + use.padding + 11 + use.line * 3, { size: text.small, bold: true, color: text.accent });
    this.useButton(rect, item, state).render(ctx, mouse);
  }

  render(ctx, rect, { player, state, mouse }) {
    const entries = this.entries(player);
    const total = entries.reduce((sum, { item, count }) => sum + item.exp * count, 0);
    this.heading(ctx, rect, this.label, `${WholeNumber.text(total)} exp in materials`);
    const grid = this.grid(rect);
    this.scroll = Math.min(this.scroll, this.maxScroll(grid, entries.length));
    this.renderGrid(ctx, grid, entries);
    entries.map((_, index) => this.slotRect(grid, index)).filter(({ y, size }) => y >= grid.y - size / 2 && y + size / 2 <= grid.y + grid.height).forEach(({ x, y, size }) => TouchTargets.add({ x, y: Math.max(y, grid.y), width: size, height: Math.min(y + size, grid.y + grid.height) - Math.max(y, grid.y) }));
    const { text } = this.settings;
    const hint = entries.length === 0 ? this.layout.emptyText : this.layout.spendHint;
    this.text(ctx, hint, rect.x + rect.width / 2, rect.y + rect.height - 8, { size: text.small, color: text.muted, align: 'center' });
    const chosen = this.selected(entries);
    if (chosen) this.renderUse(ctx, rect, chosen, state, mouse);
    const hovered = entries.find((entry) => entry.item.id === this.hoveredId && entry !== chosen);
    if (hovered && !this.besides) this.renderTooltip(ctx, hovered, mouse, rect, state);
  }

  get hasAside() {
    return true;
  }

  renderAside(ctx, rect, { player, state }) {
    const entries = this.entries(player);
    const shown = entries.find(({ item }) => item.id === this.shownId) ?? entries[0];
    const center = AsidePage.center(rect);
    AsidePage.glow(ctx, center);
    if (!shown) {
      AsidePage.caption(ctx, rect, { title: '', lines: [this.layout.emptyText] });
      return;
    }
    const { item, count } = shown;
    ItemIcon.draw(ctx, item, center.x, center.y, CONFIG.itemDrops.size[item.kind] * JOURNAL_ASIDE.item.scale);
    const { name, ink } = RARITIES[item.rarity];
    if (item.type === 'material') {
      AsidePage.caption(ctx, rect, { title: item.name, ink, note: `${name} · ${this.difficultyName(item.difficulty)}`, lines: [`${WholeNumber.text(item.exp)} exp each · ${count} held · ${WholeNumber.text(item.exp * count)} total`, this.layout.tooltipHint] });
      return;
    }
    const note = Inventory.isLimited(item) ? `${name} · ${this.limitText(item, state)}` : name;
    AsidePage.caption(ctx, rect, { title: item.name, ink, note, lines: [item.lines.join(' '), TouchWords.say(item.hint)] });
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
    const { sketch, countSize, countOutline, iconScale, washOpacity } = this.layout;
    const { text } = this.settings;
    const random = new SeededRandom(CONFIG.characterScreen.book.bookSeed + index * 31);
    const hovered = entry && [this.hoveredId, this.selectedId].includes(entry.item.id);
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
    const limited = Inventory.isLimited(entry.item);
    const full = limited && entry.count >= entry.item.stackLimit;
    const amount = limited ? `${entry.count}/${entry.item.stackLimit}` : `${entry.count}`;
    ctx.font = `bold ${countSize}px ${this.font}`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'alphabetic';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = countOutline.color;
    ctx.lineWidth = countOutline.width;
    ctx.strokeText(amount, slot.x + slot.size - 6, slot.y + slot.size - 6);
    this.text(ctx, amount, slot.x + slot.size - 6, slot.y + slot.size - 6, { size: countSize, bold: true, align: 'right', color: full ? text.accent : text.color });
    if (entry.item.type === 'material') this.text(ctx, `D${entry.item.difficulty}`, slot.x + 6, slot.y + 15, { size: countSize, color: text.muted });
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

  renderTooltip(ctx, { item, count }, mouse, rect, state) {
    const { text } = this.settings;
    const { tooltipWidth, tooltipPadding, tooltipOffset, tooltipFirstLine, tooltipLineHeight, tooltipHint } = this.layout;
    const ink = RARITIES[item.rarity].ink;
    const height = tooltipPadding * 2 + tooltipLineHeight * (item.type === 'material' ? 4 : 5) + 2;
    const x = Math.min(mouse.x + tooltipOffset, rect.x + rect.width - tooltipWidth);
    const y = Math.min(mouse.y + tooltipOffset, rect.y + rect.height - height);
    this.tooltipBox(ctx, x, y, tooltipWidth, height, ink);
    this.text(ctx, item.name, x + tooltipPadding, y + tooltipPadding + tooltipFirstLine, { bold: true, color: ink });
    if (item.type !== 'material') {
      const rarity = Inventory.isLimited(item) ? `${RARITIES[item.rarity].name} · ${this.limitText(item, state)}` : RARITIES[item.rarity].name;
      [rarity, ...item.lines, TouchWords.say(item.hint)].forEach((line, index, lines) => {
        const color = index === 0 ? text.muted : index === lines.length - 1 ? text.accent : text.color;
        this.text(ctx, line, x + tooltipPadding, y + tooltipPadding + tooltipFirstLine + tooltipLineHeight * (index + 1), { size: text.small, color });
      });
      return;
    }
    this.text(ctx, `${RARITIES[item.rarity].name} · ${this.difficultyName(item.difficulty)}`, x + tooltipPadding, y + tooltipPadding + tooltipFirstLine + tooltipLineHeight, { size: text.small, color: text.muted });
    this.text(ctx, `${WholeNumber.text(item.exp)} exp each · ${count} held · ${WholeNumber.text(item.exp * count)} total`, x + tooltipPadding, y + tooltipPadding + tooltipFirstLine + tooltipLineHeight * 2, { size: text.small });
    this.text(ctx, tooltipHint, x + tooltipPadding, y + tooltipPadding + tooltipFirstLine + tooltipLineHeight * 3, { size: text.small, color: text.accent });
  }
}
