import { CHARACTER_TEXT } from '../../data/characterText.js';
import { CONFIG } from '../../data/config.js';
import { getItem, RARITIES } from '../../data/items.js';
import { CheckpointSystem } from '../../systems/CheckpointSystem.js';
import { LevelPlanner } from '../../systems/LevelPlanner.js';
import { LevelSystem } from '../../systems/LevelSystem.js';
import { MaterialWorth } from '../../systems/MaterialWorth.js';
import { StatSystem } from '../../systems/StatSystem.js';
import { TouchMode } from '../../systems/TouchMode.js';
import { TouchTargets } from '../../systems/TouchTargets.js';
import { WholeNumber } from '../../systems/WholeNumber.js';
import { ItemIcon } from '../ItemIcon.js';
import { TextFit } from '../TextFit.js';
import { UiSounds } from '../UiSounds.js';
import { LevelUpAnimation } from './LevelUpAnimation.js';
import { PanelTab } from './PanelTab.js';

export class LevelTab extends PanelTab {
  constructor(definition) {
    super(definition);
    this.animation = null;
    this.target = 0;
    this.selection = {};
    this.buttons = null;
    this.hoveredChip = null;
  }

  get page() {
    return this.view.level;
  }

  onOpen({ player }) {
    this.animation = null;
    this.lastChip = null;
    this.resetSelection(player);
  }

  resetSelection(player) {
    this.setTarget(player, player.level + 1);
  }

  setTarget(player, target) {
    const plan = LevelPlanner.plan(player, target);
    this.target = plan.target;
    this.selection = { ...plan.materials };
  }

  preview(player) {
    return LevelPlanner.outcome(player, this.selection);
  }

  addMaterial(player, id) {
    const used = this.selection[id] ?? 0;
    if (used >= player.inventory.count(id) || this.preview(player).level >= player.levelCap) return false;
    this.selection = { ...this.selection, [id]: used + 1 };
    this.target = Math.max(player.level + 1, this.preview(player).level);
    return true;
  }

  removeMaterial(player, id) {
    const used = this.selection[id] ?? 0;
    if (used <= 0) return false;
    const selection = { ...this.selection, [id]: used - 1 };
    if (selection[id] === 0) delete selection[id];
    this.selection = selection;
    this.target = Math.max(player.level + 1, this.preview(player).level);
    const need = LevelPlanner.expToReach(player.level, player.levelProgress, this.target);
    if (LevelPlanner.expOf(this.selection, player.difficulty) < need) this.setTarget(player, this.target);
    return true;
  }

  chipEntries(player) {
    const worth = ({ item }) => MaterialWorth.of(item, player.difficulty);
    return player.inventory.entries()
      .filter(({ item }) => item.type === 'material')
      .sort((a, b) => worth(b) - worth(a) || b.item.difficulty - a.item.difficulty);
  }

  layout(rect, player) {
    const { levelY, size, bar, selector, info, chips, stats, risk, button } = this.page;
    const rows = Math.max(1, Math.ceil(this.chipEntries(player).length / chips.columns));
    const chipsY = rect.y + chips.y;
    const statsY = chipsY + rows * (chips.height + chips.gap) - chips.gap + stats.gap;
    const statRows = Math.ceil(CONFIG.stats.length / 2);
    return {
      levelBaseline: rect.y + levelY,
      levelCenterY: rect.y + levelY - size * 0.33,
      bar: { x: rect.x, y: rect.y + bar.y, width: rect.width, height: bar.height },
      selectorY: rect.y + selector.y,
      infoY: rect.y + info.y,
      chips: { x: rect.x, y: chipsY, width: rect.width, columns: chips.columns },
      stats: { x: rect.x, y: statsY, width: rect.width, columnWidth: (rect.width - stats.column) / 2 },
      riskY: statsY + (statRows - 1) * stats.row + risk.gap,
      button: { x: rect.x, y: rect.y + rect.height - button.height, width: rect.width, height: button.height },
    };
  }

