import { CONFIG } from '../data/config.js';
import { CLASSES } from '../data/classes.js';
import { ENEMY_STAT_TARGETS } from '../data/enemies.js';
import { DamageSystem } from './DamageSystem.js';
import { WholeNumber } from './WholeNumber.js';

export class StatSystem {
  static growthLevel(level) {
    return Math.min(level, CONFIG.statGrowth.maxGrowthLevel);
  }

  static growthFactor(level) {
    return CONFIG.statGrowth.statGrowthRate ** (StatSystem.growthLevel(level) - 1);
  }

  static hpText(entity) {
    return `HP ${WholeNumber.text(entity.hp)} / ${WholeNumber.text(entity.maxHp)}`;
  }

  static levelParts(classDef, key, level) {
    const { bases, penetrationCap, maxGrowthLevel } = CONFIG.statGrowth;
    if (key in bases) {
      const base = bases[key] * classDef.statMultipliers[key];
      return { base, growth: base * (StatSystem.growthFactor(level) - 1) };
    }
    if (key === 'penetration') return { base: 0, growth: (penetrationCap * (StatSystem.growthLevel(level) - 1)) / (maxGrowthLevel - 1) };
    return { base: classDef.stats[key], growth: 0 };
  }

  static levelValue(classDef, key, level) {
    const { base, growth } = StatSystem.levelParts(classDef, key, level);
    return base + growth;
  }

  static breakdown(entity, key) {
    const { base, growth } = StatSystem.levelParts(entity.classDef, key, entity.level);
    const modifiers = (entity.modifiers ?? []).filter((modifier) => modifier.stat === key);
    const flat = modifiers.filter((modifier) => modifier.type === 'flat');
    const percent = modifiers.filter((modifier) => modifier.type === 'percent');
    const sum = (list) => list.reduce((total, modifier) => total + modifier.value, 0);
    const raw = (base + growth + sum(flat)) * (1 + sum(percent));
    const total = key === 'penetration' ? Math.min(raw, CONFIG.statGrowth.penetrationCap) : raw;
    return { base, growth, flat, percent, total };
  }

  static value(entity, key) {
    return StatSystem.breakdown(entity, key).total;
  }

  static addModifier(entity, modifier) {
    entity.modifiers = [...(entity.modifiers ?? []), { ...modifier }];
  }

  static removeSource(entity, source) {
    entity.modifiers = (entity.modifiers ?? []).filter((modifier) => modifier.source !== source);
  }

  static referenceStats(level) {
    const typical = { statMultipliers: CONFIG.statGrowth.reference };
    return Object.fromEntries(['damage', 'maxHp', 'defense', 'penetration'].map((key) => [key, StatSystem.levelValue(typical, key, level)]));
  }

  static referenceHit(level, defense) {
    const { damage, penetration } = StatSystem.referenceStats(level);
    return damage * CONFIG.damage.multipliers.normal * DamageSystem.mitigation(defense, penetration, level);
  }

  static enemyStats(tierId, level, difficulty) {
    const targets = ENEMY_STAT_TARGETS[tierId];
    if (!targets) return {};
    const reference = StatSystem.referenceStats(level);
    const normal = CONFIG.damage.multipliers.normal;
    const defense = reference.defense * targets.defenseMultiplier;
    const scale = StatSystem.enemyScale(tierId, level, difficulty);
    const stats = { defense };
    if (targets.playerHitsToKill) {
      const hit = StatSystem.referenceHit(level, defense);
      stats.hp = Math.max(1, Math.round(targets.playerHitsToKill * hit * scale.hp));
    }
    if (targets.enemyHitsToKill) {
      const perHit = reference.maxHp / targets.enemyHitsToKill;
      const multiplier = CONFIG.difficultyEnemyDamageMultiplier[difficulty] ?? 1;
      stats.damage = perHit / (normal * DamageSystem.mitigation(reference.defense, 0, level)) * multiplier * scale.damage;
    }
    return stats;
  }

  static enemyScale(tierId, level, difficulty) {
    const { enemyStatScale, softStart } = CONFIG.difficulty.levels[difficulty - 1] ?? {};
    const { hp, damage } = enemyStatScale?.[tierId] ?? { hp: 1, damage: 1 };
    if (!softStart || tierId === 'boss') return { hp, damage };
    const start = softStart.tiers[tierId] ?? softStart.dungeon;
    return { hp: hp * StatSystem.eased(softStart, start.hp, level), damage: damage * StatSystem.eased(softStart, start.damage, level) };
  }

  static eased({ from, to }, value, level) {
    return value + (1 - value) * Math.min(1, Math.max(0, (level - from) / (to - from)));
  }

  static killExp({ exp, expPerLevel }, level, { expMultiplier, softStart }) {
    const share = softStart ? StatSystem.eased(softStart, softStart.exp, level) : 1;
    return exp * expMultiplier * share * (1 + expPerLevel * (level - 1));
  }

  static zenStatLevel(difficulty) {
    return Math.round(CONFIG.boss.level * CONFIG.difficulty.levels[difficulty - 1].enemyScale);
  }

  static zenLevel(difficulty) {
    return CONFIG.difficulty.levels[difficulty - 1].zen?.level ?? StatSystem.zenStatLevel(difficulty);
  }

  static enemyTier(tierId, tier, level, difficulty) {
    const { difficulties, tiers } = CONFIG.damage.early;
    const multipliers = difficulties.includes(difficulty) ? tiers[tierId] : tier.multipliers;
    return { ...tier, ...StatSystem.enemyStats(tierId, level, difficulty), weakestHit: StatSystem.weakestHit(difficulty), multipliers };
  }

  static weakestHit(difficulty) {
    return 1 - CONFIG.difficulty.levels[difficulty - 1].maxLevelLoss;
  }

  static format(key, value) {
    const stat = CONFIG.stats.find((entry) => entry.key === key);
    if (stat?.unit === '%') return `${Number((value * 100).toFixed(1))}%`;
    if (stat?.unit === 's') return `${Number(value.toFixed(2))}s`;
    return WholeNumber.text(value);
  }

  static gain(key, from, to) {
    if (from === to) return null;
    if (CONFIG.stats.find((stat) => stat.key === key)?.unit) return `+${StatSystem.format(key, to - from)}`;
    const gained = WholeNumber.up(to) - WholeNumber.up(from);
    return gained === 0 ? null : `+${WholeNumber.text(gained)}`;
  }

  static printDebug() {
    CONFIG.statDebugLevels.forEach((level) => {
      console.log(`Stats at level ${level}`);
      console.table(Object.fromEntries(CLASSES.map((classDef) => [
        classDef.name,
        Object.fromEntries(CONFIG.stats.map((stat) => [stat.label, StatSystem.format(stat.key, StatSystem.levelValue(classDef, stat.key, level))])),
      ])));
      const rows = {};
      CONFIG.difficulty.levels.forEach((difficulty, index) => {
        Object.keys(ENEMY_STAT_TARGETS).filter((tierId) => ENEMY_STAT_TARGETS[tierId].playerHitsToKill && ENEMY_STAT_TARGETS[tierId].defenseMultiplier).forEach((tierId) => {
          const stats = StatSystem.enemyStats(tierId, level, index + 1);
          rows[`${difficulty.name} ${tierId}`] = { HP: WholeNumber.text(stats.hp), Damage: WholeNumber.text(stats.damage), Defense: WholeNumber.text(stats.defense) };
        });
      });
      console.table(rows);
    });
  }
}
