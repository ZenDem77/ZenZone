import { CONFIG } from '../../data/config.js';
import { RARITIES, rarityColor } from '../../data/items.js';
import { JOURNAL_VIEW } from '../../data/journalView.js';
import { ITEM_TEXT } from '../../data/usableItems.js';
import { GlowDisc } from '../../effects/GlowDisc.js';
import { Inventory } from '../../systems/Inventory.js';
import { ItemUseSystem } from '../../systems/ItemUseSystem.js';
import { TouchTargets } from '../../systems/TouchTargets.js';
import { MaterialWorth } from '../../systems/MaterialWorth.js';
import { WholeNumber } from '../../systems/WholeNumber.js';
import { TutorialText } from '../../tutorial/TutorialText.js';
import { Run } from '../../world/Run.js';
import { ItemIcon } from '../ItemIcon.js';
import { UiSounds } from '../UiSounds.js';
import { JournalStage } from './JournalStage.js';
import { PanelTab } from './PanelTab.js';

export class InventoryTab extends PanelTab {
  constructor(definition) {
    super(definition);
    this.onOpen();
  }

  static get room() {
    const { columns, rows } = JOURNAL_VIEW.inventory;
    return columns * rows;
  }

  static entries(player) {
    return player.inventory.entries().sort((a, b) => a.item.difficulty - b.item.difficulty || a.item.exp - b.item.exp);
  }

  static worth(entries, difficulty) {
    return `${WholeNumber.text(entries.reduce((sum, { item, count }) => sum + MaterialWorth.of(item, difficulty) * count, 0))} exp in materials`;
  }

  static limit({ stackLimit }, simple) {
    return TutorialText.pick(ITEM_TEXT.limit, simple, { limit: stackLimit });
  }

  static describe({ item, count }, simple, difficulty) {
    const { name, ink } = RARITIES[item.rarity];
    if (item.type === 'material') {
      const exp = MaterialWorth.of(item, difficulty);
      const before = exp === item.exp ? '' : ` (${WholeNumber.text(item.exp)} in ${Run.difficultyName(item.difficulty)})`;
      return { title: item.name, ink, note: `${name} · ${Run.difficultyName(item.difficulty)}`, text: `${WholeNumber.text(exp)} exp each${before} · ${count} held · ${WholeNumber.text(exp * count)} total`, hint: CONFIG.characterScreen.inventory.materialHint };
    }
    return { title: item.name, ink, note: Inventory.isLimited(item) ? `${name} · ${InventoryTab.limit(item, simple)}` : name, text: item.lines.join(' '), hint: item.hint ?? '' };
  }

  get page() {
    return JOURNAL_VIEW.inventory;
  }

  onOpen() {
    this.select(null);
    this.hovered = null;
  }

  select(id) {
    this.chosen = id;
    this.asking = false;
  }

  shown(entries) {
    return entries.find(({ item }) => item.id === this.chosen) ?? entries[0] ?? null;
  }

  stageKey({ player }) {
    return this.shown(InventoryTab.entries(player))?.item.id ?? 'empty';
  }

  slotRect(rect, index) {
    const { columns, slotSize, slotGap } = this.page;
    const step = slotSize + slotGap;
    const left = rect.x + (rect.width - columns * step + slotGap) / 2;
    return { x: left + (index % columns) * step, y: rect.y + this.words.title + this.words.heading + Math.floor(index / columns) * step, width: slotSize, height: slotSize };
  }

  update(input, rect, { player }) {
    const over = InventoryTab.entries(player).find((_, index) => TouchTargets.holding(this.slotRect(rect, index), input.mouse));
    this.hovered = over?.item.id ?? null;
    if (!over) return;
    UiSounds.hover(`item-${this.hovered}`);
    if (!input.wasPressed('Mouse0')) return;
    this.select(this.hovered);
    UiSounds.emit('uiTick');
  }

  isHovering() {
    return this.hovered !== null;
  }

  action({ player, state }) {
    const item = this.shown(InventoryTab.entries(player))?.item;
    if (item?.type !== 'usable') return null;
    const reason = ItemUseSystem.reason(item, state);
    if (reason) return { label: this.pick(reason, state), enabled: false };
    if (!this.asking) return { label: this.pick(ITEM_TEXT.use, state) };
    const { label, note, values } = ItemUseSystem.question(item, state);
    return { label: this.pick(label, state), detail: this.pick(note, state, values) };
  }

