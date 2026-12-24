import { Enemy } from '../Enemy.js';

export class Splitter extends Enemy {
  onDefeated(world) {
    world.spawnMinions?.(this, 'spawnling', this.tier.children);
  }

  render(ctx, clock) {
    super.render(ctx, clock);
    const { color, width } = this.tier.seam;
    const hurt = 1 - Math.max(0, this.hp) / this.maxHp;
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.strokeStyle = color;
    ctx.lineWidth = width * (0.6 + hurt * 0.6);
    ctx.lineJoin = 'round';
    ctx.globalAlpha *= 0.55 + hurt * 0.4;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      [[0, 0.95], [0.12, 0.8], [-0.08, 0.64], [0.04, 0.5]].forEach(([x, y]) => ctx.lineTo(x * this.radius, y * this.radius * side));
      ctx.stroke();
    }
    ctx.restore();
  }
}
