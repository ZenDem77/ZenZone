import { CONFIG } from '../data/config.js';
import { WholeNumber } from '../systems/WholeNumber.js';

export class DamageNumber {
  constructor({ target, x, y, value, style, size, drift, wait = 0 }) {
    this.target = target;
    this.x = x;
    this.y = y;
    this.text = typeof value === 'string' ? value : WholeNumber.text(value);
    this.style = style;
    this.size = size;
    this.drift = drift;
    this.age = -wait;
  }

  get settings() {
    return CONFIG.damageNumbers;
  }

  get alive() {
    return this.age < this.settings.lifetime;
  }

  update(realDt) {
    this.age += realDt;
  }

  scale() {
    const keys = this.style.pop;
    if (this.age >= keys[keys.length - 1].time) return keys[keys.length - 1].scale;
    const index = keys.findIndex((key) => key.time > this.age);
    const from = keys[index - 1];
    const to = keys[index];
    const progress = (this.age - from.time) / (to.time - from.time);
    const eased = 1 - (1 - progress) ** 2;
    return from.scale + (to.scale - from.scale) * eased;
  }

  opacity() {
    const { lifetime, fadeStart } = this.settings;
    if (this.age <= fadeStart) return 1;
    return Math.max(0, 1 - (this.age - fadeStart) / (lifetime - fadeStart));
  }

  render(ctx) {
    if (this.age < 0) return;
    const { lifetime, rise, outlineWidth, outlineColor } = this.settings;
    const progress = Math.min(1, this.age / lifetime);
    const eased = 1 - (1 - progress) ** 2;
    const scale = this.scale();
    if (scale <= 0) return;
    ctx.save();
    ctx.globalAlpha = this.opacity();
    ctx.translate(this.x + this.drift * eased, this.y - rise * eased);
    ctx.scale(scale, scale);
    ctx.font = `bold ${this.size}px ${CONFIG.theme.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = outlineWidth * 2;
    ctx.strokeStyle = outlineColor;
    ctx.fillStyle = this.style.color;
    ctx.strokeText(this.text, 0, 0);
    ctx.fillText(this.text, 0, 0);
    ctx.restore();
  }
}
