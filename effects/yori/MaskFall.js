import { Easing } from '../../cinematics/Easing.js';
import { YORI_MASK_FALL } from '../../data/yori/look.js';
import { MaskArt } from '../../render/bosses/MaskArt.js';

export class MaskFall {
  constructor({ x, y, radius }) {
    Object.assign(this, { x, y, radius, age: 0 });
  }

  get alive() {
    return this.age < YORI_MASK_FALL.time;
  }

  update(dt) {
    this.age += dt;
  }

  renderUnder() {}

  renderOver(ctx) {
    const { time, reach, rise, fade, drop, turns } = YORI_MASK_FALL;
    const fall = Easing.clamp01(this.age / (time * 0.45));
    const hop = Easing.clamp01((this.age - time * 0.45) / (time * 0.2));
    ctx.save();
    ctx.globalAlpha = 1 - Easing.clamp01((this.age - fade) / (time - fade));
    ctx.translate(this.x + reach * (fall * 0.8 + hop * 0.2), this.y + this.radius * drop * fall * fall - Math.sin(fall * Math.PI) * rise - Math.sin(hop * Math.PI) * rise * 0.18);
    ctx.rotate((fall + hop * 0.15) * turns);
    ctx.scale(this.radius, this.radius);
    MaskArt.fallen(ctx);
    ctx.restore();
  }
}
