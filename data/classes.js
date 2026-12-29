import { CONFIG } from './config.js';
import { MeleePlayer } from '../entities/MeleePlayer.js';
import { RangedPlayer } from '../entities/RangedPlayer.js';
import { SummonPlayer } from '../entities/SummonPlayer.js';
import { CLASS_PATHS } from './classPaths.js';
import { MAGE_CLASS } from './mage/class.js';
import { KATANA_CLASS } from './katana/class.js';
import { REAPER_CLASS } from './reaper/class.js';
import { SHOOTER_LOCK, SUMMONER_LOCK, TARGET_LOCK } from './targetLock.js';

const DOUBLE_CHEVRON = [
  { type: 'line', points: [[-0.6, -0.5], [-0.12, 0], [-0.6, 0.5]] },
  { type: 'line', points: [[0.02, -0.5], [0.5, 0], [0.02, 0.5]] },
];

const PAW = [
  { type: 'fill', points: [[0, -0.06], [0.34, 0.12], [0.52, 0.46], [0.32, 0.72], [0, 0.6], [-0.32, 0.72], [-0.52, 0.46], [-0.34, 0.12]] },
  ...[[-0.62, -0.06], [-0.24, -0.5], [0.24, -0.5], [0.62, -0.06]].map(([cx, cy]) => ({ type: 'circle', cx, cy, r: 0.19, fill: true })),
];

const SKILL_GLYPHS = {
  melee: {
    attack: [
      { type: 'fill', points: [[0.68, -0.68], [0.56, -0.34], [-0.18, 0.4], [-0.4, 0.18], [0.34, -0.56]] },
      { type: 'line', points: [[-0.5, 0.1], [-0.1, 0.5]] },
      { type: 'line', points: [[-0.3, 0.3], [-0.62, 0.62]] },
    ],
    heavy: [
      { type: 'fill', points: [[0.52, -0.52], [0.42, -0.2], [-0.24, 0.46], [-0.46, 0.24], [0.2, -0.42]] },
      { type: 'line', points: [[-0.56, 0.12], [-0.12, 0.56]] },
      { type: 'line', points: [[-0.34, 0.34], [-0.66, 0.66]] },
      { type: 'line', points: [[0.62, -0.88], [0.66, -1]] },
      { type: 'line', points: [[0.8, -0.62], [0.96, -0.66]] },
      { type: 'line', points: [[0.78, -0.78], [0.92, -0.92]] },
      { type: 'line', points: [[0.4, -0.84], [0.36, -0.98]] },
      { type: 'line', points: [[0.84, -0.4], [0.98, -0.36]] },
    ],
    dash: DOUBLE_CHEVRON,
    defend: [
      { type: 'fill', points: [[0.78, -0.14], [0.86, 0], [0.78, 0.14], [-0.3, 0.1], [-0.3, -0.1]] },
      { type: 'line', points: [[-0.3, -0.34], [-0.3, 0.34]] },
      { type: 'line', points: [[-0.3, 0], [-0.7, 0]] },
      { type: 'line', points: [[0.2, -0.72], [0.3, -0.4]] },
      { type: 'line', points: [[0.5, -0.66], [0.46, -0.38]] },
      { type: 'line', points: [[-0.04, -0.62], [0.12, -0.38]] },
    ],
  },
  ranged: {
    attack: [
      { type: 'arc', cx: -0.55, cy: 0, r: 0.8, start: -1.05, end: 1.05 },
      { type: 'line', points: [[-0.15, -0.69], [-0.15, 0.69]] },
      { type: 'line', points: [[-0.15, 0], [0.62, 0]] },
      { type: 'fill', points: [[0.8, 0], [0.56, -0.14], [0.56, 0.14]] },
      { type: 'line', points: [[-0.15, 0], [-0.32, -0.14]] },
      { type: 'line', points: [[-0.15, 0], [-0.32, 0.14]] },
    ],
    heavy: [
      { type: 'line', points: [[-0.3, 0], [0.42, 0]] },
      { type: 'fill', points: [[0.82, 0], [0.38, -0.3], [0.38, 0.3]] },
      { type: 'fill', points: [[-0.3, 0], [-0.52, -0.24], [-0.4, 0]] },
      { type: 'fill', points: [[-0.3, 0], [-0.52, 0.24], [-0.4, 0]] },
      { type: 'line', points: [[-0.86, -0.36], [-0.5, -0.36]] },
      { type: 'line', points: [[-0.96, 0], [-0.66, 0]] },
      { type: 'line', points: [[-0.86, 0.36], [-0.5, 0.36]] },
    ],
    dash: DOUBLE_CHEVRON,
    defend: [
      { type: 'arc', cx: 0, cy: 0, r: 0.6, start: -2.8, end: -0.5 },
      { type: 'fill', points: [[0.69, -0.02], [0.69, -0.4], [0.36, -0.2]] },
      { type: 'arc', cx: 0, cy: 0, r: 0.6, start: 0.34, end: 2.64 },
      { type: 'fill', points: [[-0.69, 0.02], [-0.69, 0.4], [-0.36, 0.2]] },
    ],
  },
  summon: {
    attack: [
      { type: 'fill', points: [[-0.12, -0.72], [0.12, -0.72], [0.34, -0.36], [0.42, 0.12], [0.62, 0.36], [-0.62, 0.36], [-0.42, 0.12], [-0.34, -0.36]] },
      { type: 'circle', cx: 0, cy: 0.56, r: 0.15, fill: true },
      { type: 'line', points: [[0, -0.72], [0, -0.95]] },
    ],
    heavy: PAW,
    dash: DOUBLE_CHEVRON,
    defend: [
      { type: 'arc', cx: 0, cy: 0, r: 0.6, start: -2.8, end: -0.5 },
      { type: 'fill', points: [[0.69, -0.02], [0.69, -0.4], [0.36, -0.2]] },
      { type: 'arc', cx: 0, cy: 0, r: 0.6, start: 0.34, end: 2.64 },
      { type: 'fill', points: [[-0.69, 0.02], [-0.69, 0.4], [-0.36, 0.2]] },
    ],
  },
};

