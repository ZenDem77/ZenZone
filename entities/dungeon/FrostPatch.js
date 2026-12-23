import { DUNGEON_BOSSES } from '../../data/dungeonBosses.js';

const SPIKES = 11;

export class FrostPatch {
  constructor(x, y) {
    Object.assign(this, { x, y, age: 0 });
    this.turn = (x * 7 + y * 13) % 6;
  }

  static get settings() {
    return DUNGEON_BOSSES.terence.frost;
  }

  get alive() {
    return this.age < FrostPatch.settings.life;
  }

  update(dt) {
    this.age += dt;
  }

  slowFor({ x, y }) {
    const { radius, slow } = FrostPatch.settings;
    return Math.hypot(x - this.x, y - this.y) < radius ? slow : 0;
  }

  render(ctx) {
    const { radius, life } = FrostPatch.settings;
    const shown = Math.min(1, this.age * 4, (life - this.age) * 1.5);
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.turn);
    ctx.globalAlpha = 0.62 * shown;
    ctx.fillStyle = '#d3f3ff';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let index = 0; index < SPIKES * 2; index++) {
      const angle = (index / (SPIKES * 2)) * Math.PI * 2;
      const reach = radius * shown * (index % 2 ? 0.86 : 1.03);
      ctx.lineTo(Math.cos(angle) * reach, Math.sin(angle) * reach);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 2;
    for (let arm = 0; arm < 6; arm++) {
      ctx.rotate(Math.PI / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(radius * 0.6, 0);
      ctx.moveTo(radius * 0.36, 0);
      ctx.lineTo(radius * 0.5, radius * 0.13);
      ctx.moveTo(radius * 0.36, 0);
      ctx.lineTo(radius * 0.5, -radius * 0.13);
      ctx.stroke();
    }
    ctx.restore();
  }
}
