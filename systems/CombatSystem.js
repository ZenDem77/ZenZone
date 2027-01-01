import { CONFIG } from '../data/config.js';
import { DamageSystem } from './DamageSystem.js';
import { TIER_PITCH } from '../data/sounds.js';

const OWN_SOUND = ['beast', 'burst'];

export class CombatSystem {
  static resolveHit(attacker, target, { attackType = 'normal', clock, world, direction = null, multiplier = 1, source = attacker, shot = attacker, moveId = null, countsAs, follows = false, effects = CONFIG.combat.hitEffects[attackType] }) {
    if (!target.alive || target.sheltered || target.beyondHarm) return { outcome: 'ignored', amount: 0 };
    if (attackType !== 'blue' && target.isInvincible?.(clock)) {
      target.onDashAvoid?.(attackType, clock, world);
      return { outcome: 'avoided', amount: 0 };
    }
    if (target.blocksHit?.(source, attackType, world)) return { outcome: 'blocked', amount: 0 };
    if (attackType === 'gold' && target.tryDefend?.(attacker, clock, world, shot)) {
      shot?.onDefended?.(clock, world);
      return { outcome: 'defended', amount: 0 };
    }
    if (target.refuseHarm?.(clock, world)) return { outcome: 'immune', amount: 0 };
    if (target.driftsPast?.(attackType, direction ?? CombatSystem.directionBetween(source, target), clock, world, attacker)) return { outcome: 'avoided', amount: 0 };
    const amount = DamageSystem.deal(attacker, target, { attackType, clock, world, multiplier, leaves: shot?.leavesFor?.(target) ?? 0 });
    const targetIsPlayer = target === world?.player;
    if (targetIsPlayer) {
      const stun = attackType === 'gold' ? 'goldStun' : 'redStun';
      world.sound(effects.stagger > 0 ? stun : 'hurt');
      attacker.landHit?.(world, { amount, moveId: moveId ?? shot.moveId ?? attacker.moveId });
      if (amount > 0) target.onHurt?.(attackType, clock, world);
    }
    else if (!OWN_SOUND.includes(attackType)) world?.sound(CombatSystem.hitSound(attacker, attackType, target), { at: target, pitch: TIER_PITCH[target.tierId] });
    if (attackType === 'normal' && attacker === world?.player) target.recoil?.(direction ?? CombatSystem.directionBetween(attacker, target), clock);
    if (target.alive && !follows) target.struck?.(attackType, clock, world, countsAs);
    const stagger = targetIsPlayer ? effects.stagger * (attacker.stunShare ?? 1) : effects.enemyStagger ?? effects.stagger;
    if (stagger > 0 && target.applyStagger) {
      target.applyStagger(clock, stagger, { type: attackType, direction: direction ?? CombatSystem.directionBetween(attacker, target), world });
    }
    if (effects.knockback && target.alive) {
      world?.playGoldImpact?.(target, direction ?? CombatSystem.directionBetween(attacker, target), amount);
    }
    attacker?.hitLanded?.(target, attackType, clock, world);
    return { outcome: 'hit', amount };
  }

  static strengthSound(fraction) {
    const { gain, pitch } = CONFIG.audio.heavyStrength;
    return { gain: gain.min + (gain.max - gain.min) * fraction, pitch: pitch.min + (pitch.max - pitch.min) * fraction };
  }

  static hitSound(attacker, attackType, target = null) {
    const sounds = attacker?.classDef?.sounds ?? {};
    if (attackType === 'heavy') return sounds.heavy ?? 'heavyHit';
    if (attackType !== 'normal') return sounds[attackType] ?? 'hit';
    return sounds.on?.[target?.tier?.material] ?? sounds.hit ?? 'hit';
  }

  static resolveMiss(attackType, target, { clock, world, reaches }) {
    if (attackType === 'normal' || !target.alive || !target.dodgeSpots?.(clock).some(reaches)) return false;
    target.onDashAvoid(attackType, clock, world);
    return true;
  }

  static directionBetween(from, to) {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const length = Math.hypot(dx, dy);
    return length === 0 ? { x: 1, y: 0 } : { x: dx / length, y: dy / length };
  }

  static leaders(targets) {
    const whole = targets.filter(({ isBody }) => !isBody);
    return whole.length ? whole : targets;
  }

  static apart(targets) {
    return targets.filter(({ isBody, head }) => !isBody || !targets.includes(head));
  }

  static anyPart(target, touches) {
    return target.parts ? target.parts.some(touches) : touches(target);
  }

  static circlesOverlap(a, b) {
    if (b.parts) return b.parts.some((part) => CombatSystem.circlesOverlap(a, part));
    return Math.hypot(a.x - b.x, a.y - b.y) < a.radius + b.radius;
  }

  static circleInLane(origin, facing, { length, width }, target) {
    if (target.parts) return target.parts.some((part) => CombatSystem.circleInLane(origin, facing, { length, width }, part));
    const dx = target.x - origin.x;
    const dy = target.y - origin.y;
    const along = dx * Math.cos(facing) + dy * Math.sin(facing);
    const across = Math.abs(dy * Math.cos(facing) - dx * Math.sin(facing));
    return along > -target.radius && along < length + target.radius && across < width / 2 + target.radius;
  }

  static circleInArc(origin, facing, reach, arcDegrees, target) {
    if (target.parts) return target.parts.some((part) => CombatSystem.circleInArc(origin, facing, reach, arcDegrees, part));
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
