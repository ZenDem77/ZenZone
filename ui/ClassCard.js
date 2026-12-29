import { CONFIG } from '../data/config.js';
import { CLASS_SELECT_TEXT } from '../data/menuText.js';
import { ClassLook } from '../render/ClassLook.js';
import { ClassSystem } from '../systems/ClassSystem.js';
import { StatSystem } from '../systems/StatSystem.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { TextFit } from './TextFit.js';
import { ThemePanel } from './ThemePanel.js';
import { SpeedWords } from './SpeedWords.js';
import { UiSounds } from './UiSounds.js';
import { TouchTargets } from '../systems/TouchTargets.js';

export class ClassCard {
  constructor(classDef, x, y, width, height) {
    Object.assign(this, { classDef, x, y, width, height });
    this.puppet = this.createPuppet();
    this.values = TutorialText.values(classDef);
    this.time = 0;
    this.hover = 0;
  }

  createPuppet() {
    const { classDef } = this;
    const puppet = new classDef.entity(classDef, 0, 0);
    puppet.aimAngle = CONFIG.characterScreen.portrait.restAngle[classDef.id];
    return puppet;
  }

  get settings() {
    return CONFIG.menus.classCard;
  }

  contains(point) {
    return point.x >= this.x && point.x <= this.x + this.width && point.y >= this.y && point.y <= this.y + this.height;
  }

  isClicked(input) {
    return input.wasPressed('Mouse0') !== null && this.contains(input.mouse);
  }

  update(realDt, mouse) {
    const { hoverTime } = this.settings;
    const inside = this.contains(mouse);
    this.time += realDt;
    this.hover = Math.max(0, Math.min(1, this.hover + (inside ? realDt : -realDt) / hoverTime));
  }

  render(ctx, mouse, simple) {
    const { art, lift } = this.settings;
    TouchTargets.add(this);
    if (this.contains(mouse)) UiSounds.hover(`class-${this.classDef.id}`);
    ctx.save();
    ctx.translate(this.x, this.y - lift * this.hover);
    ThemePanel.board(ctx, 0, 0, this.width, this.height);
    this.renderHover(ctx);
    this.renderArt(ctx, { ...art, ...art.long[this.classDef.id] });
    ctx.textBaseline = 'middle';
    this.renderIntro(ctx, simple);
    this.renderStats(ctx, simple);
    this.renderPaths(ctx, simple);
    this.renderStrengths(ctx, simple);
    ctx.restore();
  }

  renderHover(ctx) {
    if (this.hover <= 0) return;
    ctx.save();
    ctx.globalAlpha *= this.hover;
    ctx.strokeStyle = CONFIG.theme.accent;
    ctx.lineWidth = 3;
    ctx.strokeRect(9, 9, this.width - 18, this.height - 18);
    ctx.restore();
  }

  renderArt(ctx, { x, y, scale, clip }) {
    const { grass } = CONFIG.characterScreen.portrait;
    const drop = this.puppet.radius * scale;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, this.width, clip);
    ctx.clip();
    ctx.save();
    ctx.globalAlpha *= grass.opacity;
    ctx.fillStyle = grass.color;
    ctx.beginPath();
    ctx.ellipse(x, y + drop, drop * 2.2, drop * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    this.puppet.render(ctx, this.time);
    ctx.restore();
  }

  renderIntro(ctx, simple) {
    const { theme } = CONFIG;
    const { margin, intro } = this.settings;
    const { classDef } = this;
    const { name, weapon, range, spaceSkill, focus } = classDef;
    const width = this.width - intro.x - margin;
    ctx.textAlign = 'left';
    ctx.fillStyle = theme.text;
    TextFit.fillLine(ctx, name, intro.x, intro.nameY, width, intro.nameSize, { bold: true });
    ctx.fillStyle = this.settings.roleColor;
    TextFit.fillLine(ctx, TutorialText.pick(focus.role, simple), intro.x, intro.roleY, width, intro.roleSize, { bold: true });
    ctx.fillStyle = theme.text;
    TextFit.fillBlock(ctx, TutorialText.pick(focus.text, simple), margin, intro.textY, this.width - margin * 2, intro.textHeight, intro.textSize);
    ctx.fillStyle = theme.textMuted;
    [
      `${weapon} · ${range} range`,
      TutorialText.pick(CLASS_SELECT_TEXT.defense, simple, { skill: spaceSkill.name }),
      spaceSkill.description,
    ].forEach((line, index) => TextFit.fillLine(ctx, line, intro.x, intro.rows[index], width, intro.rowSize));
  }

  statText(key, simple) {
    const value = StatSystem.levelValue(this.classDef, key, 1);
    return SpeedWords.pick(key, value, simple) ?? StatSystem.format(key, value);
  }

