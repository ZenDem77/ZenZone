import { CONFIG } from '../data/config.js';
import { DamageSystem } from './DamageSystem.js';

export class CombatSystem {
  static resolveHit(attacker, target, { attackType = 'normal', clock, world, direction = null, multiplier = 1 }) {
    if (!target.alive) return { outcome: 'ignored', amount: 0 };
    if (target.isInvincible?.(clock)) {
      target.onDashAvoid?.(attackType, clock, world);
      return { outcome: 'avoided', amount: 0 };
    }
    if (attackType === 'gold' && target.tryDefend?.(attacker, clock, world)) return { outcome: 'defended', amount: 0 };
    const amount = DamageSystem.deal(attacker, target, { attackType, clock, world, multiplier });
    const effects = CONFIG.combat.hitEffects[attackType];
    const targetIsPlayer = target === world?.player;
    const stunSound = targetIsPlayer && (attackType === 'red' || attackType === 'gold');
    world?.sound(stunSound ? `${attackType}Stun` : targetIsPlayer ? 'hurt' : 'hit');
    if (attackType === 'normal' && attacker === world?.player) target.recoil?.(direction ?? CombatSystem.directionBetween(attacker, target), clock);
    const stagger = targetIsPlayer ? effects.stagger : effects.enemyStagger ?? effects.stagger;
    if (stagger > 0 && target.applyStagger) {
      target.applyStagger(clock, stagger, { type: attackType, direction: direction ?? CombatSystem.directionBetween(attacker, target), world });
    }
    if (effects.knockback && target.alive) {
      world?.playGoldImpact?.(target, direction ?? CombatSystem.directionBetween(attacker, target), amount);
    }
    return { outcome: 'hit', amount };
  }

  static resolveMiss(attackType, target, { clock, world }) {
    if (attackType === 'normal' || !target.alive || !target.dashedRecently?.(clock)) return;
    target.onDashAvoid(attackType, clock, world);
  }

  static directionBetween(from, to) {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const length = Math.hypot(dx, dy);
    return length === 0 ? { x: 1, y: 0 } : { x: dx / length, y: dy / length };
  }

  static circlesOverlap(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y) < a.radius + b.radius;
  }

  static circleInArc(origin, facing, reach, arcDegrees, target) {
    const dx = target.x - origin.x;
    const dy = target.y - origin.y;
    const distance = Math.hypot(dx, dy);
    if (distance - target.radius > reach) return false;
    if (distance <= target.radius) return true;
    const angleToTarget = Math.atan2(dy, dx);
    const offset = Math.abs(Math.atan2(Math.sin(angleToTarget - facing), Math.cos(angleToTarget - facing)));
    const halfArc = (arcDegrees * Math.PI) / 360;
    return offset <= halfArc + Math.asin(Math.min(1, target.radius / distance));
  }
}
