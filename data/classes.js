import { CONFIG } from './config.js';
import { MeleePlayer } from '../entities/MeleePlayer.js';
import { RangedPlayer } from '../entities/RangedPlayer.js';

export const CLASSES = [
  {
    id: 'melee',
    name: 'Melee',
    color: '#00b2e1',
    weapon: 'Sword',
    range: 'Limited',
    spaceSkill: { name: 'Parry', description: 'Deals damage on success' },
    stats: CONFIG.classStats.melee,
    attack: CONFIG.classAttacks.melee,
    skill: CONFIG.classSkills.melee,
    heavy: CONFIG.classHeavy.melee,
    entity: MeleePlayer,
  },
  {
    id: 'ranged',
    name: 'Ranged',
    color: '#00e16e',
    weapon: 'Bow',
    range: 'Longer',
    spaceSkill: { name: 'Evade', description: 'Slows time on success' },
    stats: CONFIG.classStats.ranged,
    attack: CONFIG.classAttacks.ranged,
    skill: CONFIG.classSkills.ranged,
    heavy: CONFIG.classHeavy.ranged,
    entity: RangedPlayer,
  },
];

export function getClass(id) {
  return CLASSES.find((classDef) => classDef.id === id) ?? null;
}
