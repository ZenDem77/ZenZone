import { SLASH_COLORS } from '../../data/katana/slashes.js';

const DRAG = 5;

export class Dust {
  constructor(flakes, colors = ['core', 'silver', 'lilac']) {
    this.flakes = flakes;
    this.colors = colors;
    this.age = 0;
  }

  update(realDt) {
    this.age += realDt;
  }

  render(ctx) {
    ctx.save();
    const base = ctx.globalAlpha;
    this.flakes.forEach(({ x, y, vx, vy, size, life, turn, wait }, index) => {
      const age = this.age - wait;
      if (age < 0 || age >= life) return;
      const share = age / life;
      const far = (1 - Math.exp(-DRAG * age)) / DRAG;
      const long = size * (1.5 - share * 0.8);
      const thin = size * 0.42 * Math.abs(Math.cos(turn + age * 11));
      ctx.save();
      ctx.translate(x + vx * far, y + vy * far);
      ctx.rotate(Math.atan2(vy, vx) + Math.sin(turn + age * 6) * 0.6);
      ctx.globalAlpha = base * (1 - share ** 2);
      ctx.fillStyle = SLASH_COLORS[this.colors[index % this.colors.length]];
      ctx.beginPath();
      ctx.moveTo(-long, 0);
      ctx.quadraticCurveTo(0, -thin - 0.6, long, 0);
      ctx.quadraticCurveTo(0, thin + 0.6, -long, 0);
      ctx.fill();
      ctx.restore();
    });
    ctx.restore();
  }
}
