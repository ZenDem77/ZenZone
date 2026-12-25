import { Easing } from '../../cinematics/Easing.js';

const TAU = Math.PI * 2;

export class PageSwirl {
  constructor({ x, y }, direction, settings) {
    Object.assign(this, { x, y, direction, settings });
    this.age = 0;
    const { count } = settings;
    this.pages = Array.from({ length: count }, (_, index) => ({ angle: ((index + Math.random() * 0.5) / count) * TAU, far: 0.6 + Math.random() * 0.5, turn: Math.random() * TAU, rate: 0.7 + Math.random() * 0.7 }));
  }

  get alive() {
    return this.age < this.settings.duration;
  }

  update(realDt) {
    this.age += realDt;
  }

  render(ctx) {
    const { duration, reach, size, spin, color, edge } = this.settings;
    const share = this.age / duration;
    const out = this.direction > 0 ? Easing.out(share) : 1 - Easing.out(share);
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.globalAlpha = Math.min(1, (1 - share) * 2.2);
    ctx.lineWidth = 1.8;
    this.pages.forEach(({ angle, far, turn, rate }) => {
      const at = angle + share * 1.9 * this.direction;
      const distance = reach * far * out;
      ctx.save();
      ctx.translate(Math.cos(at) * distance, Math.sin(at) * distance - share * 12);
      ctx.rotate(turn + share * spin * rate);
      ctx.scale(1, 0.3 + 0.7 * Math.abs(Math.cos(share * 9 * rate + turn)));
      ctx.fillStyle = color;
      ctx.strokeStyle = edge;
      ctx.beginPath();
      ctx.rect(-size * 0.7, -size, size * 1.4, size * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });
    ctx.restore();
  }
}
