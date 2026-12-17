import { CONFIG } from '../data/config.js';

export class ExpGainText {
  constructor(player, amount) {
    this.player = player;
    this.amount = amount;
    this.age = 0;
    this.lifeAge = 0;
    this.sinceAdd = 0;
    this.bumpAge = Infinity;
    this.drift = (Math.random() * 2 - 1) * this.settings.drift;
  }

  get settings() {
    return CONFIG.expGainText;
  }

  get alive() {
    return this.lifeAge < this.settings.lifetime;
  }

  canMerge() {
    return this.alive && this.sinceAdd < this.settings.mergeWindow;
  }

  add(amount) {
    this.amount += amount;
    this.lifeAge = 0;
    this.sinceAdd = 0;
    this.bumpAge = 0;
  }

  update(realDt) {
    this.age += realDt;
    this.lifeAge += realDt;
    this.sinceAdd += realDt;
    this.bumpAge += realDt;
  }

  popScale() {
    const keys = this.settings.pop;
    const last = keys[keys.length - 1];
    if (this.age >= last.time) return last.scale;
    const index = keys.findIndex((key) => key.time > this.age);
    const from = keys[index - 1];
    const to = keys[index];
    const progress = (this.age - from.time) / (to.time - from.time);
    return from.scale + (to.scale - from.scale) * (1 - (1 - progress) ** 2);
  }

  bumpScale() {
    const { bump } = this.settings;
    if (this.bumpAge >= bump.duration) return 1;
    return 1 + (bump.scale - 1) * Math.sin(Math.PI * (this.bumpAge / bump.duration));
  }

  opacity() {
    const { lifetime, fadeStart } = this.settings;
    if (this.lifeAge <= fadeStart) return 1;
    return Math.max(0, 1 - (this.lifeAge - fadeStart) / (lifetime - fadeStart));
  }

  size() {
    const { baseSize, sizeBonus, sizeReference } = this.settings;
    return baseSize + sizeBonus * Math.min(this.amount / sizeReference, 1);
  }

  render(ctx) {
    const { offset, rise, lifetime, outlineWidth, expColor } = this.settings;
    const scale = this.popScale() * this.bumpScale();
    if (scale <= 0 || !this.alive) return;
    const progress = Math.min(1, this.age / lifetime);
    const eased = 1 - (1 - progress) ** 2;
    const text = `+${Math.round(this.amount)} EXP`;
    ctx.save();
    ctx.globalAlpha = this.opacity();
    ctx.translate(this.player.x + this.drift * eased, this.player.y - this.player.radius - offset - rise * eased);
    ctx.scale(scale, scale);
    ctx.font = `bold ${this.size()}px ${CONFIG.theme.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = outlineWidth * 2;
    ctx.strokeStyle = CONFIG.theme.outline;
    ctx.fillStyle = expColor;
    ctx.strokeText(text, 0, 0);
    ctx.fillText(text, 0, 0);
    ctx.restore();
  }
}
