import { MAGE_EFFECTS } from '../../data/mage/effects.js';
import { Easing } from '../../cinematics/Easing.js';

const TAU = Math.PI * 2;

export class FireBlast {
  constructor({ x, y }, radius, colors, delay = 0) {
    Object.assign(this, { x, y, radius, colors });
    this.settings = MAGE_EFFECTS.blast;
    this.age = -delay;
    const { lobes, tongues } = this.settings;
    this.lobes = Array.from({ length: lobes }, (_, index) => ({ angle: ((index + Math.random() * 0.6) / lobes) * TAU, far: 0.45 + Math.random() * 0.3, size: 0.3 + Math.random() * 0.16, late: Math.random() * 0.16 }));
    this.tongues = Array.from({ length: tongues }, (_, index) => ({ angle: ((index + Math.random() * 0.5) / tongues) * TAU, far: 0.72 + Math.random() * 0.34, width: 0.1 + Math.random() * 0.08 }));
  }

  get alive() {
    return this.age < this.settings.duration;
  }

  update(realDt) {
    this.age += realDt;
  }

  renderUnder(ctx) {
    if (this.age < 0) return;
    const share = this.age / this.settings.duration;
    ctx.save();
    ctx.globalAlpha = 0.32 * (1 - share);
    ctx.fillStyle = this.colors.smoke;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius * 0.72, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  render(ctx) {
    if (this.age < 0) return;
    const { duration, smokeFrom, line } = this.settings;
    const { radius, colors } = this;
    const share = this.age / duration;
    const open = Easing.out(Math.min(1, share * 2.6));
    const burn = 1 - Easing.clamp01((share - smokeFrom) / 0.42);
    ctx.save();
    ctx.translate(this.x, this.y);
    this.lobes.forEach(({ angle, far, size, late }) => {
      const own = Easing.clamp01((share - late) / (1 - late));
      const swell = radius * size * (0.5 + 0.5 * open) * (1 - own ** 3);
      const reach = radius * far * (0.35 + 0.65 * Easing.out(own));
      const x = Math.cos(angle) * reach;
      const y = Math.sin(angle) * reach - own * 14;
      ctx.fillStyle = colors.smoke;
      ctx.globalAlpha = 0.72 * (1 - own);
      ctx.beginPath();
      ctx.arc(x, y, swell + line, 0, TAU);
      ctx.fill();
    });
    if (burn > 0) {
      for (const [color, size] of [[colors.deep, 1], [colors.mid, 0.82], [colors.core, 0.5]]) {
        ctx.globalAlpha = Math.min(1, burn * 1.4);
        ctx.fillStyle = color;
        ctx.beginPath();
        this.tongues.forEach(({ angle, far, width }) => {
          const reach = radius * far * open * size;
          const root = radius * 0.4 * burn * size;
          ctx.moveTo(Math.cos(angle - width * 2.2) * root, Math.sin(angle - width * 2.2) * root);
          ctx.quadraticCurveTo(Math.cos(angle - width) * reach * 0.7, Math.sin(angle - width) * reach * 0.7, Math.cos(angle) * reach, Math.sin(angle) * reach);
          ctx.quadraticCurveTo(Math.cos(angle + width) * reach * 0.7, Math.sin(angle + width) * reach * 0.7, Math.cos(angle + width * 2.2) * root, Math.sin(angle + width * 2.2) * root);
        });
        ctx.fill();
        ctx.beginPath();
        ctx.arc(0, 0, radius * 0.44 * burn * size, 0, TAU);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}
