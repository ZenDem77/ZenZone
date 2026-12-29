import { Easing } from '../cinematics/Easing.js';
import { PASH_LOOK, PASH_ROBE } from '../data/pash/look.js';

export class RobeFall {
  constructor({ x, y, radius, angle }) {
    this.x = x;
    this.y = y;
    this.radius = radius;
    this.side = Math.cos(angle) < 0 ? 1 : -1;
    this.age = 0;
  }

  get alive() {
    return this.age < PASH_ROBE.time;
  }

  update(dt) {
    this.age += dt;
  }

  renderUnder(ctx) {
    const { time, reach, rise, fade } = PASH_ROBE;
    const { robe, robeDark, lining, ink } = PASH_LOOK;
    const share = Math.min(1, this.age / (time * 0.7));
    const wave = Math.sin(this.age * 11) * (1 - share);
    ctx.save();
    ctx.globalAlpha = 1 - Easing.clamp01((this.age - fade) / (time - fade));
    ctx.translate(this.x + this.side * reach * Easing.out(share), this.y + this.radius * 1.2 * share - Math.sin(share * Math.PI) * rise);
    ctx.rotate(this.side * (0.5 * share + wave * 0.3));
    ctx.scale(this.radius, this.radius * (1 - share * 0.55));
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-0.95, -0.35);
    ctx.quadraticCurveTo(-0.4, -0.75 + wave * 0.4, 0, -0.45);
    ctx.quadraticCurveTo(0.4, -0.8 - wave * 0.4, 0.95, -0.35);
    ctx.quadraticCurveTo(1.35, 0.1 + wave * 0.3, 1.05, 0.75);
    ctx.quadraticCurveTo(0.4, 0.95 + wave * 0.3, 0, 0.7);
    ctx.quadraticCurveTo(-0.4, 1 - wave * 0.3, -1.05, 0.75);
    ctx.quadraticCurveTo(-1.35, 0.1 - wave * 0.3, -0.95, -0.35);
    ctx.closePath();
    ctx.fillStyle = robe;
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.08;
    ctx.stroke();
    [[robeDark, 0.06, 0.5], [lining, 0.07, 0.1]].forEach(([color, width, at]) => [-1, 1].forEach((side) => {
      ctx.beginPath();
      ctx.moveTo(side * at, -0.42);
      ctx.quadraticCurveTo(side * (at + 0.16) + wave * 0.2, 0.2, side * (at + 0.06), 0.74);
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke();
    }));
    ctx.restore();
  }

  renderOver() {}
}
