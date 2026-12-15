import { CONFIG } from '../data/config.js';

export class ScreenFlashEffect {
  constructor() {
    this.age = 0;
  }

  get alive() {
    return this.age < CONFIG.feel.screenFlash.duration;
  }

  update(realDt) {
    this.age += realDt;
  }

  render(ctx) {
    const { duration, opacity } = CONFIG.feel.screenFlash;
    ctx.save();
    ctx.globalAlpha = opacity * (1 - this.age / duration);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, CONFIG.canvas.width, CONFIG.canvas.height);
    ctx.restore();
  }
}
