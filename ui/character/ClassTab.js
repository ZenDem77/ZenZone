import { CONFIG } from '../../data/config.js';
import { CRYSTAL_SOURCE_LABEL, CRYSTAL_TEXT } from '../../data/crystalText.js';
import { CLASS_CRYSTAL, FINAL_CRYSTAL, RARITIES, UPGRADE_CRYSTAL } from '../../data/items.js';
import { ClassSystem } from '../../systems/ClassSystem.js';
import { ClassLook } from '../../render/ClassLook.js';
import { TutorialText } from '../../tutorial/TutorialText.js';
import { ItemIcon } from '../ItemIcon.js';
import { TextFit } from '../TextFit.js';
import { UiSounds } from '../UiSounds.js';
import { CharacterTab } from './CharacterTab.js';
import { PathText } from './PathText.js';
import { TouchMode } from '../../systems/TouchMode.js';
import { TouchTargets } from '../../systems/TouchTargets.js';

const MINOR = 'minor';

export class ClassTab extends CharacterTab {
  constructor(definition) {
    super(definition);
    this.selected = null;
    this.confirming = false;
    this.hovered = null;
    this.hoveredCrystal = null;
    this.pointing = false;
    this.hoverAge = 0;
    this.time = 0;
    this.upgradeButton = null;
  }

  previewId() {
    return this.hovered?.stage?.id ?? null;
  }

  get page() {
    return this.settings.classPage;
  }

  onOpen({ player }) {
    this.confirming = false;
    this.hovered = null;
    this.hoveredCrystal = null;
    this.pointing = false;
    this.selected = this.defaultChoice(player);
  }

  defaultChoice(player) {
    if (ClassSystem.nextMinor(player) && !ClassSystem.canUpgrade(player)) return MINOR;
    const next = player.path.length > 0 || this.isSingle(player) ? ClassSystem.nextPaths(player) : [];
    return next.length === 1 ? next[0].at(-1) : null;
  }

  isSingle({ classDef }) {
    return classDef.paths.length === 1;
  }

  baseX(rect, player) {
    return rect.x + (this.isSingle(player) ? this.page.node.single : rect.width / 2);
  }

  nodes(rect, player) {
    const { node, point } = this.page;
    const single = this.isSingle(player);
    return player.classDef.paths.flatMap((branch, index) => {
      const side = index === 0 && !single ? -1 : 1;
      const opens = single ? 1 : -side;
      const x = this.baseX(rect, player) + (single ? 0 : side * node.spread);
      const stageY = (tier) => rect.y + node.top + tier * node.gap;
      const looks = ClassSystem.branchStages(branch).map((stage, step) => {
        const tier = Math.min(step, ClassSystem.finalStage - 1);
        const twin = tier === ClassSystem.finalStage - 1 && branch.finals.length > 1 ? branch.finals.indexOf(stage) : null;
        const shift = twin === null ? 0 : twin * node.forkSpread;
        return { key: stage.id, branch, side, opens, tier, stage, twin, stem: x, x: x + side * shift, y: stageY(tier), radius: node.radius };
      });
      const points = branch.minors.map((minor, rank) => {
        const group = branch.minors.filter(({ after }) => after === minor.after);
        const offset = (group.indexOf(minor) - (group.length - 1) / 2) * point.spacing;
        return { key: `${branch.id}-${rank}`, branch, side, opens, minor, rank, x, y: stageY(minor.after - 0.5) + offset, radius: point.radius };
      });
      return [...looks, ...points];
    });
  }

  nodeAt(mouse, rect, player) {
    const { point } = this.page;
    const reach = (node) => (node.minor ? point.hitRadius : node.radius);
    const distance = (node) => Math.hypot(mouse.x - node.x, mouse.y - node.y);
    return this.nodes(rect, player).filter((node) => distance(node) <= reach(node)).sort((a, b) => distance(a) - distance(b))[0] ?? null;
  }

  owns(player, { branch, stage, minor, rank, tier }) {
    return minor ? player.path[0] === branch.id && rank < player.minorRank : player.path[tier] === stage.id;
  }

  choiceFor(player, node) {
    if (!node || this.owns(player, node)) return null;
    if (node.minor) return ClassSystem.nextMinor(player) === node.minor ? MINOR : null;
    return ClassSystem.optionFor(player, node.stage.id)?.at(-1) ?? null;
  }

  isChosen(player, node) {
    if (this.selected === null || this.choiceFor(player, node) !== this.selected) return false;
    return Boolean(node.minor) || this.selected === node.stage.id;
  }