  act({ player, state }) {
    const { item } = this.shown(InventoryTab.entries(player));
    if (ItemUseSystem.asksFirst(item, state) && !this.asking) {
      this.asking = true;
      UiSounds.emit('uiWarn');
      return;
    }
    UiSounds.emit('uiConfirm');
    this.select(null);
    state.queueItem(item);
  }

  render(ctx, rect, { player, state }) {
    const entries = InventoryTab.entries(player);
    const chosen = this.shown(entries);
    this.heading(ctx, rect, this.label, InventoryTab.worth(entries, player.difficulty));
    Array.from({ length: InventoryTab.room }).forEach((_, index) => this.renderSlot(ctx, this.slotRect(rect, index), entries[index], chosen));
    const { y } = this.page.detail;
    const plate = { x: rect.x, y: rect.y + y, width: rect.width, height: rect.height - y };
    this.plate(ctx, plate);
    if (chosen) this.renderDetail(ctx, plate, chosen, { player, state });
    else this.renderEmpty(ctx, plate);
  }

  renderSlot(ctx, slot, entry, chosen) {
    const { empty, scale, countSize, count: look } = this.page;
    const { words } = this;
    if (!entry) {
      ctx.save();
      ctx.globalAlpha *= empty;
      this.plate(ctx, slot);
      ctx.restore();
      return;
    }
    const { item, count } = entry;
    const { ink } = RARITIES[item.rarity];
    TouchTargets.add(slot);
    this.plate(ctx, slot, entry === chosen ? { ...JOURNAL_VIEW.chosen, edge: words.accent } : { edge: ink, line: 1.5, faint: this.hovered !== item.id });
    ItemIcon.draw(ctx, item, slot.x + slot.width / 2 - look.shift, slot.y + slot.height / 2 - look.shift, CONFIG.itemDrops.size[item.kind] * scale);
    const [right, bottom] = [slot.x + slot.width - look.inset, slot.y + slot.height - look.inset];
    ctx.save();
    ctx.font = `bold ${countSize}px ${this.font}`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'alphabetic';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = look.outline;
    ctx.lineWidth = look.line;
    ctx.strokeText(WholeNumber.text(count), right, bottom);
    ctx.restore();
    this.text(ctx, WholeNumber.text(count), right, bottom, { size: countSize, bold: true, align: 'right', color: Inventory.isLimited(item) && count >= item.stackLimit ? words.accent : words.color });
  }

  renderEmpty(ctx, { x, y, width, height }) {
    const { padding, line } = this.page.detail;
    const lines = this.wrap(ctx, CONFIG.characterScreen.inventory.emptyText, width - padding * 2);
    lines.forEach((text, index) => this.text(ctx, text, x + width / 2, y + height / 2 + (index - (lines.length - 1) / 2) * line, { color: this.words.muted, align: 'center', baseline: 'middle' }));
  }

  renderDetail(ctx, { x, y, width }, entry, { player, state }) {
    const { padding, textY, line } = this.page.detail;
    const { text, hint } = InventoryTab.describe(entry, state.game.tutorialProgress.simpleMode, player.difficulty);
    const next = this.paragraph(ctx, text, x + padding, y + textY, width - padding * 2, line);
    this.paragraph(ctx, hint, x + padding, next, width - padding * 2, line, { color: this.words.accent });
  }

  renderStage(ctx, place, { player, state }, time) {
    const { scale, sway, rate, glow, opacity } = this.page.stage;
    const { y } = JournalStage.look;
    const entry = this.shown(InventoryTab.entries(player));
    JournalStage.ground(ctx, place.x);
    if (!entry) return;
    const { item } = entry;
    const { title, note } = InventoryTab.describe(entry, state.game.tutorialProgress.simpleMode, player.difficulty);
    GlowDisc.render(ctx, place.x, y, glow, rarityColor(item), opacity);
    ItemIcon.draw(ctx, item, place.x, y + JournalStage.sway(time, sway, rate), CONFIG.itemDrops.size[item.kind] * scale);
    JournalStage.caption(ctx, place, { title, note });
  }
}
