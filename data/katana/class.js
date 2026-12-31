import { KATANA_ATTACK, KATANA_HEAVY, KATANA_PARRY, KATANA_STATS } from './combat.js';
import { KATANA_CLASS_COLOR } from './figure.js';
import { KATANA_GLYPHS } from './glyphs.js';
import { KATANA_PATHS } from './paths.js';
import { TARGET_LOCK } from '../targetLock.js';
import { KatanaPlayer } from '../../entities/KatanaPlayer.js';
import { MoonBar } from '../../ui/stacks/MoonBar.js';

export const KATANA_CLASS = {
  id: 'katana',
  sounds: { hit: 'katanaHit', heavy: 'moonHit', skill: 'moonHit', parry: 'katanaHit', on: { armor: 'katanaHitArmor', stone: 'katanaHitStone', ice: 'katanaHitIce', wood: 'katanaHitWood' } },
  name: 'Ronin',
  group: 'advanced',
  color: KATANA_CLASS_COLOR,
  weapon: 'Katana',
  swingSound: 'katanaCut',
  range: 'Short',
  ownGuide: true,
  stackBar: MoonBar,
  spaceSkill: { name: 'Parry', description: 'Fills the moon on success' },
  focus: {
    role: { standard: 'Swift moonlit fighter', simple: 'Fast sword fighter' },
    text: {
      standard: 'Cuts, dodges and parries fill a small moon, and one huge slash spends it. Low HP and defense punish mistakes.',
      simple: 'Hit, dodge and parry to fill your moon. Then use it for one huge slash. You get hurt easily.',
    },
    strengths: [
      { standard: 'Heavy attack without a cooldown', simple: 'Heavy attack is always ready' },
      { standard: 'Huge slashes that reach many enemies at once', simple: 'Huge slashes hit many enemies' },
      { standard: 'A perfect parry fills most of the moon', simple: 'A perfect parry fills most of your moon' },
      { standard: 'Sees attacks before they start, from level {firstUpgradeLevel}', simple: 'From level {firstUpgradeLevel}, you see attacks early' },
    ],
  },
  stats: KATANA_STATS,
  statMultipliers: { damage: 1, maxHp: 0.85, defense: 0.85 },
  attack: KATANA_ATTACK,
  skill: KATANA_PARRY,
  heavy: KATANA_HEAVY,
  targetLock: TARGET_LOCK,
  skillGlyphs: KATANA_GLYPHS,
  paths: KATANA_PATHS,
  entity: KatanaPlayer,
};
