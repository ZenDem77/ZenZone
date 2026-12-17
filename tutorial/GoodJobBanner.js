import { CONFIG } from '../data/config.js';
import { StunIndicator } from '../effects/StunIndicator.js';

export class GoodJobBanner {
  constructor() {
    this.age = Infinity;
    this.text = '';
  }

  get settings() {
    return CONFIG.tutorial.goodJob;
  }

  get active() {
    return this.age < CONFIG.tutorial.advanceDelay;
  }

  show(text) {
    this.text = text;
    this.age = 0;
  }

  hide() {
    this.age = Infinity;
  }

  update(realDt) {
    this.age += realDt;
  }

  scale() {
    const { popDuration, popPeak } = this.settings;
    const progress = Math.min(1, this.age / popDuration);
    if (progress < 0.5) return popPeak * (progress / 0.5);
    return popPeak + (1 - popPeak) * ((progress - 0.5) / 0.5);
  }

  render(ctx) {
    if (!this.active) return;
    const { size, y, stars, starDistance, starDuration, color } = this.settings;
    const { theme } = CONFIG;
    const centerX = CONFIG.canvas.width / 2;
    const fade = Math.min(1, (CONFIG.tutorial.advanceDelay - this.age) / 0.2);
    ctx.save();
    ctx.globalAlpha = Math.max(0, fade);
    const starProgress = Math.min(1, this.age / starDuration);
    if (starProgress < 1) {
      ctx.save();
      ctx.globalAlpha *= 1 - starProgress;
      for (let i = 0; i < stars; i++) {
        const angle = (Math.PI * 2 * i) / stars;
        const distance = starDistance * (1 - (1 - starProgress) ** 2);
        StunIndicator.drawStar(ctx, centerX + Math.cos(angle) * distance, y + Math.sin(angle) * distance * 0.6, color, 1.8);
      }
      ctx.restore();
    }
    ctx.translate(centerX, y);
    ctx.scale(this.scale(), this.scale());
    ctx.font = `bold ${size}px ${theme.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 5;
    ctx.strokeStyle = theme.outline;
    ctx.strokeText(this.text, 0, 0);
    ctx.fillStyle = color;
    ctx.fillText(this.text, 0, 0);
    ctx.restore();
  }
}
