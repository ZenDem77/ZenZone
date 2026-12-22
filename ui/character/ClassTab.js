import { CONFIG } from '../../data/config.js';
import { CLASS_CRYSTAL } from '../../data/items.js';
import { ClassSystem } from '../../systems/ClassSystem.js';
import { GlyphRenderer } from '../GlyphRenderer.js';
import { ItemIcon } from '../ItemIcon.js';
import { UiSounds } from '../UiSounds.js';
import { CharacterTab } from './CharacterTab.js';
import { PathText } from './PathText.js';

export class ClassTab extends CharacterTab {
  constructor(definition) {
    super(definition);
    this.selected = null;
    this.confirming = false;
    this.hovered = null;
    this.upgradeButton = null;
  }

  get page() {
    return this.settings.classPage;
  }

  onOpen({ player }) {
    this.confirming = false;
    this.hovered = null;
    this.selected = this.defaultChoice(player);
  }

  defaultChoice(player) {
    return player.path.length === 1 ? player.path[0] : null;
  }

  canChoose(player, branchId) {
    return ClassSystem.optionFor(player, branchId) !== null;
  }

  top(rect) {
    return rect.y + this.settings.text.title + this.settings.text.heading + 4;
  }

  cards(rect, player) {
    const { columnGap, firstTop, firstHeight, nextGap, nextHeight } = this.page;
    const width = (rect.width - columnGap) / 2;
    const top = this.top(rect) + firstTop;
    return player.classDef.paths.flatMap((branch, index) => {
      const x = rect.x + index * (width + columnGap);
      return [
        { branch, stage: branch, tier: 0, x, y: top, width, height: firstHeight },
        { branch, stage: branch.next, tier: 1, x, y: top + firstHeight + nextGap, width, height: nextHeight },
      ];
    });
  }

  branchAt(point, rect, player) {
    const card = this.cards(rect, player).find(({ x, y, width, height }) => point.x >= x && point.x <= x + width && point.y >= y && point.y <= y + height);
    return card && this.canChoose(player, card.branch.id) ? card.branch.id : null;
  }

  targetName(player) {
    const path = ClassSystem.optionFor(player, this.selected);
    return path ? ClassSystem.nameFor(player.classDef, path) : null;
  }

  status(player, lock) {
    const { text } = this.settings;
    const switching = ClassSystem.fullyUpgraded(player);
    if (!this.selected) return { label: switching ? `Your class is complete. A spare ${CLASS_CRYSTAL.name} can switch your path.` : 'Choose a path above.', color: text.muted };
    if (lock) return { label: lock.label, color: text.warning };
    if (this.confirming) return { label: switching ? `This spends your ${CLASS_CRYSTAL.name} and replaces your path.` : `This spends your ${CLASS_CRYSTAL.name}. You keep this path.`, color: text.warning };
    return { label: `Costs ${CONFIG.classUpgrades.cost} ${CLASS_CRYSTAL.name}. You have ${ClassSystem.crystals(player)}.`, color: text.good };
  }

  buildButton(rect, player, lock) {
    const { width, height } = this.page.button;
    const name = this.targetName(player);
    const action = ClassSystem.fullyUpgraded(player) ? 'Switch to' : 'Become';
    this.upgradeButton = this.button({
      x: rect.x + (rect.width - width) / 2,
      y: rect.y + rect.height - height,
      width,
      height,
      label: name ? `${this.confirming ? 'Confirm: ' : ''}${action} ${name}` : 'Choose a path',
      enabled: name !== null && !lock,
      sound: null,
    });
  }

  update(input, rect, { player, state }) {
    const lock = ClassSystem.lock(player, state, state.game.clock);
    if (lock) this.confirming = false;
    this.buildButton(rect, player, lock);
    const over = this.branchAt(input.mouse, rect, player);
    this.hovered = over;
    if (over) UiSounds.hover(`class-path-${over}`);
    if (over && over !== this.selected && input.wasPressed('Mouse0')) {
      this.selected = over;
      this.confirming = false;
      UiSounds.emit('uiTick');
      return;
    }
    if (!this.upgradeButton.isClicked(input)) return;
    if (!this.confirming) {
      this.confirming = true;
      UiSounds.emit('uiWarn');
      return;
    }
    this.upgrade(player, state);
  }

  upgrade(player, state) {
    this.confirming = false;
    if (!ClassSystem.upgrade(player, this.selected, state, state.game.clock)) {
      UiSounds.emit('uiFail');
      return;
    }
    this.selected = this.defaultChoice(player);
    state.sound('classUpgrade');
    state.saveProgress();
  }

  isHovering(mouse) {
    return this.hovered !== null || Boolean(this.upgradeButton?.isHovered(mouse));
  }

