import { CHARACTER_TEXT } from '../../data/characterText.js';
import { CONFIG } from '../../data/config.js';
import { UPGRADE_CRYSTAL } from '../../data/items.js';
import { ClassLook } from '../../render/ClassLook.js';
import { ClassGains } from '../../systems/ClassGains.js';
import { ClassSystem } from '../../systems/ClassSystem.js';
import { TouchTargets } from '../../systems/TouchTargets.js';
import { TutorialText } from '../../tutorial/TutorialText.js';
import { TextFit } from '../TextFit.js';
import { UiSounds } from '../UiSounds.js';
import { PanelTab } from './PanelTab.js';
import { PathText } from './PathText.js';

const MINOR = 'minor';

export class ClassTab extends PanelTab {
  constructor(definition) {
    super(definition);
    this.selected = null;
    this.confirming = false;
    this.hovered = null;
    this.picked = null;
    this.part = 0;
    this.overTab = -1;
    this.pointing = false;
    this.hoverAge = 0;
    this.time = 0;
    this.upgradeButton = null;
  }

  previewId() {
    return (this.hovered ?? this.picked)?.stage?.id ?? null;
  }

  get page() {
    return this.view.classes;
  }

  get panelWidth() {
    return this.page.width;
  }

  onOpen({ player }) {
    this.confirming = false;
    this.hovered = null;
    this.picked = null;
    this.part = 0;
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

  nodes(rect, player) {
    const { node, point, row } = this.page;
    const single = this.isSingle(player);
    const column = rect.width / ClassSystem.finalStage;
    return player.classDef.paths.flatMap((branch, index) => {
      const y = rect.y + (single ? row.single : row.top + index * row.height);
      const middle = (tier) => rect.x + column * (tier + 0.5);
      const looks = ClassSystem.branchStages(branch).map((stage, step) => {
        const tier = Math.min(step, ClassSystem.finalStage - 1);
        const twin = tier === ClassSystem.finalStage - 1 && branch.finals.length > 1 ? branch.finals.indexOf(stage) : null;
        if (twin === null) return { key: stage.id, branch, tier, stage, twin, x: middle(tier), y, stem: y, radius: node.radius };
        return { key: stage.id, branch, tier, stage, twin, x: rect.x + column * tier + node.twin.radius * 1.6, y: y + node.twin.drop + (twin * 2 - 1) * node.twin.spread, stem: y, radius: node.twin.radius };
      });
      const points = branch.minors.map((minor, rank) => {
        const group = branch.minors.filter(({ after }) => after === minor.after);
        const offset = (group.indexOf(minor) - (group.length - 1) / 2) * point.spacing;
        const room = branch.finals.length > 1 && minor.after === ClassSystem.finalStage - 1 ? node.twin.room : 0;
        return { key: `${branch.id}-${rank}`, branch, minor, rank, x: middle(minor.after - 0.5) + offset - room, y, radius: point.radius };
      });
      return [...looks, ...points];
    });
  }

  reach({ minor, twin, radius }) {
    if (minor) return this.page.point.reach;
    return twin === null ? radius : this.page.node.twin.reach;
  }

  nodeAt(mouse, rect, player) {
    const distance = (node) => Math.hypot(mouse.x - node.x, mouse.y - node.y);
    return this.nodes(rect, player).filter((node) => distance(node) <= this.reach(node)).sort((a, b) => distance(a) - distance(b))[0] ?? null;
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
    const text = this.words;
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
    const { height } = this.buttonLook;
    const name = this.targetName(player);
    const action = this.selected === MINOR ? 'Learn' : this.isSwitching(player) ? 'Switch to' : 'Become';
    this.upgradeButton = this.button({
      x: rect.x,
      y: rect.y + rect.height - height,
      width: rect.width,
      height,
      label: name ? `${this.confirming ? 'Confirm: ' : ''}${action} ${name}` : this.isSingle(player) ? 'Path complete' : 'Choose a path',
      enabled: name !== null && !lock,
      sound: null,
    });
  }

  detailRect(rect, player) {
    const { node, row, detail, status } = this.page;
    const single = this.isSingle(player);
    const last = single ? row.single + node.note : row.top + row.height * (player.classDef.paths.length - 1);
    const y = rect.y + last + node.radius + node.name + detail.gap;
    return { x: rect.x, y, width: rect.width, height: rect.y + rect.height - this.buttonLook.height - status * 2 - this.words.small - y };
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
    const parts = this.partsFor(this.shown(this.nodes(rect, player), player), player);
    this.overTab = over ? -1 : this.tabRects(this.detailRect(rect, player), parts.length).findIndex((tab) => TouchTargets.holding(tab, input.mouse));
    const more = this.overTab >= 0;
    if (more) UiSounds.hover(`class-tab-${this.overTab}`);
    this.pointing = over !== null || more;
    if (input.wasPressed('Mouse0') && over) this.choose(over, player);
    else if (input.wasPressed('Mouse0') && more) this.showPart(this.overTab);
    else if (this.upgradeButton.isClicked(input)) this.press(player, state);
  }

  showPart(index) {
    if (index !== this.part) UiSounds.emit('uiTick');
    this.part = index;
  }

  shownPart() {
    return this.hovered && this.hovered.key !== this.picked?.key ? 0 : this.part;
  }

  tabRects(rect, count) {
    if (count < 2) return [];
    const { height, gap, inset, most } = this.page.tabs;
    const width = Math.min(most, (rect.width - inset * 2 - gap * (count - 1)) / count);
    return Array.from({ length: count }, (_, index) => ({ x: rect.x + inset + index * (width + gap), y: rect.y + rect.height - inset - height, width, height }));
  }

  lineStep(rect, parts, lines) {
    const { padding, text, line, below } = this.page.detail;
    const end = this.tabRects(rect, parts)[0]?.y ?? rect.y + rect.height;
    return Math.min(line, (end - below - rect.y - padding - text) / Math.max(1, lines - 1));
  }

  choose(node, player) {
    const choice = this.choiceFor(player, node);
    const changed = this.picked?.key !== node.key || (choice && choice !== this.selected);
    if (changed) UiSounds.emit('uiTick');
    if (this.picked?.key !== node.key) this.part = 0;
    this.picked = node;
    if (!choice || choice === this.selected) return;
    this.selected = choice;
    this.confirming = false;
  }

  press(player, state) {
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
    this.picked = null;
    this.part = 0;
    state.sound('minorUpgrade');
    state.saveProgress();
  }

  upgrade(player, state) {
    this.confirming = false;
    if (!ClassSystem.upgrade(player, this.selected, state, state.game.clock)) {
      UiSounds.emit('uiFail');
      return;
    }
    player.scroll?.unlock(player);
    this.selected = this.defaultChoice(player);
    this.picked = null;
    this.part = 0;
    state.sound('classUpgrade');
    state.saveProgress();
  }

  isHovering(mouse) {
    return this.pointing || Boolean(this.upgradeButton?.isHovered(mouse));
  }

  render(ctx, rect, { player, state, mouse }) {
    const text = this.words;
    this.heading(ctx, rect, this.label, player.className);
    const nodes = this.nodes(rect, player);
    nodes.forEach((node) => TouchTargets.circle(node.x, node.y, this.reach(node)));
    this.renderLinks(ctx, nodes, player);
    nodes.forEach((node) => (node.minor ? this.renderPoint(ctx, node, player) : this.renderLook(ctx, node, player, rect)));
    const lock = this.lockFor(player, state);
    this.buildButton(rect, player, lock);
    this.renderDetails(ctx, this.detailRect(rect, player), this.shown(nodes, player), player, state);
    const status = this.status(player, lock);
    ctx.fillStyle = status.color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    TextFit.fillLine(ctx, status.label, rect.x + rect.width / 2, this.upgradeButton.y - this.page.status, rect.width, text.small, { family: this.font });
    this.upgradeButton.render(ctx, mouse);
  }

  shown(nodes, player) {
    return this.hovered ?? this.picked ?? this.resting(nodes, player);
  }

  resting(nodes, player) {
    const chosen = nodes.find((node) => this.isChosen(player, node)) ?? nodes.filter((node) => node.stage && this.owns(player, node)).at(-1);
    return chosen ?? (this.isSingle(player) ? nodes[0] : null);
  }

  renderLinks(ctx, nodes, player) {
    const { link, owned } = this.page;
    ctx.save();
    const opacity = ctx.globalAlpha;
    ctx.lineWidth = link.width;
    ctx.lineCap = 'round';
    const draw = (lit, trace) => {
      ctx.strokeStyle = lit ? owned.color : this.words.color;
      ctx.globalAlpha = lit ? opacity : opacity * link.opacity;
      ctx.beginPath();
      trace();
      ctx.stroke();
    };
    for (const look of nodes.filter(({ stage, tier }) => stage && tier > 0)) {
      const before = nodes.find((node) => node.stage && node.branch === look.branch && node.tier === look.tier - 1);
      const start = before.x + before.radius;
      const end = look.x - look.radius;
      const learned = nodes.filter((node) => node.minor?.after === look.tier && node.branch === look.branch && this.owns(player, node));
      const split = nodes.filter((node) => node.minor?.after === look.tier && node.branch === look.branch).at(-1)?.x ?? start;
      const trace = () => {
        ctx.moveTo(start, before.y);
        ctx.lineTo(split, before.y);
        if (look.twin === null) ctx.lineTo(end, look.y);
        else ctx.bezierCurveTo((split + end) / 2, before.y, (split + end) / 2, look.y, end, look.y);
      };
      draw(false, trace);
      if (this.owns(player, look)) draw(true, trace);
      else if (learned.length > 0 && !look.twin) draw(true, () => {
        ctx.moveTo(start, before.y);
        ctx.lineTo(learned.at(-1).x, before.y);
      });
    }
    ctx.restore();
  }

  renderLook(ctx, look, player, rect) {
    const { node, owned: gold, chosen: brown, locked } = this.page;
    const { card } = this.settings;
    const text = this.words;
    const { stage, tier, twin, x, y, radius } = look;
    const owned = this.owns(player, look);
    const chosen = this.isChosen(player, look) || this.picked?.key === look.key;
    const open = owned || this.choiceFor(player, look) !== null;
    const hovered = this.hovered?.key === look.key;
    const scale = hovered ? 1 + (node.hover - 1) * Math.min(1, this.hoverAge / node.hoverTime) : 1;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fillStyle = owned ? gold.fill : card.background;
    ctx.fill();
    if (!open && !hovered) ctx.globalAlpha *= locked;
    ctx.strokeStyle = owned ? gold.color : chosen || hovered ? brown : card.outlineColor;
    ctx.lineWidth = owned || chosen ? node.chosen : node.outline;
    ctx.stroke();
    const { look: icon, lift } = this.isSingle(player) ? node.tall : { look: twin === null ? node.looks[tier] : node.twin.look, lift: 0 };
    ClassLook.renderIcon(ctx, player.classDef, [stage.id], 0, 0, icon, owned || hovered || chosen ? this.time : 0, lift);
    ctx.restore();
    const column = rect.width / ClassSystem.finalStage;
    ctx.save();
    if (!open && !hovered && !chosen) ctx.globalAlpha *= locked + (1 - locked) / 2;
    ctx.fillStyle = text.color;
    ctx.textBaseline = twin === null ? 'alphabetic' : 'middle';
    ctx.textAlign = twin === null ? 'center' : 'left';
    if (twin === null) TextFit.fillLine(ctx, stage.name, x, y + radius + node.name, column - 12, node.nameSize, { bold: true, family: this.font });
    else TextFit.fillLine(ctx, stage.name, x + radius + node.twin.nameGap, y + 1, rect.x + rect.width - x - radius - node.twin.nameGap, node.nameSize, { bold: true, family: this.font });
    if (this.isSingle(player)) this.text(ctx, this.stageNote(look, owned), x, y + radius + node.name + node.note, { size: text.small, color: owned ? text.good : text.muted, align: 'center' });
    ctx.restore();
  }

  renderPoint(ctx, node, player) {
    const { point, owned: gold, chosen } = this.page;
    const { book } = this.settings;
    const owned = this.owns(player, node);
    const next = this.choiceFor(player, node) !== null;
    const lit = this.hovered?.key === node.key || this.picked?.key === node.key;
    ctx.save();
    ctx.translate(node.x, node.y);
    if (next || lit) {
      const wave = next ? 0.5 + 0.5 * Math.sin(this.time * point.halo.rate * Math.PI * 2) : 1;
      ctx.save();
      ctx.globalAlpha *= point.halo.opacity * (0.4 + 0.6 * wave);
      ctx.fillStyle = gold.color;
      ctx.beginPath();
      ctx.arc(0, 0, point.halo.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(0, 0, node.radius, 0, Math.PI * 2);
    ctx.fillStyle = owned ? gold.color : book.page.center;
    ctx.fill();
    ctx.strokeStyle = owned ? gold.color : this.isChosen(player, node) || lit ? chosen : this.words.muted;
    ctx.lineWidth = point.outline;
    ctx.stroke();
    ctx.restore();
  }

  stageNote({ tier }, owned) {
    const { levels, final } = CONFIG.classUpgrades;
    const level = levels[tier] ?? final?.level;
    return owned ? 'Yours' : level ? `Level ${level}` : 'Final class';
  }

  gains({ branch, stage }, player, owned, simple) {
    const { skill, ultimate } = CONFIG.skillCluster.icons;
    const keys = { skillKey: skill.key, ultimateKey: ultimate.key };
    return ClassGains.of(branch, stage, owned ? player.minorRank : 0).map(({ slot, ability }) => ({
      kind: ability.label ?? TutorialText.pick(CHARACTER_TEXT.classes.kinds[slot], simple, keys),
      name: ability.name,
      cooldown: ability.cooldown,
      text: PathText.explain(ability, player.classDef, simple),
    }));
  }

  pointDetails({ branch, minor }, player, owned, simple) {
    return {
      kind: 'Minor upgrade',
      name: { passive: branch.passive.name, heavy: 'Heavy attack', skill: branch.next.skill.name }[minor.target],
      text: PathText.minor(minor, branch, player.classDef, simple),
    };
  }

  partsFor(node, player, simple = false) {
    if (!node) return [];
    const owned = this.owns(player, node);
    return node.minor ? [this.pointDetails(node, player, owned, simple)] : this.gains(node, player, owned, simple);
  }

  renderDetails(ctx, rect, node, player, state) {
    const { padding, title: titleY, name, text: textY, line } = this.page.detail;
    const text = this.words;
    const { simpleMode } = state.game.tutorialProgress;
    const left = rect.x + padding;
    const right = rect.x + rect.width - padding;
    const width = right - left;
    this.plate(ctx, rect);
    if (!node) {
      this.wrap(ctx, this.pick(CHARACTER_TEXT.classes.pick, state), width).forEach((value, index) => this.text(ctx, value, left, rect.y + padding + titleY + index * line, { color: text.muted }));
      return;
    }
    const owned = this.owns(player, node);
    const title = node.minor ? node.minor.name : node.stage.name;
    const note = !node.minor ? this.stageNote(node, owned) : owned ? 'Learned' : `Level ${node.minor.level}`;
    const parts = this.partsFor(node, player, simpleMode);
    const shown = this.shownPart();
    const part = parts[shown];
    const side = [part.kind, part.cooldown ? `${part.cooldown}s cooldown` : null].filter(Boolean).join(' · ');
    const top = rect.y + padding;
    this.text(ctx, title, left, top + titleY * 0.8, { size: text.heading, bold: true });
    this.text(ctx, note, right, top + titleY * 0.8, { size: text.small, bold: owned, color: owned ? text.good : text.muted, align: 'right' });
    this.text(ctx, side, right, top + name, { size: text.small, color: text.muted, align: 'right' });
    ctx.fillStyle = text.accent;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    TextFit.fillLine(ctx, part.name, left, top + name, width - this.measure(side, text.small, false) - padding, text.body, { bold: true, family: this.font });
    const lines = this.wrap(ctx, part.text, width, text.small);
    const step = this.lineStep(rect, parts.length, lines.length);
    lines.forEach((value, index) => this.text(ctx, value, left, top + textY + index * step, { size: text.small }));
    this.tabRects(rect, parts.length).forEach((tab, index) => this.renderTab(ctx, tab, parts[index].name, index === shown, index === this.overTab));
  }

  renderTab(ctx, rect, name, active, hovered) {
    const { radius, padding, line, fill, chosen, edge, ring, color, active: ink } = this.page.tabs;
    TouchTargets.add(rect);
    this.plate(ctx, rect, { fill: active ? chosen : fill, edge: active || hovered ? ring : edge, line: active || hovered ? line + 1 : line, faint: false, radius });
    ctx.fillStyle = active ? ink : color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    TextFit.fillLine(ctx, name, rect.x + rect.width / 2, rect.y + rect.height / 2 + 1, rect.width - padding * 2, this.words.small, { bold: true, family: this.font });
    ctx.textBaseline = 'alphabetic';
  }
}
