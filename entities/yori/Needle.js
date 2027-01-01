import { BladeArt } from '../../render/bosses/BladeArt.js';
import { Projectile } from '../Projectile.js';

export class Needle extends Projectile {
  render(ctx) {
    BladeArt.needle(ctx, this);
  }
}