  chipRect(area, index) {
    const { gap, height } = this.page.chips;
    const width = (area.width - gap * (area.columns - 1)) / area.columns;
    return { x: area.x + (index % area.columns) * (width + gap), y: area.y + Math.floor(index / area.columns) * (height + gap), width, height };
  }

  chipAt(point, area, entries) {
    const index = entries.findIndex((_, i) => TouchTargets.holding(this.chipRect(area, i), point));
    return index === -1 ? null : entries[index].item.id;
  }

  buildButtons(rect, layout, player, lock, state) {
    const { size, value, most, back, gap, fontSize, backSize } = this.page.selector;
    const open = !lock && LevelSystem.canAffordLevel(player);
    const small = (x, width, label, enabled, options = {}) => this.button({ x: rect.x + x, y: layout.selectorY, width, height: size, label, enabled, fontSize, sound: 'uiTick', quiet: true, ...options });
    const reachable = LevelPlanner.highestReachable(player);
    const label = lock && lock.reason !== 'max' ? lock.label : lock ? 'Max level' : `Level Up to Lv ${this.target}`;
    const plusX = size + value + gap * 2;
    this.buttons = {
      minus: small(0, size, '-', open && this.target > player.level + 1),
      plus: small(plusX, size, '+', open && this.target < reachable),
      max: small(plusX + size + gap, most, 'Max', open && this.target < reachable),
      putBack: small(rect.width - back, back, this.pick(CHARACTER_TEXT.levels.back, state), open && (this.selection[this.lastChip] ?? 0) > 0, { fontSize: backSize, sound: null }),
      levelUp: this.button({ ...layout.button, label, enabled: open, sound: null }),
    };
    return open;
  }

  update(input, rect, { player, state }, realDt) {
    const layout = this.layout(rect, player);
    const lock = LevelSystem.levelLock(player, state, state.game.clock);
    if (this.animation) {
      this.animation.update(realDt, () => state.sound('statTick'));
      if (this.animation.done) this.animation = null;
    }
    const open = this.buildButtons(rect, layout, player, lock, state);
    const entries = this.chipEntries(player);
    this.hoveredChip = entries.length > 0 ? this.chipAt(input.mouse, layout.chips, entries) : null;
    const turned = input.takeWheel();
    const wheel = TouchMode.on ? 0 : turned;
    if (this.hoveredChip) UiSounds.hover(`chip-${this.hoveredChip}`);
    const enter = input.wasPressed(this.page.button.enterKey) !== null;
    if (!open) {
      if (enter || Object.values(this.buttons).some((button) => button.contains(input.mouse) && input.wasPressed('Mouse0'))) UiSounds.emit('uiFail');
      return;
    }
    const reachable = LevelPlanner.highestReachable(player);
    if (wheel !== 0) this.scrollTarget(player, reachable, wheel);
    if (this.buttons.putBack.isClicked(input)) UiSounds.result(this.removeMaterial(player, this.lastChip), 'removeMaterial');
    else if (this.buttons.minus.isClicked(input)) this.setTarget(player, this.target - 1);
    else if (this.buttons.plus.isClicked(input)) this.setTarget(player, this.target + 1);
    else if (this.buttons.max.isClicked(input)) this.setTarget(player, reachable);
    else if (this.hoveredChip && input.wasPressed('Mouse0')) {
      this.lastChip = this.hoveredChip;
      UiSounds.result(this.addMaterial(player, this.hoveredChip), 'useMaterial');
    } else if (this.hoveredChip && input.wasPressed('Mouse2')) {
      UiSounds.result(this.removeMaterial(player, this.hoveredChip), 'removeMaterial');
    }
    if (this.buttons.levelUp.isClicked(input) || enter) this.levelUp(player, state, rect, layout);
  }

  scrollTarget(player, reachable, wheel) {
    const before = this.target;
    this.setTarget(player, Math.min(reachable, Math.max(player.level + 1, before - Math.sign(wheel))));
    if (this.target !== before) UiSounds.emit('uiTick');
  }

