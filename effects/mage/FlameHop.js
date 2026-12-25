import { MAGE_EFFECTS } from '../../data/mage/effects.js';
import { Easing } from '../../cinematics/Easing.js';

export class FlameHop {
  constructor(from, to, { hop, colors }) {
    this.from = { x: from.x, y: from.y };
    this.to = to;
    this.hop = hop;
    this.colors = colors;
    this.age = 0;
  }

  get duration() {
    const { puffs, delay } = MAGE_EFFECTS.hop;
    return this.hop.duration + puffs * delay;
  }

  get alive() {
    return this.age < this.duration;
  }

  update(realDt) {
    this.age += realDt;
  }

  render(ctx) {
    const { puffs, delay } = MAGE_EFFECTS.hop;
    const { from, to, colors } = this;
    const { duration, height, size } = this.hop;
    ctx.save();
    for (let index = puffs; index >= 0; index--) {
      const share = Easing.clamp01((this.age - index * delay) / duration);
      if (share <= 0 || share >= 1) continue;
      const x = from.x + (to.x - from.x) * share;
      const y = from.y + (to.y - from.y) * share - Math.sin(share * Math.PI) * height;
      const own = size * (1 - index / (puffs + 1.5));
      for (const [color, scale] of [[colors.deep, 1.35], [colors.mid, 1], [colors.core, 0.5]]) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(x, y, own * scale, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}
