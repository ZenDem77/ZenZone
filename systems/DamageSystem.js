import { CONFIG } from '../data/config.js';

const CALM = ['idle', 'returning'];

export class DamageSystem {
  static deal(attacker, target, { attackType = 'normal', clock, flat = null, world = null, multiplier = 1, leaves = 0 }) {
    if (target.beyondHarm || target.refuseHarm?.(clock, world)) return 0;
    const sneaks = flat === null && target.isOffGuard === true && attacker !== null && attacker === world?.player;
    const boost = sneaks ? multiplier * CONFIG.damage.sneakMultiplier * (attacker.title?.sneakScale() ?? 1) : multiplier;
    const bonus = (attacker?.passive?.damageDealt(target) ?? 1) * (target.passive?.damageTaken() ?? 1) * (1 + (target.vulnerableBonus ?? 0)) * (attacker?.blessings?.damageDealt(attackType, target) ?? 1) * (attacker?.title?.damageDealt(target) ?? 1);
    const full = flat ?? DamageSystem.calculate(attacker, target, attackType, boost * bonus);
    const worth = flat === null && attackType !== 'ultimate' ? full / DamageSystem.calculate(attacker, target, 'normal') : 0;
    if (target.isBody) return target.take({ attacker, amount: flat === null ? full : full * (1 + target.vulnerableBonus), attackType, clock, worth });
    const unshielded = target.pathSkill?.absorb(full, clock, world) ?? full;
    const taken = target.ultimate?.absorb(unshielded, clock, world) ?? unshielded;
    const kept = Math.max(leaves, target.floorFor?.(attackType) ?? target.leastHp ?? 0);
    const softened = kept > 0 ? Math.min(taken, Math.max(0, target.hp - kept)) : taken;
    const spared = target.blessings?.survive(softened, clock, world) ?? softened;
    const stood = target.title?.survive(spared, clock, world) ?? spared;
    const refused = target.notDoneYet?.survive(stood, clock, world) ?? stood;
    const amount = target.totem?.survive(refused, clock, world) ?? refused;
    if (worth > 0) attacker?.ultimate?.gain(worth, target, clock);
    const calm = CALM.includes(target.state);
    target.takeDamage(amount, clock, attacker);
    target.stun?.note(amount, attackType);
    if (world && attacker) attacker.unseen?.provoke(target, world, calm);
    if (world && attacker) attacker.dread?.provoke(target, world, calm);
    if (attackType !== 'burn') attacker?.noteCombat?.(clock);
    target.noteCombat?.(clock);
    if (amount <= 0 && target.immune) DamageSystem.refuse(target, world);
    if (amount > 0) world?.damageNumbers?.spawn({ attacker, target, amount, attackType, player: world.player });
    if (sneaks) world.onSneakHit?.(target);
    return amount;
  }

  static refuse(target, world) {
    world?.damageNumbers?.refuse(target);
    world?.sound(CONFIG.damageNumbers.immune.sound, { at: target });
  }

  static drain(target, amount, { leaves = 1 } = {}) {
    const taken = Math.max(0, Math.min(amount, target.hp - leaves));
    target.hp -= taken;
    return taken;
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
      Math.max(1 + rules.levelFactorPerLevel * (attacker.level - target.level), target.weakestHit ?? rules.levelFactorMin),
      rules.levelFactorMax,
    );
    const mitigation = DamageSystem.mitigation(target.stat('defense'), attacker.stat('penetration'), target.level);
    const share = attacker.ownMultipliers?.[attackType] ?? rules.multipliers[attackType];
    const raw = attacker.stat('damage') * share * multiplier * levelFactor * mitigation;
    return Math.max(rules.minDamage, raw);
  }
}
