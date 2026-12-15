import { CONFIG } from '../data/config.js';

export class RimAfterimageEffect {
  constructor(x, y, radius, color, strength) {
    this.x = x;
    this.y = y;
    this.radius = radius;
    this.color = color;
    this.strength = strength;
    this.age = 0;
  }

  get alive() {
    return this.age < CONFIG.feel.rimAfterimage.duration;
  }

  update(realDt) {
    this.age += realDt;
  }

  render(ctx) {
    const { duration, coreOpacity, rimWidth, glow } = CONFIG.feel.rimAfterimage;
    const life = (1 - this.age / duration) * (0.35 + 0.65 * this.strength);
    ctx.save();
    ctx.globalAlpha = coreOpacity * life;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = life;
    ctx.shadowColor = this.color;
    ctx.shadowBlur = glow;
    ctx.strokeStyle = this.color;
    ctx.lineWidth = rimWidth;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius - rimWidth / 2, 0, Math.PI * 2);
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.globalAlpha = life * 0.9;
    ctx.strokeStyle = CONFIG.theme.outline;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius + 1, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}
