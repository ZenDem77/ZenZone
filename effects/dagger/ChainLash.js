import { DAGGER_DOMAIN_CUTS } from '../../data/dagger/place.js';
import { ChainLine } from '../../entities/dagger/ChainLine.js';
import { Easing } from '../../cinematics/Easing.js';

const { far: FAR, life: LIFE, fly: FLY, size: SIZE, spacing: SPACING, wave: WAVE } = DAGGER_DOMAIN_CUTS.lash;

export class ChainLash {
  constructor({ x, y }, angle, { side = 1, colors, owner = null }) {
    Object.assign(this, { x, y, angle, side, colors, owner });
    this.age = 0;
  }

  get alive() {
    return this.age < LIFE;
  }

  update(realDt) {
    this.age += realDt;
  }

  render(ctx) {
    const tip = Math.min(1, this.age / FLY);
    const left = 1 - Easing.clamp01((this.age - FLY) / (LIFE - FLY));
    const from = (1 - left) ** 1.4 * 0.9;
    if (tip - from < 0.04) return;
    const bend = WAVE * (1 - tip * 0.5) * left;
    const pointAt = (t) => ({ x: -FAR + FAR * 2 * t, y: Math.sin(t * Math.PI * 2) * bend * this.side });
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);
    ctx.globalAlpha *= Math.min(1, left * 1.6) * (this.owner?.hushed ?? 1);
    ChainLine.along(ctx, pointAt, Math.max(3, Math.round((FAR * 2 * (tip - from)) / SPACING)), SIZE, this.colors, { from, to: tip });
    ctx.restore();
  }
}
