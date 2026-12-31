import { StarArt } from '../../render/zen/StarArt.js';
import { Projectile } from '../Projectile.js';

export class StarShard extends Projectile {
  constructor({ share, seed, ...settings }) {
    super(settings);
    this.multiplier = share;
    this.seed = seed;
  }

  render(ctx) {
    StarArt.flying(ctx, this);
  }
}
