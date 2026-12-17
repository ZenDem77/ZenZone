import { CONFIG } from '../data/config.js';

export class PierceText {
  constructor(target, count, settings) {
    this.target = target;
    this.count = count;
    this.settings = settings;
    this.age = 0;
  }

  get alive() {
    return this.age < this.settings.lifetime;
  }

  dismiss() {
    this.age = this.settings.lifetime;
  }

  update(realDt) {
    this.age += realDt;
  }

  scale() {
    const { pop } = this.settings;
    if (this.age >= pop.duration) return 1;
    const progress = this.age / pop.duration;
    return pop.scale + (1 - pop.scale) * (1 - (1 - progress) ** 2);
  }

  opacity() {
    const { lifetime, fadeStart } = this.settings;
    if (this.age <= fadeStart) return 1;
    return Math.max(0, 1 - (this.age - fadeStart) / (lifetime - fadeStart));
  }

  renderOver(ctx) {
    if (!this.alive) return;
    const { size, color, outlineWidth, offset, drift, lifetime } = this.settings;
    const progress = Math.min(1, this.age / lifetime);
    const eased = 1 - (1 - progress) ** 2;
    const scale = this.scale();
    ctx.save();
    ctx.globalAlpha = this.opacity();
    ctx.translate(this.target.x, this.target.y + this.target.radius + offset + drift * eased);
    ctx.scale(scale, scale);
    ctx.font = `bold ${size}px ${CONFIG.theme.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = outlineWidth;
    ctx.strokeStyle = CONFIG.theme.outline;
    const text = `PIERCE x${this.count}`;
    ctx.strokeText(text, 0, 0);
    ctx.fillStyle = color;
    ctx.fillText(text, 0, 0);
    ctx.restore();
  }
}