  render(ctx, rect, { player, state, mouse }) {
    const { text } = this.settings;
    const { baseY, statusGap } = this.page;
    const crystals = ClassSystem.crystals(player);
    const count = `${CLASS_CRYSTAL.name}: ${crystals}`;
    this.heading(ctx, rect, this.label, count);
    ItemIcon.draw(ctx, CLASS_CRYSTAL, rect.x + rect.width - this.measure(count, text.small, false) - 14, rect.y + text.title - 5, 7);
    const cards = this.cards(rect, player);
    this.renderLinks(ctx, rect, cards, player);
    this.text(ctx, player.classDef.name, rect.x + rect.width / 2, this.top(rect) + baseY, { size: text.heading, bold: true, align: 'center' });
    const simple = state.game.tutorialProgress.simpleMode;
    cards.forEach((card) => this.renderCard(ctx, card, player, simple));
    const lock = ClassSystem.lock(player, state, state.game.clock);
    this.buildButton(rect, player, lock);
    const status = this.status(player, lock);
    this.text(ctx, status.label, rect.x + rect.width / 2, this.upgradeButton.y - statusGap, { size: text.small, color: status.color, align: 'center' });
    this.upgradeButton.render(ctx, mouse);
  }

  owns(player, card) {
    return player.path[card.tier] === card.stage.id;
  }

  renderLinks(ctx, rect, cards, player) {
    const { link, ownedColor, baseY } = this.page;
    const startY = this.top(rect) + baseY + 6;
    ctx.save();
    ctx.lineWidth = link.width;
    ctx.lineCap = 'round';
    for (const card of cards) {
      const x = card.x + card.width / 2;
      const owned = this.owns(player, card);
      ctx.strokeStyle = owned ? ownedColor : this.settings.text.color;
      ctx.globalAlpha = owned ? 1 : link.opacity;
      ctx.beginPath();
      if (card.tier === 0) {
        ctx.moveTo(rect.x + rect.width / 2, startY);
        ctx.quadraticCurveTo(x, startY, x, card.y);
      } else {
        ctx.moveTo(x, card.y - this.page.nextGap);
        ctx.lineTo(x, card.y);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  renderCard(ctx, card, player, simple) {
    const { text } = this.settings;
    const page = this.page;
    const { stage, tier, x, y, width, height } = card;
    const owned = this.owns(player, card);
    const chosen = card.branch.id === this.selected && this.canChoose(player, card.branch.id) && !owned;
    const open = owned || this.canChoose(player, card.branch.id);
    ctx.save();
    if (!open) ctx.globalAlpha *= page.lockedOpacity;
    this.card(ctx, x, y, width, height);
    if (owned || chosen || this.hovered === card.branch.id) {
      ctx.beginPath();
      ctx.roundRect(x, y, width, height, this.settings.card.cornerRadius);
      if (owned) {
        ctx.fillStyle = page.ownedFill;
        ctx.fill();
      }
      ctx.strokeStyle = owned ? page.ownedColor : page.selectedColor;
      ctx.lineWidth = owned || chosen ? page.outline : 1;
      ctx.stroke();
    }
    const glyphX = x + page.padding + page.glyphRadius;
    const glyphY = y + page.padding + page.glyphRadius;
    ctx.save();
    ctx.translate(glyphX, glyphY);
    ctx.strokeStyle = owned ? page.ownedColor : text.color;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, page.glyphRadius, 0, Math.PI * 2);
    ctx.stroke();
    GlyphRenderer.draw(ctx, stage.glyph, page.glyphRadius * page.glyphScale, { color: text.color, lineWidth: page.glyphLineWidth });
    ctx.restore();
    const nameX = glyphX + page.glyphRadius + 9;
    this.text(ctx, stage.name, nameX, y + 24, { size: text.heading, bold: true });
    const note = owned ? 'Yours' : `Level ${CONFIG.classUpgrades.levels[tier]}`;
    this.text(ctx, `${note} · ${tier === 0 ? 'Passive' : `Skill (${CONFIG.skillCluster.icons.skill.key})`}`, nameX, y + 40, { size: text.small - 1, color: owned ? text.good : text.muted, bold: owned });
    const ability = stage.passive ?? stage.skill;
    let lineY = y + 64;
    this.text(ctx, ability.name, x + page.padding, lineY, { size: text.body, bold: true, color: text.accent });
    if (ability.cooldown) this.text(ctx, `${ability.cooldown}s`, x + width - page.padding, lineY, { size: text.small, color: text.muted, align: 'right' });
    if (ability.kind) {
      lineY += page.lineHeight;
      this.text(ctx, ability.kind, x + page.padding, lineY, { size: text.small - 1, color: text.muted });
    }
    for (const line of this.wrap(ctx, PathText.describe(ability, player.classDef, simple), width - page.padding * 2, text.small)) {
      lineY += page.lineHeight;
      this.text(ctx, line, x + page.padding, lineY, { size: text.small });
    }
    ctx.restore();
  }
}
