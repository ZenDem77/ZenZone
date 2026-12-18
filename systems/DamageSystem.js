import { CONFIG } from '../data/config.js';

export class DamageSystem {
  static deal(attacker, target, { attackType = 'normal', clock, flat = null, world = null, multiplier = 1 }) {
    const amount = flat ?? DamageSystem.calculate(attacker, target, attackType, multiplier);
    target.takeDamage(amount, clock, attacker);
    attacker?.noteCombat?.(clock);
    target.noteCombat?.(clock);
    world?.damageNumbers?.spawn({ attacker, target, amount, attackType, player: world.player });
    return amount;
  }

  static defenseConstant(level) {
    const growthLevel = Math.min(level, CONFIG.statGrowth.maxGrowthLevel);
    return CONFIG.damage.defenseConstant * CONFIG.statGrowth.statGrowthRate ** (growthLevel - 1);
  }

  static mitigation(defense, penetration, defenderLevel) {
    const constant = DamageSystem.defenseConstant(defenderLevel);
    return constant / (constant + defense * (1 - penetration));
  }

  static calculate(attacker, target, attackType, multiplier = 1) {
    const rules = CONFIG.damage;
    const levelFactor = Math.min(
      Math.max(1 + rules.levelFactorPerLevel * (attacker.level - target.level), rules.levelFactorMin),
      rules.levelFactorMax,
    );
    const mitigation = DamageSystem.mitigation(target.stat('defense'), attacker.stat('penetration'), target.level);
    const raw = attacker.stat('damage') * rules.multipliers[attackType] * multiplier * levelFactor * mitigation;
    return Math.max(rules.minDamage, raw);
  }
}
