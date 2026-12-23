import { CONFIG } from '../data/config.js';

export class ShieldOutline {
  constructor(bar) {
    this.bar = bar;
    this.reset();
  }

  get settings() {
    return CONFIG.hud.shieldOutline;
  }

  reset() {
    this.full = 0;
    this.left = 0;
    this.shown = 0;
    this.hitAge = Infinity;
    this.opacity = 0;
  }

  get fraction() {
    return this.full > 0 ? this.left / this.full : 0;
  }

  update(realDt, { left, max }) {
    const { ease, fade } = this.settings;
    this.hitAge += realDt;
    if (left > 0) {
      const fresh = this.left <= 0;
      if (fresh) this.reset();
      this.full = Math.max(this.full, max, left);
      if (left < this.left) this.hitAge = 0;
      this.left = left;
      if (fresh) this.shown = this.fraction;
      this.opacity = 1;
    } else {
      this.left = 0;
      this.opacity = Math.max(0, this.opacity - realDt / fade);
    }
    this.shown += (this.fraction - this.shown) * Math.min(1, realDt * ease);
  }

  render(ctx) {
    if (this.opacity <= 0) return;
    const { color, hitColor, hitFlash, width, offset, track, back } = this.settings;
    const { centerX, y, height } = this.bar;
    const left = centerX - this.bar.width / 2 - offset;
    const span = this.bar.width + offset * 2;
    ctx.save();
    ctx.globalAlpha *= this.opacity;
    this.trace(ctx, left, y - offset, span, height + offset * 2);
    ctx.strokeStyle = back;
    ctx.lineWidth = width + 2;
    ctx.stroke();
    ctx.save();
    ctx.globalAlpha *= track;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
    ctx.restore();
    ctx.beginPath();
    ctx.rect(left - width, y - offset - width, (span + width * 2) * this.shown, height + (offset + width) * 2);
    ctx.clip();
    this.trace(ctx, left, y - offset, span, height + offset * 2);
    ctx.strokeStyle = this.hitAge < hitFlash ? hitColor : color;
    ctx.lineWidth = width;
    ctx.stroke();
    ctx.restore();
  }

  trace(ctx, x, y, width, height) {
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, height / 2);
  }
}
