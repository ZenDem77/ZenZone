import { IceShards } from '../../effects/mage/IceShards.js';
import { CombatSystem } from '../../systems/CombatSystem.js';
import { ElementSystem } from '../../systems/ElementSystem.js';
import { ClassPassive } from './ClassPassive.js';

const QUIET = ['burst', 'burn'];

export class Shatter extends ClassPassive {
  onHit(enemy, attackType, clock, world) {
    if (QUIET.includes(attackType) || ElementSystem.stacks(enemy, 'ice') === 0) return;
    const { player } = this;
    const share = player.elements.crack(enemy);
    const { multiplier, others, radius } = this.settings;
    const point = { x: enemy.x, y: enemy.y };
    if (enemy.alive) CombatSystem.resolveHit(player, enemy, { attackType: 'burst', clock, world, multiplier: multiplier * share });
    world.enemies.filter((other) => other !== enemy && !other.isBody && other.alive && Math.hypot(other.x - point.x, other.y - point.y) < radius + other.radius).forEach((other) => {
      CombatSystem.resolveHit(player, other, { attackType: 'burst', clock, world, multiplier: others * share, source: point, direction: CombatSystem.directionBetween(point, other) });
    });
    world.effects.add(new IceShards(point, enemy.radius, radius, this.settings, share));
    world.playHeavyImpact({ hitStop: this.settings.hitStop * share, shake: this.settings.shake });
    world.sound('iceBreak', { at: point, gain: 0.7 + 0.3 * share, pitch: 1.12 - 0.12 * share });
  }
}
