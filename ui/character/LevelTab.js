import { CONFIG } from '../../data/config.js';
import { getItem, RARITIES } from '../../data/items.js';
import { LevelSystem } from '../../systems/LevelSystem.js';
import { LevelPlanner } from '../../systems/LevelPlanner.js';
import { CheckpointSystem } from '../../systems/CheckpointSystem.js';
import { StatSystem } from '../../systems/StatSystem.js';
import { ItemIcon } from '../ItemIcon.js';
import { UiSounds } from '../UiSounds.js';
import { CharacterTab } from './CharacterTab.js';
import { LevelUpAnimation } from './LevelUpAnimation.js';
import { TOUCH, TOUCH_TEXT } from '../../data/touch.js';
import { TouchMode } from '../../systems/TouchMode.js';
import { TouchTargets } from '../../systems/TouchTargets.js';

export class LevelTab extends CharacterTab {
  constructor(definition) {
    super(definition);
    this.animation = null;
    this.target = 0;
    this.selection = {};
    this.buttons = null;
    this.hoveredChip = null;
  }

  get levelSettings() {
    return TouchMode.fit(this.settings.level);
  }

  onOpen({ player }) {
    this.animation = null;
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
    if (LevelPlanner.expOf(this.selection) < need) this.setTarget(player, this.target);
    return true;
  }

  chipEntries(player) {
    return player.inventory.entries()
      .filter(({ item }) => item.type === 'material')
      .sort((a, b) => b.item.exp - a.item.exp || b.item.difficulty - a.item.difficulty);
  }

  layout(rect, player) {
    const { text, button } = this.settings;
    const { barHeight, levelSize, selector, chips, statRowHeight, columnGap, levelUpButton } = this.levelSettings;
    const top = rect.y + text.title + text.heading + 4;
    const levelBaseline = top + levelSize * 0.8;
    const barY = levelBaseline + 12;
    const selectorY = barY + barHeight + 14;
    const infoY = selectorY + selector.size + 18;
    const chipsTitleY = infoY + 28;
    const chipRows = Math.max(1, Math.ceil(this.chipEntries(player).length / chips.columns));
    const chipsY = chipsTitleY + 10;
    const statsTitleY = chipsY + chipRows * (chips.height + chips.gap) + 20;
    const statsY = statsTitleY + 22;
    const statRows = Math.ceil(CONFIG.stats.length / 2);
    const buttonY = statsY + (statRows - 1) * statRowHeight + 16;
    return {
      levelBaseline,
      levelCenterY: levelBaseline - levelSize * 0.35,
      bar: { x: rect.x, y: barY, width: rect.width, height: barHeight },
      selectorY,
      infoY,
      chipsTitleY,
      chips: { x: rect.x, y: chipsY, width: rect.width, columns: chips.columns },
      statsTitleY,
      stats: { x: rect.x, y: statsY, width: rect.width, columnWidth: (rect.width - columnGap) / 2 },
      button: { x: rect.x, y: buttonY, width: levelUpButton.width, height: levelUpButton.height ?? button.height },
      riskY: buttonY + (levelUpButton.height ?? button.height) + 24,
    };
  }

  chipRect(area, index) {
    const { chips } = this.levelSettings;
    const width = (area.width - chips.gap * (area.columns - 1)) / area.columns;
    return {
      x: area.x + (index % area.columns) * (width + chips.gap),
      y: area.y + Math.floor(index / area.columns) * (chips.height + chips.gap),
      width,
      height: chips.height,
    };
  }

  chipAt(point, area, entries) {
    const index = entries.findIndex((_, i) => {
      const chip = this.chipRect(area, i);
      return point.x >= chip.x && point.x <= chip.x + chip.width && point.y >= chip.y && point.y <= chip.y + chip.height;
    });
    return index === -1 ? null : entries[index].item.id;
  }

  buildButtons(rect, layout, player, lock) {
    const { selector } = this.levelSettings;
    const open = !lock && LevelSystem.canAffordLevel(player);
    const x = rect.x + selector.left;
    const small = (offset, width, label, enabled) => this.button({ x: x + offset, y: layout.selectorY, width, height: selector.size, label, enabled, fontSize: selector.fontSize, sound: 'uiTick' });
    const reachable = LevelPlanner.highestReachable(player);
    const label = lock && lock.reason !== 'max' ? lock.label : lock ? 'Max level' : `Level Up to Lv ${this.target}`;
    this.buttons = {
      minus: small(0, selector.size, '-', open && this.target > player.level + 1),
      plus: small(selector.size + selector.valueWidth + selector.gap * 2, selector.size, '+', open && this.target < reachable),
      max: small(selector.size * 2 + selector.valueWidth + selector.gap * 3, selector.maxWidth, 'Max', open && this.target < reachable),
      levelUp: this.button({ ...layout.button, label, enabled: open, sound: null }),
    };
    if (TouchMode.on && open) this.buttons.putBack = this.putBackButton(rect, layout);
    return open;
  }

