import { CONFIG } from '../data/config.js';
import { CLASS_SELECT_TEXT } from '../data/menuText.js';
import { ClassLook } from '../render/ClassLook.js';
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
    const { theme } = CONFIG;
    const { art, name, detail, lift } = this.settings;
    const { classDef } = this;
    const centerX = this.width / 2;
    if (this.contains(mouse)) UiSounds.hover(`class-${classDef.id}`);
    ctx.save();
    ctx.translate(this.x, this.y - lift * this.hover);
    ThemePanel.board(ctx, 0, 0, this.width, this.height);
    this.renderHover(ctx);
    this.renderArt(ctx, centerX, art);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = theme.text;
    ctx.font = `bold ${name.size}px ${theme.font}`;
    ctx.fillText(classDef.name, centerX, name.y);
    ctx.fillStyle = theme.textMuted;
    [`${classDef.weapon} · ${classDef.range} range`, `Space: ${classDef.spaceSkill.name} (${classDef.spaceSkill.description.toLowerCase()})`].forEach((line, index) => {
      TextFit.fillLine(ctx, line, centerX, detail.rows[index], this.width - 40, detail.size);
    });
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

  renderArt(ctx, centerX, { y, scale, clip }) {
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
    ctx.ellipse(centerX, y + drop, drop * 2.2, drop * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.translate(centerX, y);
    ctx.scale(scale, scale);
    this.puppet.render(ctx, this.time);
    ctx.restore();
  }

  renderStats(ctx) {
    const { theme } = CONFIG;
    const { stats } = this.settings;
    let { y } = stats;
    ctx.font = `${stats.size}px ${theme.font}`;
    for (const stat of CONFIG.stats) {
      ctx.fillStyle = theme.textMuted;
      ctx.textAlign = 'left';
      ctx.fillText(stat.label, stats.margin, y);
      ctx.fillStyle = theme.text;
      ctx.textAlign = 'right';
      ctx.fillText(StatSystem.format(stat.key, StatSystem.levelValue(this.classDef, stat.key, 1)), this.width - stats.margin, y);
      y += stats.rowHeight;
    }
  }

  renderPaths(ctx, simple) {
    const { theme } = CONFIG;
    const { paths } = this.settings;
    const centerX = this.width / 2;
    ctx.textAlign = 'center';
    ctx.fillStyle = theme.textMuted;
    ctx.font = `italic ${paths.labelSize}px ${theme.font}`;
    ctx.fillText(TutorialText.pick(CLASS_SELECT_TEXT.paths, simple), centerX, paths.labelY);
    this.classDef.paths.forEach((path, index) => {
      const x = centerX + (index - (this.classDef.paths.length - 1) / 2) * paths.spread * 2;
      ClassLook.renderIcon(ctx, this.classDef, [path.id], x - paths.spread / 2 - paths.gap / 2, paths.y, paths.radius, this.time);
      ctx.textAlign = 'left';
      ctx.fillStyle = theme.text;
      TextFit.fillLine(ctx, path.name, x - paths.spread / 2 + paths.gap / 2, paths.y, paths.spread, paths.size, { bold: true });
    });
  }
}
