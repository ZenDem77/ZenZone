import { ReaperPlayer } from '../../entities/ReaperPlayer.js';
import { BloodBar } from '../../ui/stacks/BloodBar.js';
import { SCYTHE_ATTACK, SCYTHE_HEAVY, SCYTHE_HOOK, SCYTHE_STATS } from './combat.js';
import { REAPER_CLASS_COLOR } from './figure.js';
import { REAPER_GLYPHS } from './glyphs.js';
import { REAPER_PATHS } from './paths.js';
import { TARGET_LOCK } from '../targetLock.js';

export const REAPER_CLASS = {
  id: 'scythe',
  sounds: { hit: 'scytheHit', heavy: 'drinkHit', skill: 'scytheHit', parry: 'scytheHit', on: { armor: 'scytheHitArmor', stone: 'scytheHitStone', ice: 'scytheHitIce', wood: 'scytheHitWood' } },
  name: 'Reaper',
  group: 'advanced',
  color: REAPER_CLASS_COLOR,
  weapon: 'Scythe',
  swingSound: 'scytheSwing',
  range: 'Short',
  ownGuide: true,
  stackBar: BloodBar,
  talks: true,
  spaceSkill: { name: 'Hook', description: 'Swings them past you' },
  focus: {
    role: { standard: 'Blood-fueled combo fighter', simple: 'Combos that cost HP' },
    text: {
      standard: 'Combos cost HP as spilled blood, and the heavy attack drinks it back. Everything depends on the order of attacks.',
      simple: 'Attack in the right order. Combos cost HP. Your heavy attack gives it back.',
    },
    strengths: [
      { standard: 'Heavy attack heals and has no cooldown', simple: 'Heavy attack heals and is always ready' },
      { standard: 'Vanishes and cuts from every side, out of reach', simple: 'Nothing can hit you during a big heavy attack' },
      { standard: 'Tears wounds that add damage, from level {firstUpgradeLevel}', simple: 'From level {firstUpgradeLevel}, wounds add damage' },
      { standard: 'Can survive a deadly hit, from level {secondUpgradeLevel}', simple: 'From level {secondUpgradeLevel}, you can survive a deadly hit' },
    ],
  },
  stats: SCYTHE_STATS,
  statMultipliers: { damage: 1, maxHp: 1, defense: 0.8 },
  attack: SCYTHE_ATTACK,
  skill: SCYTHE_HOOK,
  heavy: SCYTHE_HEAVY,
  targetLock: TARGET_LOCK,
  skillGlyphs: REAPER_GLYPHS,
  paths: REAPER_PATHS,
  entity: ReaperPlayer,
};
