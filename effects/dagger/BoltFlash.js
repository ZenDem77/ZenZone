import { DAGGER_BOLT, DAGGER_COLORS } from '../../data/dagger/effects.js';
import { BoltArt } from './BoltArt.js';

const { band: BAND } = DAGGER_BOLT;

export class BoltFlash {
  constructor(from, to, { seed = 1, size = 1, offshoots = 0, dark = false, owner = null, over = false } = {}) {
    this.bolt = BoltArt.strike(from, to, { seed, size });
    this.forks = BoltArt.branches(this.bolt, { seed, count: offshoots });
    Object.assign(this, { dark, owner, over });
  }

  get alive() {
    return !BoltArt.gone(this.bolt) || (this.dark && this.bolt.age < BAND.life);
  }

  update(realDt) {
    for (const bolt of [this.bolt, ...this.forks]) BoltArt.pass(bolt, realDt);
  }

  get strength() {
    return this.owner?.hushed ?? 1;
  }

  renderUnder(ctx) {
    if (!this.dark) return;
    const left = Math.max(0, 1 - this.bolt.age / BAND.life);
    ctx.save();
    ctx.globalAlpha *= BAND.opacity * left ** 1.2 * this.strength;
    BoltArt.fill(ctx, this.bolt.points, BAND.wide * (1 + (1 - left) * 0.8), DAGGER_COLORS.smoke);
    ctx.restore();
  }

  draw(ctx) {
    const { strength } = this;
    for (const fork of this.forks) BoltArt.render(ctx, fork, strength);
    BoltArt.render(ctx, this.bolt, strength, { dark: this.dark });
  }

  render(ctx) {
    if (!this.over) this.draw(ctx);
  }

  renderOver(ctx) {
    if (this.over) this.draw(ctx);
  }
}
