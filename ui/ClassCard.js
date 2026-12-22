import { CONFIG } from '../data/config.js';
import { StatSystem } from '../systems/StatSystem.js';
import { UiSounds } from './UiSounds.js';

export class ClassCard {
  constructor(classDef, x, y, width, height) {
    this.classDef = classDef;
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
  }

  contains(point) {
    return point.x >= this.x && point.x <= this.x + this.width
      && point.y >= this.y && point.y <= this.y + this.height;
  }

  isClicked(input) {
    return input.wasPressed('Mouse0') !== null && this.contains(input.mouse);
  }

  render(ctx, mouse) {
    const { theme } = CONFIG;
    const { card, classCard } = CONFIG.menus;
    const { icon, name, detail } = classCard;
    const { classDef } = this;
    const centerX = this.x + this.width / 2;
    const hovered = this.contains(mouse);
    if (hovered) UiSounds.hover(`class-${classDef.id}`);

    ctx.fillStyle = hovered ? theme.panelHover : theme.panel;
    ctx.strokeStyle = hovered ? classDef.color : theme.outline;
    ctx.lineWidth = card.outlineWidth;
    ctx.beginPath();
    ctx.roundRect(this.x, this.y, this.width, this.height, card.cornerRadius);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = classDef.color;
    ctx.strokeStyle = theme.outline;
    ctx.beginPath();
    ctx.arc(centerX, this.y + icon.y, icon.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = theme.text;
    ctx.font = `bold ${name.size}px ${theme.font}`;
    ctx.fillText(classDef.name, centerX, this.y + name.y);

    ctx.fillStyle = theme.textMuted;
    ctx.font = `${detail.size}px ${theme.font}`;
    const lines = [
      `${classDef.weapon} · ${classDef.range} range`,
      `Space: ${classDef.spaceSkill.name} (${classDef.spaceSkill.description.toLowerCase()})`,
    ];
    lines.forEach((line, index) => ctx.fillText(line, centerX, this.y + detail.rows[index]));

    this.renderStats(ctx);
  }

  renderStats(ctx) {
    const { theme } = CONFIG;
    const { stats } = CONFIG.menus.classCard;
    const left = this.x + stats.margin;
    const right = this.x + this.width - stats.margin;
    let y = this.y + stats.y;

    ctx.font = `${stats.size}px ${theme.font}`;
    for (const stat of CONFIG.stats) {
      ctx.fillStyle = theme.text;
      ctx.textAlign = 'left';
      ctx.fillText(stat.label, left, y);
      ctx.textAlign = 'right';
      ctx.fillText(StatSystem.format(stat.key, StatSystem.levelValue(this.classDef, stat.key, 1)), right, y);
      y += stats.rowHeight;
    }
  }
}
