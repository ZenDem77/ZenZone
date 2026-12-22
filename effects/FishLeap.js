import { CONFIG } from '../data/config.js';

export class FishLeap {
  constructor(from, to, color) {
    this.from = from;
    this.to = to;
    this.color = color;
    this.age = 0;
  }

  get settings() {
    return CONFIG.wildlife.fish;
  }

  get alive() {
    return this.age < this.settings.duration;
  }

  update(dt) {
    this.age += dt;
  }

  render(ctx) {
    const { duration, height, outline } = this.settings;
    const progress = Math.min(1, this.age / duration);
    const dx = this.to.x - this.from.x;
    const dy = this.to.y - this.from.y;
    const lift = height * 4 * progress * (1 - progress);
    const slope = (height * 4 * (1 - 2 * progress)) / Math.max(1, Math.abs(dx));
    ctx.save();
    ctx.globalAlpha = Math.min(1, progress * 8, (1 - progress) * 8);
    ctx.translate(this.from.x + dx * progress, this.from.y + dy * progress - lift);
    ctx.scale(dx < 0 ? -1 : 1, 1);
    ctx.rotate(-Math.atan(slope));
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = outline;
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, 11, 5, 0, 0, Math.PI * 2);
    ctx.moveTo(-9, 0);
    ctx.lineTo(-17, -6);
    ctx.lineTo(-15, 5);
    ctx.closePath();
    ctx.stroke();
    ctx.fill();
    ctx.restore();
  }
}