  levelUp(player, state, rect, layout) {
    const before = CONFIG.stats.map((stat) => player.stat(stat.key));
    const gained = LevelSystem.levelUpWith(player, this.selection);
    if (gained === 0) {
      UiSounds.emit('uiFail');
      return;
    }
    const rows = CONFIG.stats.map((stat, index) => ({ key: stat.key, from: before[index], to: player.stat(stat.key) }));
    const center = { x: rect.x + this.levelWidth(player) / 2, y: layout.levelCenterY };
    this.animation = new LevelUpAnimation(rows, center);
    this.resetSelection(player);
    state.sound('levelUp');
    state.saveProgress();
  }

  guideRects() {
    if (!this.buttons) return null;
    const { minus, max, levelUp } = this.buttons;
    return {
      levelSelector: { x: minus.x, y: minus.y, width: max.x + max.width - minus.x, height: minus.height },
      levelUpButton: { x: levelUp.x, y: levelUp.y, width: levelUp.width, height: levelUp.height },
    };
  }

  isHovering(mouse) {
    return this.hoveredChip !== null || Object.values(this.buttons ?? {}).some((button) => button.enabled && button.isHovered(mouse));
  }

  levelWidth(player) {
    return this.measure(`Level ${player.level}`, this.page.size);
  }

  render(ctx, rect, { player, mouse, state }) {
    const layout = this.layout(rect, player);
    this.renderLevelNumber(ctx, rect, layout, player);
    this.renderProgress(ctx, layout.bar, player);
    if (!this.buttons) this.buildButtons(rect, layout, player, LevelSystem.levelLock(player, state, state.game.clock), state);
    this.renderSelector(ctx, rect, layout, player, mouse, state);
    this.renderChips(ctx, layout, player, state);
    this.renderStats(ctx, layout, player);
    this.renderRisk(ctx, rect, layout, player, state);
    this.buttons.levelUp.render(ctx, mouse);
    if (this.animation) {
      this.clipToPanel(ctx, rect, () => this.animation.renderSparks(ctx));
      this.animation.renderBanner(ctx, rect.x + rect.width * 0.7, layout.levelCenterY);
    }
    const hovered = this.hoveredChip && getItem(this.hoveredChip);
    if (hovered) this.renderChipTooltip(ctx, hovered, player, mouse, rect, state);
  }

  clipToPanel(ctx, rect, draw) {
    const { x, y } = this.view.panel.padding;
    ctx.save();
    ctx.beginPath();
    ctx.rect(rect.x - x, rect.y - y, rect.width + x * 2, rect.height + y * 2);
    ctx.clip();
    draw();
    ctx.restore();
  }

  renderLevelNumber(ctx, rect, layout, player) {
    const text = this.words;
    const { size } = this.page;
    const width = this.levelWidth(player);
    if (this.animation) this.clipToPanel(ctx, rect, () => this.animation.renderRing(ctx));
    const scale = this.animation ? this.animation.levelScale() : 1;
    ctx.save();
    ctx.translate(rect.x + width / 2, layout.levelCenterY);
    ctx.scale(scale, scale);
    this.text(ctx, `Level ${player.level}`, 0, 0, { size, bold: true, color: text.accent, align: 'center', baseline: 'middle' });
    ctx.restore();
    this.text(ctx, `/ ${player.levelCap}`, rect.x + width + 12, layout.levelBaseline, { size: text.heading, color: text.muted });
  }

  renderProgress(ctx, bar, player) {
    const maxed = LevelSystem.isMaxLevel(player);
    const cost = LevelSystem.levelCost(player.level);
    this.renderBar(ctx, bar, maxed ? 1 : player.levelProgress / cost, maxed ? 'Max level' : `${WholeNumber.text(player.levelProgress)} / ${WholeNumber.text(cost)} exp`);
  }

  renderSelector(ctx, rect, layout, player, mouse, state) {
    const text = this.words;
    const { size, value, gap, fontSize } = this.page.selector;
    const { minus, plus, max, putBack } = this.buttons;
    [minus, plus, max, putBack].forEach((button) => button.render(ctx, mouse));
    const affordable = LevelSystem.canAffordLevel(player);
    this.text(ctx, affordable ? `Lv ${this.target}` : '-', minus.x + size + gap + value / 2, layout.selectorY + size / 2, { size: fontSize, bold: true, align: 'center', baseline: 'middle', color: affordable ? text.color : text.muted });
    const info = this.selectionInfo(player, state);
    ctx.fillStyle = info.color;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    TextFit.fillLine(ctx, info.text, rect.x, layout.infoY, rect.width, text.small, { family: this.font });
  }

