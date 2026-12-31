import { CONFIG } from './config.js';
import { ALL_FOUR } from './zenAllFour.js';
import { ZEN_SKILLS } from './zenSkills.js';
import { ZEN_STYLE } from './zenStyle.js';
import { ZEN_ULTIMATE } from './zenUltimate.js';

const { lunge, slash, projectile } = CONFIG.boss.behavior;

export const ZEN_MOVES = {
  lunge: { type: 'normal', style: 'lunge', reach: lunge.triggerRange, instead: 'shots' },
  slash: { type: 'normal', style: 'slash', reach: slash.triggerRange, instead: 'lunge' },
  shots: { type: 'normal', style: 'projectile', reach: projectile.triggerRange },
  redLunge: { type: 'red', style: 'lunge', reach: lunge.triggerRange, instead: 'gold' },
  redSlash: { type: 'red', style: 'slash', reach: slash.triggerRange, instead: 'redLunge' },
  gold: { type: 'gold', reach: Infinity },
};

export const ZEN_KITS = {
  2: {
    mind: 'planner',
    moves: ZEN_MOVES,
    rules: { tempo: 1, patience: 1.2, opening: 1.5 },
    combos: [
      { intent: 'pressure', weight: 3, suits: ['near'], link: 0.24, moves: ['slash', 'slash', 'redSlash'] },
      { intent: 'pressure', weight: 2.2, suits: ['near', 'cornered'], moves: ['slash', 'gold'] },
      { intent: 'bait', weight: 1.4, suits: ['early'], moves: ['lunge', { move: 'redSlash', hold: 0.4 }] },
      { intent: 'close', weight: 2, suits: ['far', 'hidden'], moves: ['redLunge', 'redSlash'] },
      { intent: 'punish', weight: 1.6, suits: ['greedy', 'far'], moves: ['shots', 'redLunge'] },
      { intent: 'pressure', weight: 2.2, phase: 2, suits: ['near', 'early'], moves: ['redLunge', 'slash', { move: 'gold', hold: 0.3 }] },
      { intent: 'punish', weight: 1.8, phase: 2, suits: ['far', 'hidden'], moves: ['shots', 'redLunge', 'gold'] },
    ],
  },
  3: {
    mind: 'apex',
    moves: { ...ZEN_MOVES, ...ZEN_STYLE, ...ZEN_SKILLS },
    ultimate: ZEN_ULTIMATE,
    allFour: ALL_FOUR,
    phaseAt: 0.6,
    rules: { tempo: 1, patience: 1, opening: 1.3, suitWeight: 5 },
    late: { link: 0.5 },
    combos: [
      { intent: 'pressure', weight: 2.2, suits: ['near'], link: 0.24, moves: ['slash', 'lunge', 'redSlash'], twist: ['slash', { move: 'redSlash', hold: 0.35 }, 'gold'] },
      { intent: 'bait', weight: 2.2, suits: ['near', 'greedy'], moves: ['redSlash', 'still'], twist: ['lunge', 'still'] },
      { intent: 'pressure', weight: 2.2, suits: ['near', 'cornered'], moves: ['redSlash', 'lunge', 'gold'], twist: ['gold', 'slash', { move: 'redSlash', hold: 0.35 }] },
      { intent: 'pressure', weight: 2.2, suits: ['near', 'early'], moves: ['slash', 'lunge', 'grasp'], twist: ['lunge', 'slash', 'grasp'] },
      { intent: 'bait', weight: 1.8, suits: ['early'], moves: ['lunge', { move: 'redSlash', hold: 0.4 }], twist: ['redLunge', { move: 'gold', hold: 0.4 }] },
      { intent: 'close', weight: 2, suits: ['far', 'hidden'], moves: ['shots', 'chain', 'slash'], twist: ['lunge', 'chain', 'slash'] },
      { intent: 'close', weight: 2, suits: ['far', 'hidden'], moves: ['redLunge', 'shots', 'redSlash'], twist: ['lunge', 'gold', 'slash'] },
      { intent: 'punish', weight: 1.8, suits: ['greedy', 'far'], moves: ['shots', 'redLunge', 'gold'], twist: ['shots', 'gold', 'lunge'] },
      { intent: 'bait', weight: 1.8, suits: ['near', 'cornered'], moves: ['swap', 'redLunge'], twist: ['swap', 'gold', 'slash'] },
      { intent: 'duel', weight: 1.6, suits: ['far', 'near'], moves: ['rally'] },
      { intent: 'pressure', weight: 2.4, phase: 2, suits: ['near', 'early'], moves: ['redLunge', 'lunge', 'redSlash', { move: 'gold', hold: 0.3 }], twist: ['gold', 'lunge', 'redSlash', 'gold'] },
      { intent: 'punish', weight: 2, phase: 2, suits: ['far', 'hidden'], moves: ['shots', 'gold', 'redLunge'], twist: ['shots', 'redLunge', 'gold'] },
      { intent: 'memory', weight: 5, phase: 2, suits: ['near', 'far'], moves: ['friends', 'lunge', 'redSlash'], twist: ['friends', 'redLunge', 'gold'] },
      { intent: 'pressure', weight: 2, phase: 2, suits: ['cornered', 'far'], moves: ['swap', 'slash', 'grasp'], twist: ['swap', 'lunge', 'chain'] },
      { intent: 'bait', weight: 2.2, phase: 2, suits: ['near', 'greedy'], moves: ['still', 'redSlash', 'gold'], twist: ['still', 'redLunge'] },
    ],
    punish: {
      heal: [{ intent: 'punish', moves: ['chain'] }, { intent: 'punish', moves: ['shots', 'redLunge', 'slash'] }],
      charge: [{ intent: 'punish', moves: ['swap', 'redSlash'] }, { intent: 'punish', moves: ['lunge', 'redSlash', 'slash'] }],
    },
  },
};

export const APEX_AI = {
  solvedAfter: 2,
  earlyFeint: 0.4,
  unseen: 4,
  greed: { heal: 0.35, charge: 0.8, cooldown: 6 },
  aim: { ahead: 90, share: 0.4 },
  dash: { learn: 0.4, forget: 0.02, known: 0.55, sideways: 0.5, follow: 'lunge', opening: 0.5, lean: { lunge: 50, projectile: 84 } },
  note: { color: '#d6c4ff', outline: '#1c1530', size: 17, offset: 34, rise: 18, duration: 1.4, fadeFrom: 0.6, top: 78 },
};

export const ZEN_TEXT = {
  still: { standard: 'Be still.', simple: 'Wait. Don’t hit.' },
  sameSide: { standard: 'That side. Again.', simple: 'That side. Again.' },
};
