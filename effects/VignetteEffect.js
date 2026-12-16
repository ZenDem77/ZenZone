import { CONFIG } from '../data/config.js';

export class VignetteEffect {
  constructor(color, settings) {
    this.color = color;
    this.settings = settings;
    this.age = 0;
  }

  get alive() {
    return this.age < this.settings.duration;
  }

  update(realDt) {
    this.age += realDt;
  }

  render(ctx) {
    const { duration, opacity, pulses, innerRadius } = this.settings;
    const progress = this.age / duration;
    const pulse = 0.5 + 0.5 * Math.cos(progress * pulses * Math.PI * 2);
    const { width, height } = CONFIG.canvas;
    const outer = Math.hypot(width, height) / 2;
    const gradient = ctx.createRadialGradient(width / 2, height / 2, outer * innerRadius, width / 2, height / 2, outer);
    gradient.addColorStop(0, 'rgba(0, 0, 0, 0)');
    gradient.addColorStop(1, this.color);
    ctx.save();
    ctx.globalAlpha = opacity * pulse * (1 - progress);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }
}
