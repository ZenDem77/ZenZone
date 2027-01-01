import { BladeArt } from '../../render/bosses/BladeArt.js';
import { GroundHazard } from '../dungeon/GroundHazard.js';

export class FallingBlade extends GroundHazard {
  constructor(owner, settings) {
    super(owner, { ...settings, drawLanded: BladeArt.landed });
    this.blade = true;
  }

  render(ctx) {
    super.render(ctx);
    if (!this.landed) BladeArt.falling(ctx, this, this.age / this.delay);
  }
}