  putBackButton(rect, layout) {
    const { width, height, lift, fontSize } = TOUCH.putBack;
    return this.button({ x: rect.x + rect.width - width, y: layout.chipsTitleY - lift, width, height, fontSize, label: TOUCH_TEXT.putBack, enabled: (this.selection[this.lastChip] ?? 0) > 0, sound: null });
  }

  update(input, rect, { player, state }, realDt) {
    const layout = this.layout(rect, player);
    const lock = LevelSystem.levelLock(player, state, state.game.clock);
    if (this.animation) {
      this.animation.update(realDt, () => state.sound('statTick'));
      if (this.animation.done) this.animation = null;
    }
    const open = this.buildButtons(rect, layout, player, lock);
    const entries = this.chipEntries(player);
    this.hoveredChip = entries.length > 0 ? this.chipAt(input.mouse, layout.chips, entries) : null;
    const turned = input.takeWheel();
    const wheel = TouchMode.on ? 0 : turned;
    if (this.hoveredChip) UiSounds.hover(`chip-${this.hoveredChip}`);
    const enter = input.wasPressed(this.levelSettings.levelUpButton.enterKey) !== null;
    if (!open) {
      if (enter || Object.values(this.buttons).some((button) => button.contains(input.mouse) && input.wasPressed('Mouse0'))) UiSounds.emit('uiFail');
      return;
    }
    const reachable = LevelPlanner.highestReachable(player);
    if (wheel !== 0) this.scrollTarget(player, reachable, wheel);
    if (this.buttons.putBack?.isClicked(input)) UiSounds.result(this.removeMaterial(player, this.lastChip), 'removeMaterial');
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
    return this.measure(`Level ${player.level}`, this.levelSettings.levelSize);
  }

  render(ctx, rect, { player, mouse, state }) {
    const layout = this.layout(rect, player);
    this.heading(ctx, rect, this.label, `${this.difficultyName(player.difficulty)} · cap ${player.levelCap}`);
    this.renderLevelNumber(ctx, rect, layout, player);
    this.renderProgress(ctx, layout.bar, player);
    if (!this.buttons) this.buildButtons(rect, layout, player, LevelSystem.levelLock(player, state, state.game.clock));
    this.renderSelector(ctx, rect, layout, player, mouse);
    this.renderChips(ctx, layout, player);
    this.renderStats(ctx, layout, player);
    this.buttons.levelUp.render(ctx, mouse);
    this.renderCheckpoint(ctx, rect, layout, player);
    this.renderAtRisk(ctx, rect, layout, player);
    if (this.animation) {
      this.clipToPage(ctx, rect, () => this.animation.renderSparks(ctx));
      this.animation.renderBanner(ctx, rect.x + rect.width * 0.66, layout.levelCenterY);
    }
    const hovered = this.hoveredChip && getItem(this.hoveredChip);
    if (hovered) this.renderChipTooltip(ctx, hovered, player, mouse, rect);
  }

  clipToPage(ctx, rect, draw) {
    const { padding } = this.settings.book.page;
    ctx.save();
    ctx.beginPath();
    ctx.rect(rect.x - padding, rect.y - padding, rect.width + padding * 2, rect.height + padding * 2);
    ctx.clip();
    draw();
    ctx.restore();
  }

  renderLevelNumber(ctx, rect, layout, player) {
    const { text } = this.settings;
    const { levelSize } = this.levelSettings;
    const width = this.levelWidth(player);
    if (this.animation) this.clipToPage(ctx, rect, () => this.animation.renderRing(ctx));
    const scale = this.animation ? this.animation.levelScale() : 1;
    ctx.save();
    ctx.translate(rect.x + width / 2, layout.levelCenterY);
    ctx.scale(scale, scale);
    this.text(ctx, `Level ${player.level}`, 0, 0, { size: levelSize, bold: true, color: text.accent, align: 'center', baseline: 'middle' });
    ctx.restore();
    this.text(ctx, `/ ${player.levelCap}`, rect.x + width + 10, layout.levelBaseline, { size: text.heading, color: text.muted });
    this.text(ctx, 'Level progress', rect.x + rect.width, layout.levelBaseline, { size: text.small, color: text.muted, align: 'right' });
  }

  renderProgress(ctx, bar, player) {
    const maxed = LevelSystem.isMaxLevel(player);
    const cost = LevelSystem.levelCost(player.level);
    this.renderBar(ctx, bar, maxed ? 1 : player.levelProgress / cost, maxed ? 'Max level' : `${player.levelProgress} / ${cost} exp`);
  }