  lockFor(player, state) {
    const { clock } = state.game;
    return this.selected === MINOR ? ClassSystem.minorLock(player, state, clock) : ClassSystem.lock(player, state, clock, ClassSystem.optionFor(player, this.selected) ?? undefined);
  }

  targetName(player) {
    if (this.selected === MINOR) return ClassSystem.nextMinor(player)?.name ?? null;
    const path = ClassSystem.optionFor(player, this.selected);
    return path ? ClassSystem.nameFor(player.classDef, path) : null;
  }

  isSwitching(player) {
    return ClassSystem.canSwitch(player) && ClassSystem.isSwitch(player, ClassSystem.optionFor(player, this.selected));
  }

  status(player, lock) {
    const { text } = this.settings;
    const switching = this.isSwitching(player);
    const settled = player.path.length === ClassSystem.finalStage;
    if (!this.selected && settled && this.isSingle(player)) return { label: 'You have walked this path to its end.', color: text.muted };
    if (!this.selected) return { label: settled ? `${ClassSystem.priceName({ item: UPGRADE_CRYSTAL, cost: CONFIG.classUpgrades.switchCost })} can switch your path.` : 'Choose a path above.', color: text.muted };
    if (lock) return { label: lock.label, color: text.warning };
    if (this.selected === MINOR) return { label: `Costs ${CONFIG.classUpgrades.minorCost} ${UPGRADE_CRYSTAL.name}. You have ${ClassSystem.minorCrystals(player)}.`, color: text.good };
    const price = ClassSystem.price(player, ClassSystem.optionFor(player, this.selected));
    const name = ClassSystem.priceName(price);
    if (this.confirming) return { label: switching ? `This spends ${name} and replaces your ${player.path[0] === ClassSystem.optionFor(player, this.selected)[0] ? 'final class' : 'path'}.` : `This spends ${name}. You keep this path.`, color: text.warning };
    return { label: `Costs ${name}. You have ${player.inventory.count(price.item.id)}.`, color: text.good };
  }

  buildButton(rect, player, lock) {
    const { width, height } = this.page.button;
    const name = this.targetName(player);
    const action = this.selected === MINOR ? 'Learn' : this.isSwitching(player) ? 'Switch to' : 'Become';
    this.upgradeButton = this.button({
      x: rect.x + (rect.width - width) / 2,
      y: rect.y + rect.height - height,
      width,
      height,
      label: name ? `${this.confirming ? 'Confirm: ' : ''}${action} ${name}` : this.isSingle(player) ? 'Path complete' : 'Choose a path',
      enabled: name !== null && !lock,
      sound: null,
    });
  }

  update(input, rect, { player, state }, realDt = 0) {
    this.time += realDt;
    this.hoverAge += realDt;
    const lock = this.lockFor(player, state);
    if (lock) this.confirming = false;
    this.buildButton(rect, player, lock);
    const over = this.nodeAt(input.mouse, rect, player);
    if (over?.key !== this.hovered?.key) this.hoverAge = 0;
    this.hovered = over;
    if (over) UiSounds.hover(`class-${over.key}`);
    this.hoveredCrystal = this.crystalAt(input.mouse, rect, player);
    if (this.hoveredCrystal) UiSounds.hover(`crystal-${this.hoveredCrystal.item.id}`);
    const choice = this.choiceFor(player, over);
    this.pointing = choice !== null;
    if (choice && choice !== this.selected && input.wasPressed('Mouse0')) {
      this.selected = choice;
      this.confirming = false;
      UiSounds.emit('uiTick');
      return;
    }
    if (!this.upgradeButton.isClicked(input)) return;
    if (this.selected === MINOR) {
      this.upgradeMinor(player, state);
      return;
    }
    if (!this.confirming) {
      this.confirming = true;
      UiSounds.emit('uiWarn');
      return;
    }
    this.upgrade(player, state);
  }

  upgradeMinor(player, state) {
    if (!ClassSystem.upgradeMinor(player, state, state.game.clock)) {
      UiSounds.emit('uiFail');
      return;
    }
    this.selected = this.defaultChoice(player);
    state.sound('minorUpgrade');
    state.saveProgress();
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
    return this.pointing || Boolean(this.upgradeButton?.isHovered(mouse));
  }

