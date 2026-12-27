import { KATANA_CARD } from './card.js';
import { KATANA_ATTACK, KATANA_HEAVY, KATANA_PARRY, KATANA_STATS } from './combat.js';
import { KATANA_CLASS_COLOR } from './figure.js';
import { KATANA_GLYPHS } from './glyphs.js';
import { KATANA_PATHS } from './paths.js';
import { TARGET_LOCK } from '../targetLock.js';
import { KatanaPlayer } from '../../entities/KatanaPlayer.js';

export const KATANA_CLASS = {
  id: 'katana',
  sounds: { hit: 'katanaHit', heavy: 'moonHit', skill: 'moonHit', parry: 'katanaHit', on: { armor: 'katanaHitArmor', stone: 'katanaHitStone', ice: 'katanaHitIce', wood: 'katanaHitWood' } },
  name: 'Ronin',
  color: KATANA_CLASS_COLOR,
  weapon: 'Katana',
  range: 'Short',
  ownGuide: true,
  card: KATANA_CARD,
  spaceSkill: { name: 'Parry', description: 'Only works on gold attacks' },
  focus: {
    role: { standard: 'Close-range fighter', simple: 'Fights up close' },
    text: {
      standard: 'Has to stay close to deal damage. Low HP and defense leave little room for mistakes.',
      simple: 'You have to stay close to enemies. You get hurt easily.',
    },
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
