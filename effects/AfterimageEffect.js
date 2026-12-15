import { CONFIG } from '../data/config.js';

export class AfterimageEffect {
  constructor(x, y, radius, color, strength) {
    this.x = x;
    this.y = y;
    this.radius = radius;
    this.color = color;
    this.strength = strength;
    this.age = 0;
  }

  get alive() {
    return this.age < CONFIG.feel.afterimage.duration;
  }

  update(realDt) {
    this.age += realDt;
  }

  render(ctx) {
    const { duration, opacity } = CONFIG.feel.afterimage;
    ctx.save();
    ctx.globalAlpha = opacity * this.strength * (1 - this.age / duration);
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