  render(ctx, rect, { player, state, mouse }) {
    const { text } = this.settings;
    this.heading(ctx, rect, this.label);
    this.renderCrystals(ctx, rect, player);
    const nodes = this.nodes(rect, player);
    nodes.forEach(({ x, y, radius }) => TouchTargets.circle(x, y, radius));
    this.renderLinks(ctx, rect, nodes, player);
    this.renderBase(ctx, rect, player);
    nodes.forEach((node) => (node.minor ? this.renderPoint(ctx, node, player) : this.renderLook(ctx, node, player)));
    const lock = this.lockFor(player, state);
    this.buildButton(rect, player, lock);
    const status = this.status(player, lock);
    this.text(ctx, status.label, rect.x + rect.width / 2, this.upgradeButton.y - this.page.statusGap, { size: text.small, color: status.color, align: 'center' });
    this.upgradeButton.render(ctx, mouse);
    const shown = this.hovered ?? this.resting(nodes, player);
    if (shown) this.renderDetails(ctx, rect, shown, player, state.game.tutorialProgress.simpleMode);
    if (this.hoveredCrystal) this.renderCrystalDetails(ctx, rect, this.hoveredCrystal, state.game.tutorialProgress.simpleMode, player.classDef);
  }

  resting(nodes, player) {
    if (!this.isSingle(player)) return null;
    return nodes.find((node) => this.isChosen(player, node)) ?? nodes.filter((node) => node.stage && this.owns(player, node)).at(-1) ?? nodes[0];
  }

  crystalLabels(rect, player) {
    const { text } = this.settings;
    const { iconSize, iconGap, gap, hitPadding } = this.page.crystals;
    const y = rect.y + text.title;
    let right = rect.x + rect.width;
    return [FINAL_CRYSTAL, CLASS_CRYSTAL, UPGRADE_CRYSTAL].map((item) => {
      const label = `${item.name}: ${player.inventory.count(item.id)}`;
      const iconX = right - this.measure(label, text.small, false) - iconGap;
      const area = { left: iconX - iconSize - hitPadding, right: right + hitPadding, top: y - text.small - hitPadding, bottom: y + hitPadding };
      const entry = { item, label, right, iconX, y, area };
      right = iconX - gap;
      return entry;
    });
  }

  crystalAt({ x, y }, rect, player) {
    return this.crystalLabels(rect, player).find(({ area }) => x >= area.left && x <= area.right && y >= area.top && y <= area.bottom) ?? null;
  }

  renderCrystals(ctx, rect, player) {
    const { text } = this.settings;
    this.crystalLabels(rect, player).forEach(({ item, label, right, iconX, y }) => {
      const color = this.hoveredCrystal?.item === item ? text.color : text.muted;
      this.text(ctx, label, right, y, { size: text.small, color, align: 'right' });
      ItemIcon.draw(ctx, item, iconX, y - 5, this.page.crystals.iconSize);
    });
  }

  renderCrystalDetails(ctx, rect, { item, area }, simple, classDef) {
    const { text } = this.settings;
    const { width, padding, gap, title, lineHeight, sectionGap } = this.page.crystals.tooltip;
    const values = TutorialText.values(classDef);
    const section = (entry) => this.wrap(ctx, TutorialText.pick(entry, simple, values), width - padding * 2, text.small);
    const about = section(CRYSTAL_TEXT[item.id].about);
    const source = section(CRYSTAL_TEXT[item.id].source);
    const { ink } = RARITIES[item.rarity];
    const x = Math.max(rect.x, Math.min(area.left, rect.x + rect.width - width));
    const y = area.bottom + gap;
    const left = x + padding;
    const height = padding * 2 + title + (about.length + source.length + 1) * lineHeight + sectionGap;
    this.tooltipBox(ctx, x, y, width, height, ink);
    let line = y + padding + title;
    this.text(ctx, item.name, left, line, { bold: true, color: ink });
    const write = (value, options) => {
      line += lineHeight;
      this.text(ctx, value, left, line, { size: text.small, ...options });
    };
    about.forEach((value) => write(value));
    line += sectionGap;
    write(TutorialText.pick(CRYSTAL_SOURCE_LABEL, simple), { bold: true, color: text.accent });
    source.forEach((value) => write(value));
  }

  renderBase(ctx, rect, player) {
    const { classDef } = player;
    const { base } = this.page;
    const x = this.baseX(rect, player);
    ClassLook.renderIcon(ctx, classDef, [], x, rect.y + base.y, base.radius);
    this.text(ctx, classDef.name, x + base.nameGap, rect.y + base.y + 1, { size: this.settings.text.body, bold: true, baseline: 'middle' });
  }

