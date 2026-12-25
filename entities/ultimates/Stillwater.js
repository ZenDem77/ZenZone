import { CombatSystem } from '../../systems/CombatSystem.js';
import { Ultimate } from './Ultimate.js';

export class Stillwater extends Ultimate {
  aim(world) {
    super.aim(world);
    const half = this.settings.length / 2;
    this.center = { x: this.origin.x + Math.cos(this.angle) * half, y: this.origin.y + Math.sin(this.angle) * half };
  }

  covers(enemy) {
    return CombatSystem.circleInLane(this.origin, this.angle, this.settings, enemy);
  }

  land(clock, world) {
    this.world = world;
    super.land(clock, world);
    this.world = null;
  }

  affect(enemy, clock) {
    const { elements } = this.player;
    elements.freeze(enemy, elements.rules.max, this.settings.freeze, clock, this.world, { always: true });
  }
}
