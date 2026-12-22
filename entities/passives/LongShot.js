import { ClassPassive } from './ClassPassive.js';

export class LongShot extends ClassPassive {
  isFar(origin, target) {
    return Math.hypot(target.x - origin.x, target.y - origin.y) > this.settings.distance;
  }

  arrowDamage(origin, target) {
    return this.isFar(origin, target) ? 1 + this.settings.bonus : 1;
  }

  onArrowHit(origin, target, world) {
    if (!this.isFar(origin, target)) return;
    world.effects.ring(target.x, target.y, this.settings.color, this.settings.ring);
    world.sound('longShot', { at: target });
  }
}
