import { YORI_GHOST, YORI_LOOK } from '../../data/yori/look.js';

export class CloakGhost {
  constructor({ x, y, radius }) {
    Object.assign(this, { x, y, radius, age: 0 });
  }

  get alive() {
    return this.age < YORI_GHOST.time;
  }

  update(dt) {
    this.age += dt;
  }

  renderOver() {}

  renderUnder(ctx) {
    ctx.save();
    ctx.globalAlpha = YORI_GHOST.opacity * (1 - this.age / YORI_GHOST.time);
    ctx.translate(this.x, this.y);
    ctx.scale(this.radius, this.radius);
    ctx.fillStyle = YORI_LOOK.crimson;
    ctx.beginPath();
    ctx.moveTo(-0.95, 0.1);
    ctx.quadraticCurveTo(-1.05, -0.9, 0, -1.3);
    ctx.quadraticCurveTo(1.05, -0.9, 0.95, 0.1);
    ctx.lineTo(1.1, 1.45);
    ctx.lineTo(0.5, 1.3);
    ctx.lineTo(0, 1.55);
    ctx.lineTo(-0.5, 1.3);
    ctx.lineTo(-1.1, 1.45);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}
