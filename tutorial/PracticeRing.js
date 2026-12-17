import { CONFIG } from '../data/config.js';

export class PracticeRing {
  constructor(x, y, index) {
    this.x = x;
    this.y = y;
    this.index = index;
    this.done = false;
  }

  contains(entity) {
    return Math.hypot(entity.x - this.x, entity.y - this.y) <= CONFIG.tutorial.practice.ring.radius;
  }

  render(ctx, active, time) {
    const { radius, lineWidth, color, doneColor, idleOpacity, glowPulse } = CONFIG.tutorial.practice.ring;
    const pulse = active ? 0.75 + 0.25 * Math.sin(Math.PI * 2 * glowPulse * time) : 1;
    ctx.save();
    ctx.globalAlpha = this.done || active ? pulse : idleOpacity;
    if (active) {
      ctx.shadowColor = color;
      ctx.shadowBlur = 18;
    }
    ctx.beginPath();
    ctx.arc(this.x, this.y, radius, 0, Math.PI * 2);
    ctx.lineWidth = lineWidth;
    ctx.strokeStyle = this.done ? doneColor : color;
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = CONFIG.theme.text;
    ctx.font = `bold 22px ${CONFIG.theme.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(this.index + 1), this.x, this.y);
    ctx.restore();
  }
}