  selectionInfo(player, state) {
    const text = this.words;
    const { levels } = CHARACTER_TEXT;
    const say = (entry, values, color = text.muted) => ({ text: this.pick(entry, state, values), color });
    if (LevelSystem.isMaxLevel(player)) return say(MaterialWorth.fades(player.difficulty) ? levels.maxFading : levels.max);
    if (!LevelSystem.canAffordLevel(player)) {
      const need = LevelPlanner.expToReach(player.level, player.levelProgress, player.level + 1) - LevelPlanner.totalExp(player.inventory, player.difficulty);
      return say(levels.need, { need: WholeNumber.text(need) }, text.warning);
    }
    const { refund, level, progress, ...plan } = this.preview(player);
    const spent = WholeNumber.text(plan.spent);
    const returned = Object.entries(refund).map(([id, count]) => `${getItem(id).name} x${count}`).join(', ');
    if (returned) return say(levels.refund, { spent, refund: returned });
    if (level >= player.levelCap) return say(levels.spends, { spent });
    return say(levels.progress, { spent, progress: WholeNumber.text(progress), cost: WholeNumber.text(LevelSystem.levelCost(level)) });
  }

  renderChips(ctx, layout, player, state) {
    const text = this.words;
    const { icon, iconX, size, chosen, wash, line } = this.page.chips;
    const entries = this.chipEntries(player);
    if (entries.length === 0) {
      this.wrap(ctx, this.pick(CHARACTER_TEXT.levels.empty, state), layout.chips.width, text.small).forEach((value, index) => this.text(ctx, value, layout.chips.x, layout.chips.y + 26 + index * 26, { size: text.small, color: text.muted }));
      return;
    }
    entries.forEach(({ item, count }, index) => {
      const chip = this.chipRect(layout.chips, index);
      const used = this.selection[item.id] ?? 0;
      TouchTargets.add(chip);
      this.plate(ctx, chip, used > 0 ? { fill: wash, edge: chosen, line, faint: false } : { faint: this.hoveredChip !== item.id, edge: RARITIES[item.rarity].ink, line: 1.5 });
      ItemIcon.draw(ctx, item, chip.x + iconX, chip.y + chip.height / 2, CONFIG.itemDrops.size[item.kind] * icon);
      const left = chip.x + iconX * 1.75;
      ctx.fillStyle = used > 0 ? text.accent : text.muted;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      TextFit.fillLine(ctx, `${used}`, left, chip.y + chip.height * 0.43, chip.x + chip.width - left - 6, size, { bold: used > 0, family: this.font });
      ctx.fillStyle = text.muted;
      TextFit.fillLine(ctx, `/ ${count}`, left, chip.y + chip.height * 0.8, chip.x + chip.width - left - 6, size, { family: this.font });
    });
  }

  statGain(stat, index, player, future) {
    const animated = this.animation?.rows[index];
    if (animated) {
      const gained = animated.to !== animated.from && this.animation.rowStarted(index);
      return { value: StatSystem.format(stat.key, this.animation.rowValue(index)), gain: gained ? StatSystem.gain(stat.key, animated.from, animated.to) : null, opacity: this.animation.labelOpacity() };
    }
    const now = player.stat(stat.key);
    const next = StatSystem.value(future, stat.key);
    return { value: StatSystem.format(stat.key, next), gain: StatSystem.gain(stat.key, now, next), opacity: 1 };
  }

