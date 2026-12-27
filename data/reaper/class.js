import { ReaperPlayer } from '../../entities/ReaperPlayer.js';
import { REAPER_CARD } from './card.js';
import { SCYTHE_ATTACK, SCYTHE_HEAVY, SCYTHE_HOOK, SCYTHE_STATS } from './combat.js';
import { REAPER_CLASS_COLOR } from './figure.js';
import { REAPER_GLYPHS } from './glyphs.js';
import { REAPER_PATHS } from './paths.js';
import { TARGET_LOCK } from '../targetLock.js';

export const REAPER_CLASS = {
  id: 'scythe',
  sounds: { hit: 'scytheHit', heavy: 'drinkHit', skill: 'scytheHit', parry: 'scytheHit', on: { armor: 'scytheHitArmor', stone: 'scytheHitStone', ice: 'scytheHitIce', wood: 'scytheHitWood' } },
  name: 'Reaper',
  color: REAPER_CLASS_COLOR,
  weapon: 'Scythe',
  range: 'Short',
  ownGuide: true,
  talks: true,
  card: REAPER_CARD,
  spaceSkill: { name: 'Hook', description: 'Only works on gold attacks' },
  focus: {
    role: { standard: 'Combo fighter', simple: 'Hits in a row' },
    text: {
      standard: 'Hits in sequences and pays for his skills with health.',
      simple: 'Press attacks in the right order. They cost health.',
    },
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