  renderSelector(ctx, rect, layout, player, mouse) {
    const { text } = this.settings;
    const { selector } = this.levelSettings;
    const centerY = layout.selectorY + selector.size / 2;
    this.text(ctx, 'Target', rect.x, centerY, { size: text.heading, bold: true, baseline: 'middle' });
    const { minus, plus, max } = this.buttons;
    [minus, plus, max].forEach((button) => button.render(ctx, mouse));
    const valueX = minus.x + minus.width + selector.gap + selector.valueWidth / 2;
    const affordable = LevelSystem.canAffordLevel(player);
    this.text(ctx, affordable ? `Lv ${this.target}` : '-', valueX, centerY, { size: selector.fontSize, bold: true, align: 'center', baseline: 'middle', color: affordable ? text.color : text.muted });
    const info = this.selectionInfo(player);
    this.text(ctx, info.text, rect.x, layout.infoY, { size: text.small, color: info.color });
  }

  selectionInfo(player) {
    const { text } = this.settings;
    if (LevelSystem.isMaxLevel(player)) return { text: 'You are at the level cap.', color: text.muted };
    if (!LevelSystem.canAffordLevel(player)) {
      const need = LevelPlanner.expToReach(player.level, player.levelProgress, player.level + 1) - LevelPlanner.totalExp(player.inventory);
      return { text: `${need} more exp in materials for the next level.`, color: text.warning };
    }
    const preview = this.preview(player);
    const refund = Object.entries(preview.refund).map(([id, count]) => `${getItem(id).name} x${count}`).join(', ');
    if (refund) return { text: `Spends ${preview.spent} exp · returns ${refund}`, color: text.muted };
    if (preview.level >= player.levelCap) return { text: `Spends ${preview.spent} exp`, color: text.muted };
    return { text: `Spends ${preview.spent} exp · progress after: ${preview.progress} / ${LevelSystem.levelCost(preview.level)}`, color: text.muted };
  }

  renderChips(ctx, layout, player) {
    const { text, card } = this.settings;
    const { chips } = this.levelSettings;
    this.text(ctx, 'Materials to spend', layout.chips.x, layout.chipsTitleY, { size: text.heading, bold: true });
    this.buttons.putBack?.render(ctx, TOUCH.away);
    const entries = this.chipEntries(player);
    if (entries.length === 0) {
      this.text(ctx, chips.emptyText, layout.chips.x, layout.chips.y + 24, { size: text.small, color: text.muted });
      return;
    }
    entries.forEach(({ item, count }, index) => {
      const chip = this.chipRect(layout.chips, index);
      TouchTargets.add(chip);
      const used = this.selection[item.id] ?? 0;
      this.card(ctx, chip.x, chip.y, chip.width, chip.height);
      if (used > 0 || this.hoveredChip === item.id) {
        ctx.save();
        ctx.strokeStyle = used > 0 ? chips.selectedColor : text.muted;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(chip.x, chip.y, chip.width, chip.height, card.cornerRadius);
        ctx.stroke();
        ctx.restore();
      }
      ItemIcon.draw(ctx, item, chip.x + 16, chip.y + chip.height / 2, CONFIG.itemDrops.size[item.kind] * chips.iconScale);
      this.text(ctx, item.name, chip.x + 32, chip.y + 17, { size: text.small - 1, color: RARITIES[item.rarity].ink, bold: true });
      this.text(ctx, `D${item.difficulty}`, chip.x + chip.width - 6, chip.y + 17, { size: text.small - 2, color: text.muted, align: 'right' });
      this.text(ctx, `${used} / ${count}`, chip.x + 32, chip.y + 33, { size: text.small - 1, color: used > 0 ? chips.selectedColor : text.muted, bold: used > 0 });
    });
  }