  renderLinks(ctx, rect, nodes, player) {
    const { link, base, node, ownedColor } = this.page;
    const centerX = this.baseX(rect, player);
    const draw = (owned, trace) => {
      ctx.strokeStyle = owned ? ownedColor : this.settings.text.color;
      ctx.globalAlpha = owned ? opacity : opacity * link.opacity;
      ctx.beginPath();
      trace();
      ctx.stroke();
    };
    ctx.save();
    const opacity = ctx.globalAlpha;
    ctx.lineWidth = link.width;
    ctx.lineCap = 'round';
    for (const look of nodes.filter(({ stage }) => stage)) {
      const end = look.y - node.radius;
      if (look.tier === 0) {
        const start = rect.y + base.y + base.radius;
        draw(this.owns(player, look), () => {
          ctx.moveTo(centerX, start);
          ctx.quadraticCurveTo(look.x, start, look.x, end);
        });
        continue;
      }
      const start = look.y - node.gap + node.radius;
      const trace = () => {
        ctx.moveTo(look.stem, start);
        if (look.stem === look.x) ctx.lineTo(look.x, end);
        else ctx.bezierCurveTo(look.stem, (start + end) / 2, look.x, (start + end) / 2, look.x, end);
      };
      draw(false, trace);
      const learned = nodes.filter((entry) => entry.minor?.after === look.tier && entry.branch === look.branch && this.owns(player, entry));
      const reached = learned.at(-1)?.y;
      if (this.owns(player, look)) draw(true, trace);
      else if (reached && !look.twin) draw(true, () => {
        ctx.moveTo(look.stem, start);
        ctx.lineTo(look.stem, reached);
      });
    }
    ctx.restore();
  }

  renderLook(ctx, look, player) {
    const { node, ownedFill, ownedColor, selectedColor, lockedOpacity } = this.page;
    const { text, card } = this.settings;
    const { stage, tier, x, y, side } = look;
    const owned = this.owns(player, look);
    const chosen = this.isChosen(player, look);
    const open = owned || this.choiceFor(player, look) !== null;
    const hovered = this.hovered?.key === look.key;
    const scale = hovered ? 1 + (node.hoverScale - 1) * Math.min(1, this.hoverAge / node.hoverTime) : 1;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.beginPath();
    ctx.arc(0, 0, node.radius, 0, Math.PI * 2);
    ctx.fillStyle = owned ? ownedFill : card.background;
    ctx.fill();
    if (!open && !hovered) ctx.globalAlpha *= lockedOpacity;
    ctx.strokeStyle = owned ? ownedColor : chosen || hovered ? selectedColor : card.outlineColor;
    ctx.lineWidth = owned || chosen ? node.chosenOutline : node.outline;
    ctx.stroke();
    ClassLook.renderIcon(ctx, player.classDef, [stage.id], 0, 0, node.looks[tier], owned || hovered ? this.time : 0);
    ctx.restore();
    ctx.save();
    if (!open && !hovered) ctx.globalAlpha *= lockedOpacity;
    const single = this.isSingle(player);
    const size = single ? TextFit.fitSize(ctx, stage.name, node.singleName, text.heading, { bold: true }) : text.heading;
    if (look.twin === null) this.text(ctx, stage.name, x + side * (node.radius + node.nameGap), y + 1 - (single ? node.singleNote / 2 : 0), { size, bold: true, align: side < 0 ? 'right' : 'left', baseline: 'middle' });
    else this.text(ctx, stage.name, x, y + node.radius + node.forkNameY, { size: text.body, bold: true, align: 'center', baseline: 'middle' });
    if (single) this.text(ctx, this.stageNote(look, owned), x + node.radius + node.nameGap, y + 1 + node.singleNote / 2, { size: text.small, color: owned ? text.good : text.muted, baseline: 'middle' });
    ctx.restore();
  }