  renderStats(ctx, layout, player) {
    const text = this.words;
    const { row, column: space } = this.page.stats;
    const { gainColor } = this.settings.levelUp.rows;
    const area = layout.stats;
    const level = this.animation || !LevelSystem.canAffordLevel(player) ? player.level : this.preview(player).level;
    const future = { classDef: player.classDef, level, modifiers: player.modifiers };
    const perColumn = Math.ceil(CONFIG.stats.length / 2);
    CONFIG.stats.forEach((stat, index) => {
      const x = area.x + Math.floor(index / perColumn) * (area.columnWidth + space);
      const right = x + area.columnWidth;
      const y = area.y + (index % perColumn) * row;
      const { value, gain, opacity } = this.statGain(stat, index, player, future);
      this.text(ctx, value, right, y, { size: text.small, bold: true, align: 'right' });
      let room = area.columnWidth - this.measure(value, text.small) - 8;
      if (gain !== null) {
        ctx.save();
        ctx.globalAlpha *= opacity;
        this.text(ctx, gain, x + room, y, { size: text.small, bold: true, align: 'right', color: gainColor });
        ctx.restore();
        room -= this.measure(gain, text.small) + 8;
      }
      ctx.fillStyle = text.muted;
      ctx.textAlign = 'left';
      TextFit.fillLine(ctx, stat.label, x, y, room, text.small, { family: this.font });
    });
  }

  riskLines(player, state) {
    const { levels } = CHARACTER_TEXT;
    const say = (entry, values) => this.pick(entry, state, values);
    if (CheckpointSystem.keepsEverything(player.difficulty)) return [say(levels.safe)];
    const risk = CheckpointSystem.atRisk(player);
    const next = CheckpointSystem.nextCheckpointLevel(player);
    return [
      risk.levels > 0 ? say(levels.risk, { level: risk.toLevel }) : say(levels.floor, { level: risk.floor }),
      next ? say(levels.next, { level: next }) : say(levels.last),
    ];
  }

  renderRisk(ctx, rect, layout, player, state) {
    const text = this.words;
    const { line } = this.page.risk;
    const safe = CheckpointSystem.keepsEverything(player.difficulty);
    this.riskLines(player, state).forEach((value, index) => {
      ctx.fillStyle = safe ? text.good : index === 0 ? text.warning : text.muted;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      TextFit.fillLine(ctx, value, rect.x, layout.riskY + index * line, rect.width, text.small, { family: this.font });
    });
  }

  renderChipTooltip(ctx, item, player, mouse, rect, state) {
    const text = this.words;
    const { padding, line, offset, width } = this.page.tooltip;
    const { ink } = RARITIES[item.rarity];
    const height = padding * 1.5 + line * 3;
    const x = Math.min(mouse.x + offset, rect.x + rect.width - width);
    const y = Math.min(mouse.y + offset, rect.y + rect.height - height);
    const rows = [
      [`${item.name} · ${this.difficultyName(item.difficulty)}`, { size: text.body, bold: true, color: ink }],
      [`${WholeNumber.text(MaterialWorth.of(item, player.difficulty))} exp each · ${player.inventory.count(item.id)} held`, { size: text.small }],
      [this.pick(CHARACTER_TEXT.levels.material, state), { size: text.small, color: text.muted }],
    ];
    this.tooltipBox(ctx, x, y, width, height, ink);
    rows.forEach(([value, { size, color = text.color, bold = false }], index) => {
      ctx.fillStyle = color;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      TextFit.fillLine(ctx, value, x + padding, y + padding + line * (index + 0.6), width - padding * 2, size, { bold, family: this.font });
    });
  }

  renderBar(ctx, { x, y, width, height }, fraction, label) {
    const text = this.words;
    const { back, color } = this.page.bar;
    const pill = (wide) => {
      ctx.beginPath();
      ctx.roundRect(x, y, wide, height, height / 2);
    };
    ctx.save();
    ctx.fillStyle = back;
    pill(width);
    ctx.fill();
    const filled = width * Math.min(1, Math.max(0, fraction));
    if (filled > 0) {
      ctx.fillStyle = color;
      pill(Math.max(height, filled));
      ctx.fill();
    }
    ctx.strokeStyle = text.color;
    ctx.lineWidth = 1.2;
    pill(width);
    ctx.stroke();
    ctx.restore();
    this.text(ctx, label, x + width / 2, y + height / 2 + 1, { size: text.small, bold: true, align: 'center', baseline: 'middle' });
  }
}
