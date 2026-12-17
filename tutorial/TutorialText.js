import { CONFIG } from '../data/config.js';
import { ENEMY_TIERS } from '../data/enemies.js';
import { TUTORIAL_DEFEND } from '../data/tutorial.js';
import { RichText } from './RichText.js';

export class TutorialText {
  static values(classDef = null, extra = {}) {
    const heavy = classDef?.heavy ?? CONFIG.classHeavy.melee;
    const attackSpeed = classDef?.stats.attackSpeed.base ?? CONFIG.classStats.melee.attackSpeed.base;
    return {
      weapon: (classDef?.weapon ?? 'Sword').toLowerCase(),
      dashCharges: CONFIG.dash.charges,
      dashCooldown: CONFIG.dash.cooldown,
      dashInvincibility: CONFIG.dash.invincibility,
      heavyCooldown: heavy.cooldown,
      chargeTime: heavy.chargeTime,
      maxMultiplier: CONFIG.heavyAttack.maxMultiplier.toFixed(1),
      tapThreshold: CONFIG.heavyAttack.heavyTapThreshold,
      attackSpeed,
      ringCount: CONFIG.tutorial.rooms.moving.rings.length,
      autoInterval: CONFIG.tutorial.practice.dummyAutoInterval,
      redStun: CONFIG.combat.hitEffects.red.stagger,
      goldStun: CONFIG.combat.hitEffects.gold.stagger,
      dodgeWindow: CONFIG.feel.dodgeWindow,
      ...TutorialText.defendValues(classDef),
      ...TutorialText.tierValues(),
      ...TutorialText.worldValues(classDef),
      ...extra,
    };
  }

  static defendValues(classDef) {
    const defend = TUTORIAL_DEFEND[classDef?.id] ?? TUTORIAL_DEFEND.melee;
    const numbers = {
      defendWindow: CONFIG.defend.window,
      parryStagger: CONFIG.combat.parryEnemyStagger,
      evadeSlow: CONFIG.classSkills.ranged.slowDuration,
    };
    return {
      ...numbers,
      defendName: defend.name,
      defendSuccess: defend.success,
      defendEffect: TutorialText.format(defend.effect, numbers),
      defendEffectSimple: defend.effectSimple,
    };
  }

  static tierValues() {
    const values = {};
    Object.entries(ENEMY_TIERS).forEach(([id, tier]) => {
      values[`${id}Min`] = tier.levelRange[0];
      values[`${id}Max`] = tier.levelRange[1];
      values[`${id}Exp`] = tier.exp;
      values[`${id}Detect`] = tier.detectionRange;
    });
    return values;
  }

  static worldValues(classDef) {
    const stats = classDef?.stats ?? CONFIG.classStats.melee;
    const cap = (key) => CONFIG.stats.find((stat) => stat.key === key).cap;
    const percent = (value) => Math.round(value * 100);
    const [casual, challenger, apex] = CONFIG.difficulty.levels;
    const [, offsetRule, intervalRule] = CONFIG.progression.checkpointRules;
    const { damage, water, progression } = CONFIG;
    return {
      cueTime: CONFIG.combat.flashDuration,
      redMultiplier: damage.multipliers.red,
      goldMultiplier: damage.multipliers.gold,
      levelFactor: percent(damage.levelFactorPerLevel),
      statCap: cap('damage'),
      moveSpeedCap: cap('moveSpeed'),
      penetrationPerPoint: percent(stats.penetration.perPoint),
      penetrationMax: percent(stats.penetration.perPoint * cap('penetration')),
      pointsPerLevel: progression.pointsPerLevel,
      slotCount: CONFIG.save.slotCount,
      knockbackDistance: CONFIG.combat.knockback.distance,
      heavyArrowReach: CONFIG.classHeavy.ranged.range,
      waterSpeedPct: percent(water.waterSpeedMultiplier),
      waterDashPct: percent(water.waterDashMultiplier),
      casualName: casual.name,
      challengerName: challenger.name,
      apexName: apex.name,
      casualCap: casual.levelCap,
      challengerCap: challenger.levelCap,
      apexCap: apex.levelCap,
      challengerOffsets: offsetRule.offsets.join(', '),
      challengerPeriod: offsetRule.period,
      apexInterval: intervalRule.interval,
      bossName: CONFIG.boss.name,
      defenseScale: damage.defenseScale,
    };
  }

  static format(text, values) {
    return text.replace(/\{(\w+)\}/g, (match, key) => (key in values ? String(values[key]) : match));
  }

  static pick(entry, simple, values = {}) {
    return RichText.strip(TutorialText.pickRich(entry, simple, values));
  }

  static pickRich(entry, simple, values = {}) {
    if (!entry) return '';
    const text = simple ? entry.simple ?? entry.standard : entry.standard;
    return TutorialText.format(text, values);
  }

  static size(simple) {
    const { standardSize, simpleSize } = CONFIG.tutorial.text;
    return simple ? simpleSize : standardSize;
  }
}
