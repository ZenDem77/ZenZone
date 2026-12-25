import { MAGE_EFFECTS } from '../../data/mage/effects.js';
import { Comfort } from '../../systems/Comfort.js';

export class LightningArc {
  constructor(from, to, { width = 1, settings = MAGE_EFFECTS.arc } = {}) {
    this.settings = settings;
    this.width = width;
    this.age = 0;
    this.shapes = Array.from({ length: Comfort.reduceFlashes ? 1 : 3 }, () => this.shape(from, to));
  }

  get alive() {
    return this.age < this.settings.duration;
  }

  update(realDt) {
    this.age += realDt;
  }

  line(from, to, bends, jag) {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const length = Math.hypot(dx, dy) || 1;
    return Array.from({ length: bends + 1 }, (_, index) => {
      const share = index / bends;
      const off = index === 0 || index === bends ? 0 : (Math.random() * 2 - 1) * Math.min(jag, length * 0.16);
      return { x: from.x + dx * share - (dy / length) * off, y: from.y + dy * share + (dx / length) * off };
    });
  }

  shape(from, to) {
    const { bends, jag, forks, fork, spread } = this.settings;
    const trunk = this.line(from, to, bends, jag);
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    const heading = Math.atan2(to.y - from.y, to.x - from.x);
    const limbs = Array.from({ length: forks }, () => {
      const root = trunk[1 + Math.floor(Math.random() * (bends - 1))];
      const angle = heading + (Math.random() * 2 - 1) * spread;
      const reach = length * fork * (0.6 + Math.random() * 0.8);
      return this.line(root, { x: root.x + Math.cos(angle) * reach, y: root.y + Math.sin(angle) * reach }, 4, jag * 0.6);
    });
    return { trunk, limbs };
  }

  static trace(ctx, points) {
    ctx.beginPath();
    points.forEach(({ x, y }) => ctx.lineTo(x, y));
    ctx.stroke();
  }

  render(ctx) {
    const { duration, flicker, width, colors } = this.settings;
    const { trunk, limbs } = this.shapes[Math.floor(this.age / flicker) % this.shapes.length];
    const strength = 1 - this.age / duration;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const [color, size, alpha] of [[colors.glow, 2.6, 0.32], [colors.body, 1, 0.95], [colors.core, 0.42, 1]]) {
      ctx.strokeStyle = color;
      ctx.globalAlpha = alpha * Math.min(1, strength * 1.8);
      ctx.lineWidth = width * this.width * size * (0.35 + 0.65 * strength);
      LightningArc.trace(ctx, trunk);
      ctx.lineWidth *= 0.5;
      limbs.forEach((limb) => LightningArc.trace(ctx, limb));
    }
    ctx.restore();
  }
}