export const CLASSES = [
  {
    id: 'melee',
    sounds: { hit: 'bladeHit' },
    name: 'Swordsman',
    group: 'beginner',
    group: 'beginner',
    group: 'beginner',
    group: 'beginner',
    color: '#00b2e1',
    weapon: 'Sword',
    range: 'Short',
    spaceSkill: { name: 'Parry', description: 'Deals damage on success' },
    focus: {
      role: { standard: 'Sturdy close-range fighter', simple: 'Strong up close' },
      text: {
        standard: 'Stays near the enemy, blocks at the right moment and strikes back. High HP and defense forgive mistakes.',
        simple: 'Fight up close. Block in time, then hit back. You can take a lot of hits.',
      },
    },
    stats: CONFIG.classStats.melee,
    statMultipliers: { damage: 0.95, maxHp: 1.2, defense: 1.2 },
    attack: CONFIG.classAttacks.melee,
    skill: CONFIG.classSkills.melee,
    heavy: CONFIG.classHeavy.melee,
    targetLock: TARGET_LOCK,
    skillGlyphs: SKILL_GLYPHS.melee,
    paths: CLASS_PATHS.melee,
    entity: MeleePlayer,
  },
  {
    id: 'ranged',
    sounds: { hit: 'arrowHit' },
    name: 'Archer',
    group: 'beginner',
    group: 'beginner',
    group: 'beginner',
    group: 'beginner',
    color: '#00e16e',
    weapon: 'Bow',
    range: 'Long',
    spaceSkill: { name: 'Evade', description: 'Slows time on success' },
    focus: {
      role: { standard: 'Quick long-range shooter', simple: 'Strong from far away' },
      text: {
        standard: 'Keeps a distance, stays on the move and shoots. High damage and speed, but low HP and defense.',
        simple: 'Shoot from far away and keep moving. You hit hard, but get hurt easily.',
      },
    },
    stats: CONFIG.classStats.ranged,
    statMultipliers: { damage: 1.1, maxHp: 0.85, defense: 0.8 },
    attack: CONFIG.classAttacks.ranged,
    skill: CONFIG.classSkills.ranged,
    heavy: CONFIG.classHeavy.ranged,
    targetLock: SHOOTER_LOCK,
    skillGlyphs: SKILL_GLYPHS.ranged,
    paths: CLASS_PATHS.ranged,
    entity: RangedPlayer,
  },
  {
    id: 'summon',
    sounds: { hit: 'bellHit', heavy: 'pounceHit' },
    name: 'Summoner',
    group: 'beginner',
    group: 'beginner',
    group: 'beginner',
    group: 'beginner',
    color: '#8e2f4c',
    weapon: 'Bell',
    range: 'Medium',
    spaceSkill: { name: 'Evade', description: 'Slows time on success' },
    focus: {
      role: { standard: 'Beast caller', simple: 'Wolves fight for you' },
      text: {
        standard: 'Calls wolves with a bell, points them at a target and keeps moving while they fight.',
        simple: 'Call wolves to fight for you. Shoot an enemy to send them there.',
      },
    },
    stats: CONFIG.classStats.summon,
    statMultipliers: { damage: 1, maxHp: 1, defense: 0.95 },
    attack: CONFIG.classAttacks.summon,
    skill: CONFIG.classSkills.ranged,
    heavy: CONFIG.classHeavy.summon,
    targetLock: SUMMONER_LOCK,
    skillGlyphs: SKILL_GLYPHS.summon,
    paths: CLASS_PATHS.summon,
    entity: SummonPlayer,
  },
  MAGE_CLASS,
  KATANA_CLASS,
  REAPER_CLASS,
];

export function getClass(id) {
  return CLASSES.find((classDef) => classDef.id === id) ?? null;
}