  renderStats(ctx, simple) {
    const { theme } = CONFIG;
    const { margin, stats } = this.settings;
    const room = this.width - margin * 2 - stats.columnGap * (stats.columns.length - 1);
    const rows = Math.ceil(stats.order.length / stats.columns.length);
    ctx.font = `${stats.size}px ${theme.font}`;
    stats.order.forEach((key, index) => {
      const { label } = CONFIG.stats.find((stat) => stat.key === key);
      const column = Math.floor(index / rows);
      const width = room * stats.columns[column];
      const x = margin + stats.columns.slice(0, column).reduce((sum, share) => sum + room * share + stats.columnGap, 0);
      const y = stats.y + (index % rows) * stats.rowHeight;
      ctx.fillStyle = theme.textMuted;
      ctx.textAlign = 'left';
      ctx.fillText(label, x, y);
      ctx.fillStyle = theme.text;
      ctx.textAlign = 'right';
      ctx.fillText(this.statText(key, simple), x + width, y);
    });
  }

  renderPaths(ctx, simple) {
    const { theme } = CONFIG;
    const { paths } = this.settings;
    ctx.textAlign = 'center';
    ctx.fillStyle = theme.textMuted;
    ctx.font = `italic ${paths.labelSize}px ${theme.font}`;
    ctx.fillText(TutorialText.pick(CLASS_SELECT_TEXT.paths, simple, this.values), this.width / 2, paths.labelY);
    const layout = this.pathLayout();
    this.classDef.paths.forEach((path, index) => this.renderPath(ctx, path, layout.y + index * layout.rowHeight, simple, layout));
  }

  pathLayout() {
    const { paths } = this.settings;
    return this.classDef.paths.length > 1 ? paths : { ...paths, ...paths.single };
  }

  renderPath(ctx, path, y, simple, paths) {
    const { theme } = CONFIG;
    const { margin } = this.settings;
    const width = this.width - margin * 2;
    this.renderChain(ctx, path, y + paths.chainY, width, paths);
    if (!path.focus) return;
    ctx.textAlign = 'left';
    ctx.fillStyle = this.settings.roleColor;
    TextFit.fillLine(ctx, TutorialText.pick(path.focus.role, simple), margin, y, width, paths.roleSize, { bold: true });
    ctx.fillStyle = theme.text;
    TextFit.fillBlock(ctx, TutorialText.pick(path.focus.text, simple), margin, y + paths.textY, width, paths.textHeight, paths.textSize);
  }

  renderStrengths(ctx, simple) {
    const { strengths } = this.classDef.focus;
    if (!strengths) return;
    const { margin, roleColor, strengths: rows } = this.settings;
    const width = this.width - margin * 2;
    ctx.textAlign = 'left';
    ctx.fillStyle = roleColor;
    TextFit.fillLine(ctx, TutorialText.pick(CLASS_SELECT_TEXT.strengths, simple), margin, rows.labelY, width, rows.labelSize, { bold: true });
    strengths.forEach((text, index) => {
      const y = rows.y + index * rows.rowHeight;
      ctx.fillStyle = roleColor;
      ThemePanel.gem(ctx, margin + rows.gem, y, rows.gem);
      ctx.fillStyle = CONFIG.theme.text;
      TextFit.fillLine(ctx, TutorialText.pick(text, simple, this.values), margin + rows.indent, y, width - rows.indent, rows.size);
    });
  }

  renderChain(ctx, path, y, width, paths) {
    const { margin } = this.settings;
    const column = width / ClassSystem.finalStage;
    for (let length = 1; length <= ClassSystem.finalStage; length++) {
      const x = margin + (length - 1) * column;
      const builds = ClassSystem.fullPaths(path, length);
      if (length > 1) this.renderArrow(ctx, x, y + paths.arrowY, paths.arrow);
      if (builds.length > 1) this.renderFork(ctx, builds, x, y, column);
      else this.renderStep(ctx, builds[0], x + column / 2, y, column, paths);
    }
  }

  renderStep(ctx, build, x, y, column, paths) {
    this.renderLook(ctx, build, x, y, paths.radius);
    ctx.textAlign = 'center';
    ctx.fillStyle = CONFIG.theme.text;
    TextFit.fillLine(ctx, ClassSystem.nameFor(this.classDef, build), x, y + paths.nameY, column - paths.nameGap, paths.nameSize, { bold: true });
  }

  renderLook(ctx, build, x, y, radius) {
    ClassLook.renderIcon(ctx, this.classDef, build, x, y, radius, this.time);
  }

  renderFork(ctx, builds, x, y, column) {
    const { fork } = this.settings.paths;
    builds.forEach((build, index) => {
      const row = y + fork.y + (index - (builds.length - 1) / 2) * fork.spread * 2;
      this.renderLook(ctx, build, x + fork.iconX, row, fork.radius);
      ctx.textAlign = 'left';
      ctx.fillStyle = CONFIG.theme.text;
      TextFit.fillLine(ctx, ClassSystem.nameFor(this.classDef, build), x + fork.nameX, row, column - fork.nameX, fork.nameSize, { bold: true });
    });
  }

  renderArrow(ctx, x, y, { size, width }) {
    ctx.strokeStyle = CONFIG.theme.textMuted;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x - size / 2, y - size);
    ctx.lineTo(x + size / 2, y);
    ctx.lineTo(x - size / 2, y + size);
    ctx.stroke();
  }
}
