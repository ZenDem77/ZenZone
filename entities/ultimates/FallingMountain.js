import { BEASTS } from '../../data/beasts.js';
import { BeastUltimate } from './BeastUltimate.js';

export class FallingMountain extends BeastUltimate {
  land(clock, world) {
    super.land(clock, world);
    const { beasts } = this.player;
    const { radius } = BEASTS.bear;
    const bear = beasts.guardian ?? this.player.callGuardian(world);
    if (!world.map.blocksEntity({ ...this.center, radius })) bear.moveTo(this.center);
  }
}
