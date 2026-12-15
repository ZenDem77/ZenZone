import { CONFIG } from '../data/config.js';

export class ShockwaveEffect {
  constructor(x, y, color) {
    this.x = x;
    this.y = y;
    this.color = color;
    this.age = 0;
  }

  get progress() {
    return Math.min(1, this.age / CONFIG.feel.shockwave.duration);
  }

  get alive() {
    return this.age < CONFIG.feel.shockwave.duration;
  }

  update(realDt) {
    this.age += realDt;
  }

  render(ctx) {
    const { startRadius, endRadius, lineWidth } = CONFIG.feel.shockwave;
    const progress = this.progress;
    ctx.save();
    ctx.globalAlpha = 1 - progress;
    ctx.strokeStyle = this.color;
    ctx.lineWidth = lineWidth * (1 - progress * 0.6);
    ctx.beginPath();
    ctx.arc(this.x, this.y, startRadius + (endRadius - startRadius) * progress, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}
