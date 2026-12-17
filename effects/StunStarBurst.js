import { CONFIG } from '../data/config.js';
import { StunIndicator } from './StunIndicator.js';

export class StunStarBurst {
  constructor(centerX, centerY, stars, color) {
    this.centerX = centerX;
    this.centerY = centerY;
    this.stars = stars;
    this.color = color;
    this.age = 0;
  }

  get settings() {
    return CONFIG.combat.stun.recovery.stars;
  }

  get alive() {
    return this.age < this.settings.duration;
  }

  update(realDt) {
    this.age += realDt;
  }

  render(ctx) {
    const { distance, duration } = this.settings;
    const progress = Math.min(1, this.age / duration);
    const travel = distance * (1 - (1 - progress) ** 2);
    ctx.save();
    ctx.globalAlpha *= 1 - progress;
    for (const star of this.stars) {
      const dx = star.x - this.centerX;
      const dy = star.y - this.centerY;
      const length = Math.hypot(dx, dy) || 1;
      StunIndicator.drawStar(ctx, star.x + (dx / length) * travel, star.y + (dy / length) * travel, this.color);
    }
    ctx.restore();
  }
}
