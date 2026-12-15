import { CONFIG } from '../data/config.js';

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
    const { classDef } = this;
    const centerX = this.x + this.width / 2;
    const hovered = this.contains(mouse);

    ctx.fillStyle = hovered ? theme.panelHover : theme.panel;
    ctx.strokeStyle = hovered ? classDef.color : theme.outline;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(this.x, this.y, this.width, this.height, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = classDef.color;
    ctx.strokeStyle = theme.outline;
    ctx.beginPath();
    ctx.arc(centerX, this.y + 60, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = theme.text;
    ctx.font = `bold 30px ${theme.font}`;
    ctx.fillText(classDef.name, centerX, this.y + 122);

    ctx.fillStyle = theme.textMuted;
    ctx.font = `16px ${theme.font}`;
    ctx.fillText(`${classDef.weapon} · ${classDef.range} range`, centerX, this.y + 152);
    ctx.fillText(`Space: ${classDef.spaceSkill.name} (${classDef.spaceSkill.description.toLowerCase()})`, centerX, this.y + 176);

    this.renderStats(ctx);
  }

  renderStats(ctx) {
    const { theme } = CONFIG;
    const left = this.x + 30;
    const right = this.x + this.width - 30;
    let y = this.y + 220;

    ctx.font = `18px ${theme.font}`;
    for (const stat of CONFIG.stats) {
      ctx.fillStyle = theme.text;
      ctx.textAlign = 'left';
      ctx.fillText(stat.label, left, y);
      ctx.textAlign = 'right';
      ctx.fillText(this.formatValue(stat, this.classDef.stats[stat.key].base), right, y);
      y += 30;
    }
  }

  formatValue(stat, value) {
    const shown = stat.unit === '%' ? value * 100 : value;
    return `${Number(shown.toFixed(2))}${stat.unit}`;
  }
}
