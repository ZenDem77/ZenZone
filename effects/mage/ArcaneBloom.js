import { MAGE_EFFECTS } from '../../data/mage/effects.js';
import { Easing } from '../../cinematics/Easing.js';

const TAU = Math.PI * 2;

export class ArcaneBloom {
  constructor({ x, y }, stacks, colors, scale) {
    Object.assign(this, { x, y, colors });
    this.settings = MAGE_EFFECTS.bloom;
    this.reach = this.settings.unit * scale * (0.7 + stacks * 0.1);
    this.turn = Math.random() * TAU;
    this.age = 0;
  }

  get alive() {
    return this.age < this.settings.duration;
  }

  update(realDt) {
    this.age += realDt;
  }

  traceStar(ctx, reach, inner, petals) {
    ctx.beginPath();
    for (let index = 0; index < petals * 2; index++) {
      const angle = (index / petals) * Math.PI;
      const far = index % 2 ? inner : reach * (index % 4 ? 0.72 : 1);
      ctx.lineTo(Math.cos(angle) * far, Math.sin(angle) * far);
    }
    ctx.closePath();
  }

  render(ctx) {
    const { duration, petals, inner, shards, line, spin } = this.settings;
    const { colors } = this;
    const share = this.age / duration;
    const open = Easing.out(Math.min(1, share * 2.2));
    const thin = 1 - Easing.clamp01((share - 0.25) / 0.75);
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.turn + share * spin);
    ctx.lineJoin = 'round';
    for (const [color, size] of [[colors.deep, 1], [colors.mid, 0.82], [colors.core, 0.5]]) {
      ctx.fillStyle = color;
      this.traceStar(ctx, this.reach * open * size, this.reach * inner * thin * size, petals);
      ctx.globalAlpha = Math.min(1, thin * 1.5);
      ctx.fill();
    }
    ctx.fillStyle = colors.mid;
    ctx.strokeStyle = colors.deep;
    ctx.lineWidth = line * 0.6;
    for (let index = 0; index < shards; index++) {
      const angle = ((index + 0.5) / shards) * TAU;
      const far = this.reach * (0.4 + 0.95 * Easing.out(share));
      const size = 6 * thin;
      ctx.save();
      ctx.translate(Math.cos(angle) * far, Math.sin(angle) * far);
      ctx.rotate(angle + share * 5);
      ctx.beginPath();
      ctx.moveTo(size * 1.5, 0);
      ctx.lineTo(0, size * 0.6);
      ctx.lineTo(-size * 1.1, 0);
      ctx.lineTo(0, -size * 0.6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }
}