  renderPoint(ctx, node, player) {
    const { point, ownedColor, selectedColor } = this.page;
    const { text, book } = this.settings;
    const owned = this.owns(player, node);
    const next = this.choiceFor(player, node) !== null;
    const hovered = this.hovered?.key === node.key;
    ctx.save();
    ctx.translate(node.x, node.y);
    if (next || hovered) {
      const wave = next ? 0.5 + 0.5 * Math.sin(this.time * point.halo.rate * Math.PI * 2) : 1;
      ctx.save();
      ctx.globalAlpha *= point.halo.opacity * (0.4 + 0.6 * wave);
      ctx.fillStyle = ownedColor;
      ctx.beginPath();
      ctx.arc(0, 0, point.halo.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(0, 0, node.radius, 0, Math.PI * 2);
    ctx.fillStyle = owned ? ownedColor : book.page.center;
    ctx.fill();
    ctx.strokeStyle = owned ? ownedColor : this.isChosen(player, node) ? selectedColor : text.muted;
    ctx.lineWidth = point.outline;
    ctx.stroke();
    ctx.restore();
  }

  stageNote({ tier }, owned) {
    const { levels, final } = CONFIG.classUpgrades;
    const level = levels[tier] ?? final?.level;
    return owned ? 'Yours' : level ? `Level ${level}` : 'Final class';
  }

  lookDetails({ branch, stage, tier }, player, owned, simple) {
    const { skill, ultimate } = CONFIG.skillCluster.icons;
    const target = ['passive', 'skill', 'ultimate'][tier];
    const ability = ClassSystem.improved(stage[target], branch, target, owned ? player.minorRank : 0);
    return {
      title: stage.name,
      note: this.stageNote({ tier }, owned),
      kind: ['Passive', ...(TouchMode.on ? ['Skill', 'Ultimate'] : [`Skill (${skill.key})`, `Ultimate (${ultimate.key})`])][tier],
      name: ability.name,
      cooldown: ability.cooldown,
      text: PathText.explain(ability, player.classDef, simple),
      extras: this.lookExtras(branch, stage, tier, player, owned, simple),
    };
  }

  lookExtras(branch, stage, tier, player, owned, simple) {
    const early = tier === 0 && stage.skill ? [ClassSystem.improved(stage.skill, branch, 'skill', owned ? player.minorRank : 0)] : [];
    const hidden = owned ? Object.values(stage.senses ?? {}) : [];
    return [...early, ...hidden].map((ability) => ({ name: ability.name, text: PathText.explain(ability, player.classDef, simple) }));
  }

  pointDetails({ branch, minor }, player, owned, simple) {
    return {
      title: minor.name,
      note: owned ? 'Learned' : `Level ${minor.level}`,
      kind: 'Minor upgrade',
      name: { passive: branch.passive.name, heavy: 'Heavy attack', skill: branch.next.skill.name }[minor.target],
      text: PathText.minor(minor, branch, player.classDef, simple),
    };
  }

  renderDetails(ctx, rect, node, player, simple) {
    const { details, node: look } = this.page;
    const { text } = this.settings;
    const { gap, padding, lineHeight } = details;
    const single = this.isSingle(player);
    const width = single ? details.single : details.width;
    const owned = this.owns(player, node);
    const info = node.minor ? this.pointDetails(node, player, owned, simple) : this.lookDetails(node, player, owned, simple);
    const lines = this.wrap(ctx, info.text, width - padding * 2, text.small);
    const extras = (info.extras ?? []).map((extra) => ({ name: extra.name, lines: this.wrap(ctx, extra.text, width - padding * 2, text.small) }));
    const extraHeight = extras.reduce((sum, extra) => sum + details.extra.gap + (extra.lines.length + 1) * lineHeight, extras.length > 0 ? details.extra.gap + lineHeight : 0);
    const height = padding + details.body + lines.length * lineHeight + extraHeight + padding / 2;
    const away = look.radius * look.hoverScale + gap;
    const beside = node.opens > 0 ? node.x + away : node.x - away - width;
    const x = single ? rect.x + rect.width - width : beside;
    const y = Math.min(Math.max(node.y - height / 2, rect.y + details.top), this.upgradeButton.y - gap - height);
    const left = x + padding;
    const top = y + padding;
    this.tooltipBox(ctx, x, y, width, height);
    this.text(ctx, info.title, left, top + details.title - 5, { size: text.heading, bold: true });
    this.text(ctx, info.note, left, top + details.note - 4, { size: text.small, bold: owned, color: owned ? text.good : text.muted });
    this.text(ctx, info.kind, x + width - padding, top + details.note - 4, { size: text.small, color: text.muted, align: 'right' });
    this.text(ctx, info.name, left, top + details.body - 4, { size: text.body, bold: true, color: text.accent });
    if (info.cooldown) this.text(ctx, `${info.cooldown}s cooldown`, x + width - padding, top + details.body - 4, { size: text.small, color: text.muted, align: 'right' });
    lines.forEach((line, index) => this.text(ctx, line, left, top + details.body + (index + 0.9) * lineHeight, { size: text.small }));
    this.renderExtras(ctx, extras, left, top + details.body + (lines.length - 0.1) * lineHeight);
  }

  renderExtras(ctx, extras, left, top) {
    if (extras.length === 0) return;
    const { extra, lineHeight } = this.page.details;
    const { text } = this.settings;
    let y = top + extra.gap + lineHeight;
    this.text(ctx, extra.title, left, y, { size: text.small, color: text.muted });
    for (const { name, lines } of extras) {
      y += extra.gap + lineHeight;
      this.text(ctx, name, left, y, { size: text.body, bold: true, color: text.accent });
      for (const line of lines) {
        y += lineHeight;
        this.text(ctx, line, left, y, { size: text.small });
      }
    }
  }
}
