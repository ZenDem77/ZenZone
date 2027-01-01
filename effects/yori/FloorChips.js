import { YORI_VIEW } from '../../data/yori/fight.js';
import { YORI_CHIPS, YORI_DUST } from '../../data/yori/look.js';
import { EffectsSystem } from '../../systems/EffectsSystem.js';

export class FloorChips {
  constructor({ x, y }, kind) {
    const { count, time, speed, up, size } = YORI_CHIPS[kind];
    const between = ([from, to]) => from + Math.random() * (to - from);
    Object.assign(this, { x, y, time, age: 0 });
    this.pieces = Array.from({ length: EffectsSystem.share(count) }, (_, index) => {
      const angle = index * 2.4 + Math.random();
      const pace = between(speed);
      return { vx: Math.cos(angle) * pace, vy: Math.sin(angle) * pace * 0.5, up: between(up), size: between(size), turn: Math.random() * 6, spin: between([-12, 12]) };
    });
  }

  get alive() {
    return this.age < this.time;
  }

  update(dt) {
    this.age += dt;
  }

  renderUnder(ctx) {
    const share = this.age / this.time;
    ctx.save();
    ctx.fillStyle = YORI_DUST.color;
    ctx.globalAlpha = 0.32 * (1 - share);
    this.pieces.forEach(({ vx, vy, size }) => {
      const reach = Math.sqrt(share) * this.time * 0.45;
      ctx.beginPath();
      ctx.arc(this.x + vx * reach, this.y + vy * reach, size * (1.2 + share * 2.4), 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  renderOver(ctx) {
    const { gravity, fade } = YORI_CHIPS;
    const { age, time } = this;
    ctx.save();
    ctx.globalAlpha = Math.min(1, (time - age) / fade);
    ctx.lineWidth = 2;
    ctx.strokeStyle = YORI_VIEW.ink;
    ctx.fillStyle = YORI_VIEW.ironLight;
    this.pieces.forEach(({ vx, vy, up, size, turn, spin }) => {
      const high = Math.max(0, up * age - (gravity * age * age) / 2);
      ctx.save();
      ctx.translate(this.x + vx * age, this.y + vy * age - high);
      ctx.rotate(turn + (high > 0 ? spin * age : 0));
      ctx.beginPath();
      [[-size, -size * 0.3], [0, -size * 0.8], [size, 0], [size * 0.1, size * 0.7]].forEach(([x, y]) => ctx.lineTo(x, y));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });
    ctx.restore();
  }
}
