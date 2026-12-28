import { FlameHop } from '../../effects/mage/FlameHop.js';
import { ElementSystem } from '../../systems/ElementSystem.js';
import { ClassPassive } from './ClassPassive.js';

export class WildfireHeart extends ClassPassive {
  onKill(enemy, clock, world) {
    const stacks = ElementSystem.stacks(enemy, 'burn');
    if (stacks === 0 || !this.player.alive) return;
    const { spread, radius } = this.settings;
    const far = (other) => Math.hypot(other.x - enemy.x, other.y - enemy.y);
    const near = world.enemies.filter((other) => other !== enemy && !other.isBody && other.alive && !other.sheltered && far(other) <= radius + other.radius).sort((a, b) => far(a) - far(b)).slice(0, spread);
    if (near.length === 0) return;
    const { elements } = this.player;
    near.forEach((other) => {
      elements.add(other, stacks, world);
      world.effects.add(new FlameHop(enemy, other, elements.rules));
    });
    world.sound('fireHop', { at: enemy });
  }
}
