import { MAGE_EFFECTS } from '../../data/mage/effects.js';
import { Easing } from '../../cinematics/Easing.js';

const TAU = Math.PI * 2;

export class FrostBloom {
  constructor({ x, y }, radius, colors) {
    Object.assign(this, { x, y, radius, colors });
    this.settings = MAGE_EFFECTS.frost;
    this.age = 0;
    const { spikes } = this.settings;
    this.spikes = Array.from({ length: spikes }, (_, index) => ({ angle: ((index + Math.random() * 0.6) / spikes) * TAU, far: 0.62 + Math.random() * 0.4, late: Math.random() * 0.35, wide: 0.8 + Math.random() * 0.5 }));
  }

  get alive() {
    return this.age < this.settings.duration;
  }

  update(realDt) {
    this.age += realDt;
  }

  renderUnder(ctx) {
    const { duration, closing, hold } = this.settings;
    const grown = Easing.out(Math.min(1, this.age / closing));
    const fade = 1 - Easing.clamp01((this.age - hold) / (duration - hold));
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.globalAlpha = 0.36 * fade;
    ctx.fillStyle = this.colors.mid;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius * grown, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 0.75 * fade;
    ctx.strokeStyle = this.colors.core;
    ctx.lineWidth = 2;
    ctx.beginPath();
    this.spikes.forEach(({ angle, far }) => {
      const reach = this.radius * far * grown;
      const tip = { x: Math.cos(angle) * reach, y: Math.sin(angle) * reach };
      ctx.moveTo(0, 0);
      ctx.lineTo(tip.x, tip.y);
      for (const share of [0.5, 0.75]) {
        for (const side of [-0.7, 0.7]) {
          ctx.moveTo(tip.x * share, tip.y * share);
          ctx.lineTo(tip.x * share + Math.cos(angle + side) * reach * 0.17, tip.y * share + Math.sin(angle + side) * reach * 0.17);
        }
      }
    });
    ctx.stroke();
    ctx.restore();
  }

  render(ctx) {
    const { duration, closing, hold, width, line } = this.settings;
    const { colors, radius } = this;
    const fade = 1 - Easing.clamp01((this.age - hold) / (duration - hold));
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.lineJoin = 'round';
    this.spikes.forEach(({ angle, far, late, wide }) => {
      const grown = Easing.out(Easing.clamp01((this.age / closing - late) / (1 - late)));
      if (grown <= 0) return;
      const root = radius * far * 0.62;
      const tip = root + radius * 0.36 * grown;
      const half = radius * width * 0.5 * wide;
      ctx.save();
      ctx.rotate(angle);
      ctx.globalAlpha = fade;
      ctx.strokeStyle = colors.dark;
      ctx.lineWidth = line;
      ctx.fillStyle = colors.mid;
      ctx.beginPath();
      ctx.moveTo(root, -half);
      ctx.lineTo(tip, 0);
      ctx.lineTo(root, half);
      ctx.closePath();
      ctx.stroke();
      ctx.fill();
      ctx.fillStyle = colors.core;
      ctx.beginPath();
      ctx.moveTo(root, -half);
      ctx.lineTo(tip, 0);
      ctx.lineTo(root, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    });
    ctx.restore();
  }
}
