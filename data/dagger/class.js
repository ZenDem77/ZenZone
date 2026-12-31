import { DaggerPlayer } from '../../entities/DaggerPlayer.js';
import { ChainBar } from '../../ui/stacks/ChainBar.js';
import { TARGET_LOCK } from '../targetLock.js';
import { DAGGER_ATTACK, DAGGER_GUARD, DAGGER_HEAVY, DAGGER_STATS } from './combat.js';
import { DAGGER_GLYPHS } from './glyphs.js';
import { DAGGER_PATHS } from './paths.js';

export const DAGGER_CLASS = {
  id: 'dagger',
  finished: false,
  sounds: { hit: 'daggerHit', heavy: 'boltHit', skill: 'daggerHit', step: 'chainStep', on: { armor: 'daggerHitArmor', stone: 'daggerHitStone', ice: 'daggerHitIce', wood: 'daggerHitWood' } },
  swingSound: 'daggerRush',
  name: 'Assassin',
  group: 'advanced',
  color: '#43506e',
  weapon: 'Dagger',
  range: 'Short',
  ownGuide: true,
  stackBar: ChainBar,
  spaceSkill: { name: 'Chain Guard', description: 'Catches gold hits' },
  focus: {
    role: { standard: 'Hunter of one enemy', simple: 'One enemy at a time' },
    text: {
      standard: 'Stays on one enemy, cuts from every side and strikes from behind. Good timing pays off, but a few hits bring you down.',
      simple: 'Fight one enemy at a time. Dodge or block, then strike from behind. You get hurt easily.',
    },
    strengths: [
      { standard: 'Reaches one enemy from far away', simple: 'You reach an enemy from far away' },
      { standard: 'Heavy attack without a cooldown', simple: 'Heavy attack is always ready' },
      { standard: 'Leaves a double that enemies attack, from level {firstUpgradeLevel}', simple: 'From level {firstUpgradeLevel}, enemies attack your double' },
      { standard: 'Can stop everyone nearby, from level {finalLevel}', simple: 'From level {finalLevel}, you can stop everyone near you' },
    ],
  },
  stats: DAGGER_STATS,
  statMultipliers: { damage: 1, maxHp: 0.85, defense: 0.8 },
  attack: DAGGER_ATTACK,
  skill: DAGGER_GUARD,
  heavy: DAGGER_HEAVY,
  targetLock: TARGET_LOCK,
  skillGlyphs: DAGGER_GLYPHS,
  paths: DAGGER_PATHS,
  entity: DaggerPlayer,
};
