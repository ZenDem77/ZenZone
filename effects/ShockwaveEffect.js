import { CONFIG } from '../data/config.js';

export class ShockwaveEffect {
  constructor(x, y, color, settings = CONFIG.feel.shockwave) {
    this.x = x;
    this.y = y;
    this.color = color;
    this.settings = settings;
    this.age = 0;
  }

  get progress() {
    return Math.min(1, this.age / this.settings.duration);
  }

  get alive() {
    return this.age < this.settings.duration;
  }

  update(realDt) {
    this.age += realDt;
  }

  render(ctx) {
    const { startRadius, endRadius, lineWidth } = this.settings;
    const progress = this.progress;
    ctx.save();
    ctx.globalAlpha = (this.settings.opacity ?? 1) * (1 - progress);
    ctx.strokeStyle = this.color;
    ctx.lineWidth = lineWidth * (1 - progress * 0.6);
    ctx.beginPath();
    ctx.arc(this.x, this.y, startRadius + (endRadius - startRadius) * progress, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}
