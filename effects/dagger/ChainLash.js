import { DAGGER_DOMAIN_CUTS } from '../../data/dagger/place.js';
import { ChainLine } from '../../entities/dagger/ChainLine.js';
import { Easing } from '../../cinematics/Easing.js';

const { life: LIFE, fly: FLY, size: SIZE, spacing: SPACING, wave: WAVE } = DAGGER_DOMAIN_CUTS.lash;

export class ChainLash {
  constructor(from, target, { side = 1, colors, owner = null }) {
    Object.assign(this, { from: { x: from.x, y: from.y }, target, side, colors, owner });
    this.age = 0;
  }

  get alive() {
    return this.age < LIFE;
  }

  update(realDt) {
    this.age += realDt;
  }

  render(ctx) {
    const { from, target } = this;
    const flown = Math.min(1, this.age / FLY);
    const gone = Easing.clamp01((this.age - FLY) / (LIFE - FLY));
    const [dx, dy] = [target.x - from.x, target.y - from.y];
    const long = Math.hypot(dx, dy);
    const angle = Math.atan2(dy, dx);
    const bend = WAVE * (1 - flown * 0.6) * (1 - gone) ** 2 * this.side;
    const pointAt = (t) => ({ x: long * t, y: Math.sin(t * Math.PI * 2) * bend * (1 - t) });
    const tail = gone ** 2 * 0.95;
    if (flown - tail < 0.03) return;
    ctx.save();
    ctx.translate(from.x, from.y);
    ctx.rotate(angle);
    ctx.globalAlpha *= Math.min(1, (1 - gone) * 2) * (this.owner?.hushed ?? 1);
    ChainLine.along(ctx, pointAt, Math.max(3, Math.round((long * (flown - tail)) / SPACING)), SIZE, this.colors, { from: tail, to: flown });
    ctx.restore();
  }
}
