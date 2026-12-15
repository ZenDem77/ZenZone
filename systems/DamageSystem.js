import { CONFIG } from '../data/config.js';

export class DamageSystem {
  static deal(attacker, target, { attackType = 'normal', clock }) {
    const rules = CONFIG.damage;
    const effectiveDefense = target.stat('defense') * (1 - attacker.stat('penetration'));
    const levelFactor = Math.min(
      Math.max(1 + rules.levelFactorPerLevel * (attacker.level - target.level), rules.levelFactorMin),
      rules.levelFactorMax,
    );
    const raw = attacker.stat('damage') * rules.multipliers[attackType] * levelFactor
      * rules.defenseScale / (rules.defenseScale + effectiveDefense);
    const amount = Math.max(rules.minDamage, raw);
    target.takeDamage(amount, clock, attacker);
    return amount;
  }
}
