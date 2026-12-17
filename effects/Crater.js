import { CONFIG } from '../data/config.js';

export class Crater {
  constructor(x, y, radius) {
    this.x = x;
    this.y = y;
    this.radius = radius;
    this.age = 0;
  }

  get settings() {
    return CONFIG.deathEffects.crater;
  }

  get alive() {
    return this.age < this.settings.craterHoldTime + this.settings.craterFadeTime;
  }

  update(realDt) {
    this.age += realDt;
  }

  render(ctx) {
    const { color, opacity, glowColor, glowWidth, glowOpacity, craterHoldTime, craterFadeTime } = this.settings;
    const fade = this.age <= craterHoldTime ? 1 : Math.max(0, 1 - (this.age - craterHoldTime) / craterFadeTime);
    ctx.save();
    ctx.globalAlpha = opacity * fade;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = glowOpacity * fade;
    ctx.strokeStyle = glowColor;
    ctx.lineWidth = glowWidth;
    ctx.stroke();
    ctx.restore();
  }
}
