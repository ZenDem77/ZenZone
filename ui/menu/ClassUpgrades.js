import { CLASS_SELECT_TEXT } from '../../data/menuText.js';
import { CLASS_VIEW } from '../../data/menuScreens.js';
import { ClassLook } from '../../render/ClassLook.js';
import { ClassSystem } from '../../systems/ClassSystem.js';
import { TouchTargets } from '../../systems/TouchTargets.js';
import { TutorialText } from '../../tutorial/TutorialText.js';
import { PanelTab } from '../character/PanelTab.js';
import { TextFit } from '../TextFit.js';
import { ThemePanel } from '../ThemePanel.js';
import { UiSounds } from '../UiSounds.js';
import { ClassFigure } from './ClassFigure.js';

export class ClassUpgrades extends PanelTab {
  constructor() {
    super({ id: 'upgrades' });
    this.time = 0;
    this.onOpen();
  }

  get page() {
    return CLASS_VIEW.upgrades;
  }

  onOpen() {
    this.picked = null;
    this.hovered = null;
  }

  previewId() {
    return this.picked;
  }

  isHovering() {
    return this.hovered !== null;
  }

  static isSingle({ paths }) {
    return paths.length === 1;
  }

  columns(rect, classDef) {
    const shares = this.page.columns[ClassUpgrades.isSingle(classDef) ? 'single' : 'double'];
    let x = rect.x;
    return shares.map((share) => {
      const column = { x, width: rect.width * share };
      x += column.width;
      return column;
    });
  }

  nodes(rect, classDef) {
    const { block, double, single, twin, reach } = this.page;
    const alone = ClassUpgrades.isSingle(classDef);
    const size = alone ? single : double;
    const columns = this.columns(rect, classDef);
    return classDef.paths.flatMap((branch, row) => {
      const y = rect.y + (alone ? 0 : block.top + row * block.height) + size.y;
      return ClassSystem.branchStages(branch).map((stage, step) => {
        const tier = Math.min(step, columns.length - 1);
        const { x: left, width } = columns[tier];
        const place = tier === columns.length - 1 && branch.finals.length > 1 ? branch.finals.indexOf(stage) : null;
        if (place === null) return { stage, branch, tier, twin: false, x: left + width / 2, y, stem: y, radius: size.radius, column: { left, width }, rect: { x: left, y: y - size.radius - reach, width, height: size.radius * 2 + reach + size.below } };
        const middle = y + (place * 2 - 1) * twin.spread;
        return { stage, branch, tier, twin: true, x: left + twin.x, y: middle, stem: y, radius: twin.radius, column: { left, width }, rect: { x: left, y: middle - twin.spread, width, height: twin.spread * 2 } };
      });
    });
  }

  update(input, rect, { classDef }, realDt) {
    this.time += realDt;
    const over = this.nodes(rect, classDef).find((node) => TouchTargets.holding(node.rect, input.mouse)) ?? null;
    this.hovered = over?.stage.id ?? null;
    if (!over) return;
    UiSounds.hover(`look-${this.hovered}`);
    if (!input.wasPressed('Mouse0')) return;
    this.picked = this.picked === this.hovered ? null : this.hovered;
    UiSounds.emit('uiTick');
  }

  render(ctx, rect, { classDef, state }) {
    const nodes = this.nodes(rect, classDef);
    this.columns(rect, classDef).forEach(({ x, width }, tier) => this.text(ctx, ClassFigure.levelText(tier), x + width / 2, rect.y + this.page.levelY, { size: this.words.small, color: this.words.muted, align: 'center' }));
    if (ClassUpgrades.isSingle(classDef)) this.renderStrengths(ctx, rect, classDef, state);
    else classDef.paths.forEach(({ focus }, row) => this.renderFocus(ctx, rect, focus, row, state));
    this.renderLinks(ctx, nodes);
    nodes.forEach((node) => this.renderNode(ctx, node, classDef));
  }

  renderFocus(ctx, rect, { role, text }, row, state) {
    const { top, height, roleY, textY, line } = this.page.block;
    const { words } = this;
    const y = rect.y + top + row * height;
    ctx.fillStyle = words.accent;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    TextFit.fillLine(ctx, this.pick(role, state), rect.x, y + roleY, rect.width, words.heading, { bold: true, family: this.font });
    this.wrap(ctx, this.pick(text, state), rect.width, words.small).forEach((value, index) => this.text(ctx, value, rect.x, y + textY + index * line, { size: words.small }));
  }

  renderStrengths(ctx, rect, classDef, state) {
    const { titleY, y, row, gem, indent } = this.page.strengths;
    const { words } = this;
    const values = TutorialText.values(classDef);
    this.text(ctx, this.pick(CLASS_SELECT_TEXT.strengths, state), rect.x, rect.y + titleY, { size: words.heading, bold: true, color: words.accent });
    classDef.focus.strengths.forEach((text, index) => {
      const middle = rect.y + y + index * row;
      ctx.fillStyle = words.accent;
      ThemePanel.gem(ctx, rect.x + gem, middle, gem);
      ctx.fillStyle = words.color;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      TextFit.fillLine(ctx, this.pick(text, state, values), rect.x + indent, middle, rect.width - indent, words.body, { family: this.font });
    });
  }

  renderLinks(ctx, nodes) {
    const { width, color, opacity } = this.page.link;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.globalAlpha *= opacity;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    nodes.filter(({ tier }) => tier > 0).forEach((node) => {
      const before = nodes.find(({ branch, tier }) => branch === node.branch && tier === node.tier - 1);
      const start = before.x + before.radius;
      const end = node.x - node.radius;
      ctx.beginPath();
      ctx.moveTo(start, before.y);
      if (node.twin) ctx.bezierCurveTo((start + end) / 2, before.y, (start + end) / 2, node.y, end, node.y);
      else ctx.lineTo(end, node.y);
      ctx.stroke();
    });
    ctx.restore();
  }

  renderNode(ctx, node, classDef) {
    const { double, single, twin, nameGap, node: colors } = this.page;
    const { stage, x, y, radius, column } = node;
    const size = ClassUpgrades.isSingle(classDef) ? single : double;
    const chosen = this.picked === stage.id;
    const lit = chosen || this.hovered === stage.id;
    TouchTargets.add(node.rect);
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = chosen ? colors.chosenFill : colors.fill;
    ctx.fill();
    ctx.strokeStyle = lit ? colors.chosen : colors.edge;
    ctx.lineWidth = chosen ? colors.chosenLine : colors.line;
    ctx.stroke();
    ClassLook.renderIcon(ctx, classDef, [stage.id], x, y + (node.twin ? 0 : size.lift), node.twin ? twin.look : size.look, lit ? this.time : 0);
    ctx.fillStyle = lit ? colors.chosen : this.words.color;
    ctx.textAlign = node.twin ? 'left' : 'center';
    ctx.textBaseline = node.twin ? 'middle' : 'alphabetic';
    const left = x + radius + twin.gap;
    if (node.twin) TextFit.fillLine(ctx, stage.name, left, y + 1, column.left + column.width - left, size.nameSize, { bold: true, family: this.font });
    else if (size.nameLine) {
      ctx.font = TextFit.font(size.nameSize, { bold: true, family: this.font });
      TextFit.lines(ctx, stage.name, column.width - nameGap).forEach((line, index) => ctx.fillText(line, x, y + radius + size.name + index * size.nameLine));
    } else TextFit.fillLine(ctx, stage.name, x, y + radius + size.name, column.width - nameGap, size.nameSize, { bold: true, family: this.font });
    ctx.restore();
  }
}
