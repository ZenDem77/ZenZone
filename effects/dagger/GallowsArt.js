import { DAGGER_DOMAIN_CUTS } from '../../data/dagger/place.js';
import { ChainLine } from '../../entities/dagger/ChainLine.js';
import { Easing } from '../../cinematics/Easing.js';

const { chains: CHAINS, wide: WIDE, rise: RISE, life: LIFE, pull: PULL, size: SIZE } = DAGGER_DOMAIN_CUTS.finish.gallows;

export class GallowsArt {
  constructor({ x, y, radius }, { colors, owner = null }) {
    Object.assign(this, { x, y, radius, colors, owner });
    this.age = 0;
    this.roots = Array.from({ length: CHAINS }, (_, index) => ((index - (CHAINS - 1) / 2) / ((CHAINS - 1) / 2)) * (WIDE + radius * 0.5));
  }

  get alive() {
    return this.age < LIFE;
  }

  update(realDt) {
    this.age += realDt;
  }

  renderUnder(ctx) {
    const shot = Easing.out(Easing.clamp01(this.age / PULL));
    const left = 1 - Easing.clamp01((this.age - PULL * 2) / (LIFE - PULL * 2));
    const taut = Math.sin(this.age * 60) * 2.4 * left ** 3;
    ctx.save();
    ctx.translate(this.x, this.y + this.radius * 0.5);
    ctx.globalAlpha *= left * (this.owner?.hushed ?? 1);
    this.roots.forEach((root) => {
      const top = -RISE - this.radius;
      const pointAt = (t) => ({ x: root * (1 - 0.72 * t) + taut * Math.sin(t * Math.PI), y: top * t * shot });
      ChainLine.along(ctx, pointAt, 22, SIZE, this.colors);
    });
    ctx.restore();
  }
}
