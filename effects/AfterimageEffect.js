import { CONFIG } from '../data/config.js';

export class AfterimageEffect {
  constructor(x, y, radius, color, strength, settings = CONFIG.feel.afterimage) {
    this.x = x;
    this.y = y;
    this.radius = radius;
    this.color = color;
    this.strength = strength;
    this.settings = settings;
    this.age = 0;
  }

  get alive() {
    return this.age < this.settings.duration;
  }

  update(dt) {
    this.age += dt;
  }

  render(ctx) {
    const { duration, opacity } = this.settings;
    ctx.save();
    ctx.globalAlpha = opacity * this.strength * (1 - this.age / duration);
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
