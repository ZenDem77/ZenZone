import { CONFIG } from '../data/config.js';

export class DamageSystem {
  static deal(attacker, target, { attackType = 'normal', clock, flat = null, world = null, multiplier = 1 }) {
    const amount = flat ?? DamageSystem.calculate(attacker, target, attackType, multiplier);
    target.takeDamage(amount, clock, attacker);
    world?.damageNumbers?.spawn({ attacker, target, amount, attackType, player: world.player });
    return amount;
  }

  static compensatedHp(hp, baseDefense, scaledDefense) {
    const { defenseScale } = CONFIG.damage;
    return hp * (defenseScale + baseDefense) / (defenseScale + scaledDefense);
  }

  static calculate(attacker, target, attackType, multiplier = 1) {
    const rules = CONFIG.damage;
    const effectiveDefense = target.stat('defense') * (1 - attacker.stat('penetration'));
    const levelFactor = Math.min(
      Math.max(1 + rules.levelFactorPerLevel * (attacker.level - target.level), rules.levelFactorMin),
      rules.levelFactorMax,
    );
    const raw = attacker.stat('damage') * rules.multipliers[attackType] * multiplier * levelFactor
      * rules.defenseScale / (rules.defenseScale + effectiveDefense);
    return Math.max(rules.minDamage, raw);
  }
}
