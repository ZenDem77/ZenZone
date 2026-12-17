import { CONFIG } from '../data/config.js';

export class PracticeGate {
  constructor(x, y, index) {
    this.x = x;
    this.y = y;
    this.index = index;
    this.done = false;
  }

  get halfLength() {
    return CONFIG.tutorial.practice.gate.length / 2;
  }

  crossed(from, to) {
    const crossesLine = (from.x - this.x) * (to.x - this.x) <= 0 && from.x !== to.x;
    if (!crossesLine) return false;
    const t = (this.x - from.x) / (to.x - from.x);
    const y = from.y + (to.y - from.y) * t;
    return Math.abs(y - this.y) <= this.halfLength;
  }

  render(ctx, active, time) {
    const { postRadius, color, doneColor, lineWidth } = CONFIG.tutorial.practice.gate;
    const tint = this.done ? doneColor : color;
    const top = this.y - this.halfLength;
    const bottom = this.y + this.halfLength;
    ctx.save();
    ctx.globalAlpha = this.done || active ? 1 : 0.45;
    ctx.setLineDash([10, 8]);
    ctx.lineDashOffset = -time * 40;
    ctx.lineWidth = lineWidth;
    ctx.strokeStyle = tint;
    ctx.beginPath();
    ctx.moveTo(this.x, top);
    ctx.lineTo(this.x, bottom);
    ctx.stroke();
    ctx.setLineDash([]);
    for (const postY of [top, bottom]) {
      ctx.beginPath();
      ctx.arc(this.x, postY, postRadius, 0, Math.PI * 2);
      ctx.fillStyle = tint;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = CONFIG.theme.outline;
      ctx.stroke();
    }
    ctx.fillStyle = CONFIG.theme.text;
    ctx.font = `bold 20px ${CONFIG.theme.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(String(this.index + 1), this.x, top - postRadius - 6);
    ctx.restore();
  }
}
