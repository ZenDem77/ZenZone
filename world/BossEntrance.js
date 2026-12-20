import { CONFIG } from '../data/config.js';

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

  render(ctx, clock) {
    const { theme } = CONFIG;
    const sides = CONFIG.boss.sides;
    ctx.save();
    ctx.fillStyle = theme.portal;
    ctx.strokeStyle = theme.outline;
    ctx.lineWidth = 5;
    ctx.beginPath();
    for (let i = 0; i < sides; i++) {
      const angle = clock * 0.4 + (i * Math.PI * 2) / sides;
      const vx = this.x + Math.cos(angle) * this.radius;
      const vy = this.y + Math.sin(angle) * this.radius;
      if (i === 0) ctx.moveTo(vx, vy);
      else ctx.lineTo(vx, vy);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = theme.textInverse;
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius * (0.35 + 0.15 * Math.sin(clock * 3)), 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;

    ctx.fillStyle = theme.text;
    ctx.font = `bold 18px ${theme.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(CONFIG.boss.name, this.x, this.y - this.radius - 18);
    ctx.restore();
  }
}
