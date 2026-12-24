import { CONFIG } from '../data/config.js';
import { CLASS_SELECT_TEXT } from '../data/menuText.js';
import { ClassLook } from '../render/ClassLook.js';
import { ClassSystem } from '../systems/ClassSystem.js';
import { StatSystem } from '../systems/StatSystem.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { TextFit } from './TextFit.js';
import { ThemePanel } from './ThemePanel.js';
import { UiSounds } from './UiSounds.js';

export class ClassCard {
  constructor(classDef, x, y, width, height) {
    Object.assign(this, { classDef, x, y, width, height });
    this.puppet = new classDef.entity(classDef, 0, 0);
    this.puppet.aimAngle = CONFIG.characterScreen.portrait.restAngle[classDef.id];
    this.values = TutorialText.values(classDef);
    this.time = 0;
    this.hover = 0;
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
    if (this.contains(mouse)) UiSounds.hover(`class-${this.classDef.id}`);
    ctx.save();
    ctx.translate(this.x, this.y - lift * this.hover);
    ThemePanel.board(ctx, 0, 0, this.width, this.height);
    this.renderHover(ctx);
    this.renderArt(ctx, art);
    ctx.textBaseline = 'middle';
    this.renderIntro(ctx, simple);
    this.renderStats(ctx);
    this.renderPaths(ctx, simple);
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
    TextFit.fillBlock(ctx, TutorialText.pick(focus.text, simple), intro.x, intro.textY, width, intro.textHeight, intro.textSize);
    ctx.fillStyle = theme.textMuted;
    [
      `${weapon} · ${range} range`,
      `Space: ${spaceSkill.name} (${spaceSkill.description.toLowerCase()})`,
    ].forEach((line, index) => TextFit.fillLine(ctx, line, intro.x, intro.rows[index], width, intro.rowSize));
  }

  renderStats(ctx) {
    const { theme } = CONFIG;
    const { margin, stats } = this.settings;
    const width = (this.width - margin * 2 - stats.columnGap * (stats.columns - 1)) / stats.columns;
    const rows = Math.ceil(CONFIG.stats.length / stats.columns);
    ctx.font = `${stats.size}px ${theme.font}`;
    CONFIG.stats.forEach((stat, index) => {
      const x = margin + Math.floor(index / rows) * (width + stats.columnGap);
      const y = stats.y + (index % rows) * stats.rowHeight;
      ctx.fillStyle = theme.textMuted;
      ctx.textAlign = 'left';
      ctx.fillText(stat.label, x, y);
      ctx.fillStyle = theme.text;
      ctx.textAlign = 'right';
      ctx.fillText(StatSystem.format(stat.key, StatSystem.levelValue(this.classDef, stat.key, 1)), x + width, y);
    });
  }

  renderPaths(ctx, simple) {
    const { theme } = CONFIG;
    const { paths } = this.settings;
    ctx.textAlign = 'center';
    ctx.fillStyle = theme.textMuted;
    ctx.font = `italic ${paths.labelSize}px ${theme.font}`;
    ctx.fillText(TutorialText.pick(CLASS_SELECT_TEXT.paths, simple, this.values), this.width / 2, paths.labelY);
    this.classDef.paths.forEach((path, index) => this.renderPath(ctx, path, paths.y + index * paths.rowHeight, simple));
  }

  renderPath(ctx, path, y, simple) {
    const { theme } = CONFIG;
    const { margin, paths } = this.settings;
    const width = this.width - margin * 2;
    ctx.textAlign = 'left';
    ctx.fillStyle = this.settings.roleColor;
    TextFit.fillLine(ctx, TutorialText.pick(path.focus.role, simple), margin, y, width, paths.roleSize, { bold: true });
    this.renderChain(ctx, path, y + paths.chainY, width);
    ctx.fillStyle = theme.text;
    TextFit.fillBlock(ctx, TutorialText.pick(path.focus.text, simple), margin, y + paths.textY, width, paths.textHeight, paths.textSize);
  }

  renderChain(ctx, path, y, width) {
    const { margin, paths } = this.settings;
    const steps = [path, path.next, path.final];
    const column = width / steps.length;
    steps.forEach((step, index) => {
      const room = column - paths.nameX - (step === path.final ? 0 : paths.arrowRoom);
      const x = margin + index * column;
      const build = ClassSystem.fullPath(path, index + 1);
      if (index > 0) this.renderArrow(ctx, x + paths.arrowX, y);
      ClassLook.renderIcon(ctx, this.classDef, build, x + paths.iconX, y, paths.radius, this.time);
      ctx.textAlign = 'left';
      ctx.fillStyle = CONFIG.theme.text;
      TextFit.fillLine(ctx, step.name, x + paths.nameX, y, room, paths.nameSize, { bold: true });
    });
  }

  renderArrow(ctx, x, y) {
    const { size, width } = this.settings.paths.arrow;
    ctx.strokeStyle = CONFIG.theme.textMuted;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x - size / 2, y - size);
    ctx.lineTo(x + size / 2, y);
    ctx.lineTo(x - size / 2, y + size);
    ctx.stroke();
  }
}
