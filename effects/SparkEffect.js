import { CONFIG } from '../data/config.js';

export class SparkEffect {
  constructor(x, y, angle, color, settings = CONFIG.feel.sparks) {
    const { speed } = settings;
    this.settings = settings;
    this.x = x;
    this.y = y;
    this.angle = angle;
    this.vx = Math.cos(angle) * speed * (0.7 + Math.random() * 0.6);
    this.vy = Math.sin(angle) * speed * (0.7 + Math.random() * 0.6);
    this.color = color;
    this.age = 0;
  }

  get alive() {
    return this.age < this.settings.duration;
  }

  update(realDt) {
    this.age += realDt;
    const drag = 1 - Math.min(1, realDt * 6);
    this.vx *= drag;
    this.vy *= drag;
    this.x += this.vx * realDt;
    this.y += this.vy * realDt;
  }

  render(ctx) {
    const { size, duration } = this.settings;
    const life = 1 - this.age / duration;
    const length = size * (0.6 + life);
    ctx.save();
    ctx.globalAlpha = life;
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);
    ctx.fillStyle = this.color;
    ctx.strokeStyle = CONFIG.theme.outline;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(length, 0);
    ctx.lineTo(-length * 0.6, size * 0.45);
    ctx.lineTo(-length * 0.6, -size * 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}
