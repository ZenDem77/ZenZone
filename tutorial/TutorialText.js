import { CONFIG } from '../data/config.js';
import { RESIDENT_RULES } from '../data/settlements.js';
import { ENEMY_TIERS } from '../data/enemies.js';
import { BEAST_RULES } from '../data/beasts.js';
import { ELEMENTS } from '../data/mage/elements.js';
import { MAGE_HEAVY } from '../data/mage/combat.js';
import { TUTORIAL_DEFEND, TUTORIAL_HEAVY } from '../data/tutorial.js';
import { ARENA_STUN } from '../data/arena.js';
import { BOSS_BREAK } from '../data/dungeonBosses.js';
import { DUNGEON_RANKS, DUNGEON_RULES, GATE_RULES, STORY_GATE } from '../data/dungeons.js';
import { ZEN_SKILLS } from '../data/zenSkills.js';
import { ZEN_ULTIMATE } from '../data/zenUltimate.js';
import { MATERIAL_WORTH, TOTEM, TOTEM_BREAK, UPGRADE_CRYSTAL, materialsFor } from '../data/items.js';
import { QUEST_RULES } from '../data/quests.js';
import { BAIT, GATE_KEY, ITEM_DROPS } from '../data/usableItems.js';
import { WholeNumber } from '../systems/WholeNumber.js';
import { TouchWords } from './TouchWords.js';
import { RichText } from './RichText.js';

