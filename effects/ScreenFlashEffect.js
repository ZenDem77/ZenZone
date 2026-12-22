import { CONFIG } from '../data/config.js';
import { Comfort } from '../systems/Comfort.js';

export class ScreenFlashEffect {
  constructor(settings = CONFIG.feel.screenFlash) {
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
    const { duration, opacity, color = '#ffffff' } = this.settings;
    ctx.save();
    ctx.globalAlpha = Comfort.flash(opacity) * (1 - this.age / duration);
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, CONFIG.canvas.width, CONFIG.canvas.height);
    ctx.restore();
  }
}