  renderStats(ctx, layout, player) {
    const { text } = this.settings;
    const { statRowHeight, arrow, columnGap } = this.levelSettings;
    const { rows } = this.settings.levelUp;
    const area = layout.stats;
    this.text(ctx, 'Stats', area.x, layout.statsTitleY, { size: text.heading, bold: true });
    const previewLevel = this.animation || !LevelSystem.canAffordLevel(player) ? player.level : this.preview(player).level;
    const future = { classDef: player.classDef, level: previewLevel, modifiers: player.modifiers };
    const perColumn = Math.ceil(CONFIG.stats.length / 2);
    CONFIG.stats.forEach((stat, index) => {
      const column = Math.floor(index / perColumn);
      const x = area.x + column * (area.columnWidth + columnGap);
      const right = x + area.columnWidth;
      const y = area.y + (index % perColumn) * statRowHeight;
      this.text(ctx, stat.label, x, y, { size: text.small, color: text.muted });
      const animated = this.animation?.rows[index];
      let value;
      let gain = null;
      let gainOpacity = 1;
      if (animated) {
        value = StatSystem.format(stat.key, this.animation.rowValue(index));
        if (animated.to !== animated.from && this.animation.rowStarted(index)) {
          gain = animated.to - animated.from;
          gainOpacity = this.animation.labelOpacity();
        }
      } else {
        const now = player.stat(stat.key);
        const next = StatSystem.value(future, stat.key);
        value = next === now ? StatSystem.format(stat.key, now) : `${StatSystem.format(stat.key, now)}${arrow}${StatSystem.format(stat.key, next)}`;
        if (next !== now) gain = next - now;
      }
      this.text(ctx, value, right, y, { size: text.small, bold: true, align: 'right' });
      if (gain === null) return;
      ctx.save();
      ctx.globalAlpha *= gainOpacity;
      this.text(ctx, `+${StatSystem.format(stat.key, gain)}`, right - this.measure(value, text.small) - 6, y, { size: text.small, bold: true, align: 'right', color: rows.gainColor });
      ctx.restore();
    });
  }

  renderCheckpoint(ctx, rect, layout, player) {
    const { text } = this.settings;
    const next = CheckpointSystem.nextCheckpointLevel(player);
    const keepsAll = CheckpointSystem.keepsEverything(player.difficulty);
    const value = keepsAll ? 'Every level' : next ? `Level ${next}` : 'None left';
    const x = rect.x + rect.width;
    this.text(ctx, 'Next checkpoint', x, layout.button.y + 14, { size: text.small, bold: true, align: 'right' });
    this.text(ctx, value, x, layout.button.y + 32, { size: text.small, color: text.muted, align: 'right' });
  }

  renderAtRisk(ctx, rect, layout, player) {
    const { text } = this.settings;
    const risk = CheckpointSystem.atRisk(player);
    this.text(ctx, 'At risk if you fall', rect.x, layout.riskY, { size: text.heading, bold: true, color: risk ? text.warning : text.good });
    let summary = 'Nothing. On this difficulty you keep everything.';
    if (risk) {
      const levels = risk.levels > 0 ? `${risk.levels} level${risk.levels === 1 ? '' : 's'} (back to level ${risk.toLevel})` : `No levels: you are at your checkpoint, level ${risk.floor}`;
      summary = `${levels}. You keep your materials.`;
    }
    this.wrap(ctx, summary, rect.width, text.small).slice(0, 2).forEach((line, index) => {
      this.text(ctx, line, rect.x, layout.riskY + 20 + index * 17, { size: text.small, color: text.muted });
    });
  }

  renderChipTooltip(ctx, item, player, mouse, rect) {
    const { text } = this.settings;
    const { tooltipWidth, tooltipPadding, tooltipOffset, tooltipFirstLine, tooltipLineHeight } = this.settings.inventory;
    const width = tooltipWidth + 50;
    const height = tooltipPadding * 2 + tooltipLineHeight * 3 + 2;
    const x = Math.min(mouse.x + tooltipOffset, rect.x + rect.width - width);
    const y = Math.min(mouse.y + tooltipOffset, rect.y + rect.height - height);
    this.tooltipBox(ctx, x, y, width, height, RARITIES[item.rarity].ink);
    this.text(ctx, `${item.name} · ${this.difficultyName(item.difficulty)}`, x + tooltipPadding, y + tooltipPadding + tooltipFirstLine, { bold: true, color: RARITIES[item.rarity].ink });
    this.text(ctx, `${item.exp} exp each · ${player.inventory.count(item.id)} held`, x + tooltipPadding, y + tooltipPadding + tooltipFirstLine + tooltipLineHeight, { size: text.small });
    this.text(ctx, TouchMode.on ? TOUCH_TEXT.material : 'Click to add one, right-click to remove one', x + tooltipPadding, y + tooltipPadding + tooltipFirstLine + tooltipLineHeight * 2, { size: text.small, color: text.muted });
  }

  renderBar(ctx, bar, fraction, label) {
    const { text } = this.settings;
    const { barBack, barColor } = this.levelSettings;
    const { x, y, width, height } = bar;
    ctx.save();
    ctx.fillStyle = barBack;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, height / 2);
    ctx.fill();
    const filled = width * Math.min(1, Math.max(0, fraction));
    if (filled > 0) {
      ctx.fillStyle = barColor;
      ctx.beginPath();
      ctx.roundRect(x, y, Math.max(height, filled), height, height / 2);
      ctx.fill();
    }
    ctx.strokeStyle = text.color;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, height / 2);
    ctx.stroke();
    ctx.restore();
    this.text(ctx, label, x + width / 2, y + height / 2 + 1, { size: text.small, bold: true, align: 'center', baseline: 'middle' });
  }
}
