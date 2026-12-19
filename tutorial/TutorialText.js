import { CONFIG } from '../data/config.js';
import { ENEMY_TIERS } from '../data/enemies.js';
import { TUTORIAL_DEFEND } from '../data/tutorial.js';
import { materialsFor } from '../data/items.js';
import { RichText } from './RichText.js';

export class TutorialText {
  static values(classDef = null, extra = {}) {
    const heavy = classDef?.heavy ?? CONFIG.classHeavy.melee;
    const attackSpeed = classDef?.stats.attackSpeed ?? CONFIG.classStats.melee.attackSpeed;
    return {
      weapon: (classDef?.weapon ?? 'Sword').toLowerCase(),
      dashCharges: CONFIG.dash.charges,
      dashCooldown: CONFIG.dash.cooldown,
      healKey: CONFIG.heal.key.replace('Key', ''),
      healCooldown: CONFIG.heal.cooldown,
      healDuration: CONFIG.heal.duration,
      healPct: Math.round(CONFIG.heal.totalFraction * 100),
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
    const percent = (value) => Math.round(value * 100);
    const [casual, challenger, apex] = CONFIG.difficulty.levels;
    const [, offsetRule, intervalRule] = CONFIG.progression.checkpointRules;
    const { damage, water } = CONFIG;
    return {
      cueTime: CONFIG.combat.flashDuration,
      progressBatch: CONFIG.net.persistence.progressBatch,
      momentInterval: CONFIG.net.persistence.momentInterval,
      disconnectHold: CONFIG.net.persistence.disconnectHold,
      heavyCommit: CONFIG.pvp.heavyCommit,
      aimLock: CONFIG.pvp.aimLock,
      pvpParryStagger: CONFIG.pvp.parryStagger,
      roundsToWin: CONFIG.pvp.roundsToWin,
      roundTime: CONFIG.pvp.roundTime,
      pvpReconnect: CONFIG.pvp.reconnectHold,
      coopMaxPlayers: CONFIG.net.social.lobbySize.boss,
      coopDamagePerPlayer: CONFIG.coop.scaling.damagePerExtraPlayer,
      redMultiplier: damage.multipliers.red,
      goldMultiplier: damage.multipliers.gold,
      levelFactor: percent(damage.levelFactorPerLevel),
      penetrationPerLevel: Number((CONFIG.statGrowth.penetrationPerLevel * 100).toFixed(2)),
      penetrationMax: percent(CONFIG.statGrowth.penetrationCap),
      growthMaxLevel: CONFIG.statGrowth.maxGrowthLevel,
      statGrowthPct: Number(((CONFIG.statGrowth.statGrowthRate - 1) * 100).toFixed(2)),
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
      challengerLoss: offsetRule.deathLevelLoss,
      apexLoss: intervalRule.deathLevelLoss,
      bossName: CONFIG.boss.name,
      defenseConstant: damage.defenseConstant,
      combatGrace: CONFIG.leveling.combatGrace,
      magnetRadius: CONFIG.itemDrops.magnetRadius,
      dropLifetime: CONFIG.itemDrops.lifetime,
      characterKey: CONFIG.characterScreen.key.replace('Key', ''),
      casualMaterials: TutorialText.materialValues(1),
      challengerMaterials: TutorialText.materialValues(2),
      apexMaterials: TutorialText.materialValues(3),
    };
  }

  static materialValues(difficulty) {
    return materialsFor(difficulty).map((item) => item.exp.toLocaleString('en-US')).reverse().join(' / ');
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
