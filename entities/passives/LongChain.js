import { TargetLock } from '../../systems/TargetLock.js';
import { ClassPassive } from './ClassPassive.js';

export class LongChain extends ClassPassive {
  nearest(place, world) {
    const near = world.enemies.filter((enemy) => TargetLock.canTake(enemy) && TargetLock.gap(place, enemy) <= this.settings.reach);
    return near.reduce((best, enemy) => (best && TargetLock.gap(place, best) <= TargetLock.gap(place, enemy) ? best : enemy), null);
  }
}
