import { CONFIG } from '../data/config.js';
import { ENEMY_TIERS } from '../data/enemies.js';
import { TextWrap } from './TextWrap.js';

export class PracticeExhibit {
  constructor(tierId, x, y) {
    this.tierId = tierId;
    this.tier = tierId === 'boss' ? CONFIG.boss : ENEMY_TIERS[tierId];
    this.x = x;
    this.y = y;
    this.radius = this.tier.radius * (tierId === 'boss' ? this.settings.bossScale : 1);
    this.visited = false;
  }

  get settings() {
    return CONFIG.tutorial.practice.exhibit;
  }

  inRange(entity) {
    return Math.hypot(entity.x - this.x, entity.y - this.y) <= this.radius + entity.radius + this.settings.readRange;
  }

  render(ctx, active, time) {
    const { theme } = CONFIG;
    const { labelOffset, labelSize, checkColor, checkRadius } = this.settings;
    const sides = this.tier.sides;
    const bob = active ? Math.sin(time * Math.PI * 2) * 3 : 0;
    ctx.save();
    ctx.beginPath();
    for (let i = 0; i < sides; i++) {
      const angle = -Math.PI / 2 + (i / sides) * Math.PI * 2;
      const px = this.x + Math.cos(angle) * this.radius;
      const py = this.y + bob + Math.sin(angle) * this.radius;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = this.tier.color;
    ctx.fill();
    ctx.lineWidth = active ? 5 : 4;
    ctx.strokeStyle = active ? '#ffffff' : theme.outline;
    ctx.stroke();
    ctx.font = `bold ${labelSize}px ${theme.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.lineWidth = 4;
    ctx.strokeStyle = theme.outline;
    ctx.fillStyle = '#ffffff';
    const labelY = this.y + this.radius + labelOffset;
    ctx.strokeText(this.tier.name, this.x, labelY);
    ctx.fillText(this.tier.name, this.x, labelY);
    if (this.visited) {
      const cx = this.x + this.radius * 0.8;
      const cy = this.y - this.radius * 0.8;
      ctx.beginPath();
      ctx.arc(cx, cy, checkRadius, 0, Math.PI * 2);
      ctx.fillStyle = checkColor;
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx - checkRadius * 0.45, cy);
      ctx.lineTo(cx - checkRadius * 0.1, cy + checkRadius * 0.4);
      ctx.lineTo(cx + checkRadius * 0.5, cy - checkRadius * 0.35);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
    }
    ctx.restore();
  }

  renderCard(ctx, title, text, textSize, top) {
    const { theme } = CONFIG;
    const { width, padding, radius, gap, titleSize, lineGap } = this.settings.card;
    ctx.save();
    ctx.font = `${textSize}px ${theme.font}`;
    const lines = TextWrap.lines(ctx, text, width - padding * 2);
    const lineHeight = textSize * lineGap;
    const height = padding * 2 + titleSize * lineGap + lines.length * lineHeight;
    const x = CONFIG.canvas.width / 2 - width / 2;
    const y = top + gap;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radius);
    ctx.fillStyle = theme.panel;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = this.tier.color;
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = theme.text;
    ctx.font = `bold ${titleSize}px ${theme.font}`;
    ctx.fillText(title, x + padding, y + padding);
    ctx.font = `${textSize}px ${theme.font}`;
    lines.forEach((line, index) => ctx.fillText(line, x + padding, y + padding + titleSize * lineGap + index * lineHeight));
    ctx.restore();
  }
}
