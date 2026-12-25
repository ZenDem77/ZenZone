import { CONFIG } from '../data/config.js';
import { PATH_HINT_RULES } from '../data/pathHints.js';
import { GroundLight } from '../render/GroundLight.js';
import { OutlinedText } from '../ui/OutlinedText.js';

export class BossEntrance {
  constructor({ x, y, radius, exitOffset }) {
    this.x = x;
    this.y = y;
    this.radius = radius;
    this.exitOffset = exitOffset;
  }

  get exitPoint() {
    return { x: this.x, y: this.y + this.radius + this.exitOffset };
  }

  touches(entity) {
    return Math.hypot(entity.x - this.x, entity.y - this.y) < this.radius + entity.radius * 0.5;
  }

  render(ctx, clock, quiet = false) {
    const { theme } = CONFIG;
    const { outlineWidth, outlineColor, light, spinSpeed, pulse } = CONFIG.bossEntranceView;
    const sides = CONFIG.boss.sides;
    GroundLight.render(ctx, this.x, this.y, this.radius, light);
    const { quietOpacity, quietSpin } = PATH_HINT_RULES;
    const spin = clock * spinSpeed * (quiet ? quietSpin : 1);
    ctx.save();
    ctx.globalAlpha = quiet ? quietOpacity : 1;
    ctx.fillStyle = theme.portal;
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = outlineWidth;
    ctx.beginPath();
    for (let i = 0; i < sides; i++) {
      const angle = spin + (i * Math.PI * 2) / sides;
      const vx = this.x + Math.cos(angle) * this.radius;
      const vy = this.y + Math.sin(angle) * this.radius;
      if (i === 0) ctx.moveTo(vx, vy);
      else ctx.lineTo(vx, vy);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (quiet) {
      ctx.restore();
      return;
    }
    ctx.strokeStyle = light.color;
    ctx.globalAlpha = pulse.opacity;
    ctx.lineWidth = pulse.width;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius * (pulse.size + pulse.amount * Math.sin(clock * pulse.speed)), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  renderLabel(ctx) {
    const { label } = CONFIG.bossEntranceView;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    OutlinedText.render(ctx, CONFIG.boss.name, this.x, this.y - this.radius - label.offset, label.size);
    ctx.restore();
  }
}
