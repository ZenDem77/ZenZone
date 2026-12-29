import { MAGE_ATTACK, MAGE_BLINK, MAGE_COLOR, MAGE_HEAVY, MAGE_STATS } from './combat.js';
import { MAGE_GLYPHS } from './glyphs.js';
import { MAGE_PATHS } from './paths.js';
import { MAGE_LOCK } from '../targetLock.js';
import { MagePlayer } from '../../entities/mage/MagePlayer.js';

export const MAGE_CLASS = {
  id: 'mage',
  sounds: { hit: 'mageHit', heavy: 'mageHeavyHit', skill: 'mageHeavyHit' },
  name: 'Mage',
  group: 'beginner',
  color: MAGE_COLOR,
  weapon: 'Book',
  swingSound: 'mageBolt',
  range: 'Medium',
  spaceSkill: { name: 'Blink', description: 'Heavy ready on success' },
  focus: {
    role: { standard: 'Spellcaster', simple: 'Marks, then boom' },
    text: {
      standard: 'Marks enemies with bolts, then sets off every mark with one burst.',
      simple: 'Mark enemies with bolts, then make the marks explode.',
    },
  },
  stats: MAGE_STATS,
  statMultipliers: { damage: 1, maxHp: 0.9, defense: 0.9 },
  attack: MAGE_ATTACK,
  skill: MAGE_BLINK,
  heavy: MAGE_HEAVY,
  targetLock: MAGE_LOCK,
  skillGlyphs: MAGE_GLYPHS,
  paths: MAGE_PATHS,
  entity: MagePlayer,
};