export class TutorialText {
  static values(classDef = null, extra = {}) {
    const heavy = classDef && !classDef.ownGuide ? classDef.heavy : CONFIG.classHeavy.melee;
    const attackSpeed = classDef?.stats.attackSpeed ?? CONFIG.classStats.melee.attackSpeed;
    return {
      wording: classDef?.id,
      weapon: (classDef?.weapon ?? 'Sword').toLowerCase(),
      dashCharges: CONFIG.dash.charges,
      dashCooldown: CONFIG.dash.cooldown,
      talkKey: RESIDENT_RULES.key.replace('Key', ''),
      healKey: CONFIG.heal.key.replace('Key', ''),
      healCooldown: CONFIG.heal.cooldown,
      healDuration: CONFIG.heal.duration,
      healPct: Math.round(CONFIG.heal.totalFraction * 100),
      dashInvincibility: CONFIG.dash.invincibility,
      heavyCooldown: heavy.cooldown,
      chargeTime: heavy.chargeTime,
      maxMultiplier: heavy.maxMultiplier ?? CONFIG.heavyAttack.maxMultiplier,
      tapThreshold: CONFIG.heavyAttack.heavyTapThreshold,
      attackSpeed,
      ringCount: CONFIG.tutorial.rooms.moving.rings.length,
      autoInterval: CONFIG.tutorial.practice.dummyAutoInterval,
      redStun: CONFIG.combat.hitEffects.red.stagger,
      goldStun: CONFIG.combat.hitEffects.gold.stagger,
      dodgeWindow: CONFIG.feel.dodgeWindow,
      ...TutorialText.defendValues(classDef),
      ...TutorialText.heavyValues(classDef),
      ...TutorialText.tierValues(),
      ...TutorialText.worldValues(classDef),
      ...TouchWords.keys(),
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

  static heavyValues(classDef) {
    const { effect, effectSimple } = TUTORIAL_HEAVY[classDef?.id] ?? TUTORIAL_HEAVY.melee;
    const numbers = { callLife: CONFIG.classHeavy.summon.life.max, calmTime: BEAST_RULES.calmAfter, perMark: MAGE_HEAVY.perMark, ...TutorialText.elementValues() };
    return { ...numbers, heavyEffect: TutorialText.format(effect, numbers), heavyEffectSimple: effectSimple };
  }

  static elementValues() {
    const { arcane, fire, water } = ELEMENTS;
    return { markMost: arcane.max, markTime: arcane.time, burnMost: fire.max, burnTime: fire.time, soakMost: water.max, soakTime: water.time, soakSlowPct: Math.round(water.slow * 100), iceWait: water.ice.wait, iceBossWait: water.ice.bossWait };
  }

  static tierValues() {
    const values = {};
    Object.entries(ENEMY_TIERS).forEach(([id, tier]) => {
      values[`${id}Min`] = tier.levelRange[0];
      values[`${id}Max`] = tier.levelRange[1];
      values[`${id}Exp`] = WholeNumber.text(tier.exp * CONFIG.difficulty.levels[0].expMultiplier);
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
      keyLevelA: GATE_KEY.from.A,
      keyLevelS: GATE_KEY.from.S,
      rankALevel: DUNGEON_RANKS.A.levels[0],
      rankSLevel: DUNGEON_RANKS.S.levels[0],
      baitMost: BAIT.most,
      cloverChestPct: percent(ITEM_DROPS.bossChest.find(({ item }) => item === 'luckyClover').chance),
      redMultiplier: damage.multipliers.red,
      goldMultiplier: damage.multipliers.gold,
      earlyRed: damage.early.tiers.legend.red,
      earlyGold: damage.early.tiers.legend.gold,
      levelFactor: percent(damage.levelFactorPerLevel),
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
      apexLegendLevel: apex.levelRanges.legend[0],
      worldTotal: CONFIG.difficulty.levels.length,
      bossName: CONFIG.boss.name,
      apexBossLevel: apex.zen.level,
      apexBossGuardPct: percent(apex.maxLevelLoss),
      levelLossPct: percent(casual.maxLevelLoss),
      firstUpgradeLevel: CONFIG.classUpgrades.levels[0],
      secondUpgradeLevel: CONFIG.classUpgrades.levels[1],
      upgradeCost: CONFIG.classUpgrades.cost,
      skillKey: CONFIG.classUpgrades.key.replace('Key', ''),
      minorCost: CONFIG.classUpgrades.minorCost,
      switchCost: CONFIG.classUpgrades.switchCost,
      finalLevel: CONFIG.classUpgrades.final.level,
      finalCost: CONFIG.classUpgrades.final.cost,
      dungeonExpPct: percent(DUNGEON_RULES.expBonus - 1),
      blueMarks: CONFIG.combat.blue.marks,
      blueWindup: CONFIG.combat.blue.windup,
      blueStun: CONFIG.combat.blue.stun,
      zenBlueMarks: ZEN_SKILLS.surge.marks,
      zenBlueWindup: ZEN_SKILLS.surge.windup,
      zenUltHalfPct: percent(ZEN_ULTIMATE.when.half),
      zenUltLastPct: percent(ZEN_ULTIMATE.when.last),
      zenUltWarning: ZEN_ULTIMATE.warning.duration,
      zenUltHit: ZEN_ULTIMATE.hit.share,
      zenUltParry: ZEN_ULTIMATE.parry.share,
      zenUltStun: ZEN_ULTIMATE.parry.stun,
      blueBreakPct: percent(BOSS_BREAK.gains.strikeBack),
      breakTime: BOSS_BREAK.collapse,
      safeStunWarning: ARENA_STUN.tremble,
      breakBonusPct: percent(BOSS_BREAK.vulnerable),
      restHealPct: percent(DUNGEON_RULES.restHeal),
      storyGateLevel: STORY_GATE.levels[0],
      gateGrace: DUNGEON_RULES.lowGate.grace,
      gateMinutes: Math.round(GATE_RULES.respawn / 60),
      totemLimit: TOTEM.stackLimit,
      totemSharePct: percent(TOTEM_BREAK.share),
      totemGuard: TOTEM_BREAK.guard,
      totemRestMinutes: Math.round(TOTEM_BREAK.rest / 60),
      maxQuests: QUEST_RULES.maxActive,
      gateDwell: GATE_RULES.dwell.time,
      rankList: Object.keys(DUNGEON_RANKS).join(', '),
      apexGates: GATE_RULES.difficulties[3].slots,
      pentaChancePct: percent(UPGRADE_CRYSTAL.drop.difficulties[2].chance),
      pentaGuarantee: UPGRADE_CRYSTAL.drop.difficulties[2].guaranteedAt,
      pentaApexChancePct: percent(UPGRADE_CRYSTAL.drop.difficulties[3].chance),
      pentaApexGuarantee: UPGRADE_CRYSTAL.drop.difficulties[3].guaranteedAt,
      ultimateKey: CONFIG.ultimate.key.replace('Key', ''),
      ultimateDefensePct: percent(CONFIG.ultimate.defenseCharge),
      defenseConstant: damage.defenseConstant,
      combatGrace: CONFIG.leveling.combatGrace,
      magnetRadius: CONFIG.itemDrops.magnetRadius,
      dropLifetime: CONFIG.itemDrops.lifetime,
      mapKey: CONFIG.worldMap.key.replace('Key', ''),
      sneakPct: percent(CONFIG.damage.sneakMultiplier - 1),
      characterKey: CONFIG.characterScreen.key.replace('Key', ''),
      journalKey: CONFIG.journal.key.replace('Key', ''),
      oldWorth: MATERIAL_WORTH[3][2],
      casualMaterials: TutorialText.materialValues(1),
      challengerMaterials: TutorialText.materialValues(2),
      apexMaterials: TutorialText.materialValues(3),
    };
  }

  static materialValues(difficulty) {
    return materialsFor(difficulty).map((item) => WholeNumber.text(item.exp)).reverse().join(' / ');
  }

  static format(text, values) {
    return text.replace(/\{(\w+)(%?)\}/g, (match, key, percent) => {
      if (!(key in values)) return match;
      return percent ? WholeNumber.percent(values[key]) : String(values[key]);
    });
  }

  static pick(entry, simple, values = {}) {
    return RichText.strip(TutorialText.pickRich(entry, simple, values));
  }

  static pickRich(entry, simple, values = {}) {
    if (!entry) return '';
    const own = TouchWords.of(entry[values.wording] ?? entry);
    const text = simple ? own.simple ?? own.standard : own.standard;
    return TouchWords.say(TutorialText.format(text, values));
  }

  static size(simple) {
    const { standardSize, simpleSize } = CONFIG.tutorial.text;
    return simple ? simpleSize : standardSize;
  }
}
