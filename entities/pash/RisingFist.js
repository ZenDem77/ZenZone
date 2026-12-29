import { FistArt } from '../../render/bosses/FistArt.js';
import { GroundHazard } from '../dungeon/GroundHazard.js';

export class RisingFist extends GroundHazard {
  constructor(owner, settings) {
    super(owner, { type: 'red', sound: 'pashRise', drawLanded: FistArt.rising, ...settings });
    this.alone = true;
  }

  render(ctx) {
    if (!this.landed) FistArt.lurking(ctx, this, Math.min(1, this.age / this.delay));
    super.render(ctx);
  }
}
