import { CONFIG } from '../data/config.js';

export class EntranceView {
  constructor(entrance) {
    this.entrance = entrance;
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
      const vx = this.entrance.x + Math.cos(angle) * this.entrance.radius;
      const vy = this.entrance.y + Math.sin(angle) * this.entrance.radius;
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
    ctx.arc(this.entrance.x, this.entrance.y, this.entrance.radius * (0.35 + 0.15 * Math.sin(clock * 3)), 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;

    ctx.fillStyle = theme.text;
    ctx.font = `bold 18px ${theme.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(CONFIG.boss.name, this.entrance.x, this.entrance.y - this.entrance.radius - 18);
    ctx.restore();
  }
}
