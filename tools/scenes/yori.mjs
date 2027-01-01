import { enter } from './pash.mjs';

export const begin = () => {
  const state = window.game.currentState;
  state.openBossList('yori');
  window.step(0.4);
};

export const meetYori = () => {
  const state = window.game.currentState;
  const { entry } = state.bossList;
  state.bossList.close();
  state.paused = false;
  state.enterArena(entry);
  for (let index = 0; index < 80 && window.game.currentStateName !== 'Arena'; index++) window.step(0.1);
  window.step(1.6);
};

const moment = ({ move, until, at = 0, phase = 1, distance = 280, broken = 0, angle = Math.PI / 4, aside = null, answered = null, refused = 0 }) => {
  const { game } = window;
  const state = game.currentState;
  state.intro?.skip();
  window.step(0.1);
  state.fight({ intro: false });
  const { foe: boss, player, map } = state;
  boss.dormantUntil = -Infinity;
  Object.assign(boss, { x: map.center.x - 60, y: map.center.y - 90, angle: 1, state: 'chasing', phase, starsDone: phase > 1 ? 2 : 0, maskSeen: phase > 1 ? 'half' : 'whole' });
  Object.assign(player, { x: boss.x + Math.cos(angle) * distance, y: boss.y + Math.sin(angle) * distance, guardUntil: Infinity });
  boss.brain.rest = () => Object.assign(boss.brain, { combo: null, restUntil: Infinity });
  boss.brain.rest();
  window.step(0.8);
  for (let index = 0; index < broken; index++) boss.gauge.add('blade', boss.time);
  if (move === 'star') boss.hp = boss.maxHp * 0.49;
  else if (move === 'stun') boss.collapse(state);
  else if (move === 'win') {
    Object.assign(boss, { hp: 0, alive: false });
    state.enemies = [];
    state.win();
  }
  else if (move !== 'rest') boss.perform(move, 0, state);
  const reached = () => (move === 'star' ? boss.star?.stage === until : boss.blades.some(({ stage }) => stage === until));
  for (let index = 0; until && index < 400 && !reached(); index++) window.step(1 / 60);
  if (aside) Object.assign(player, { x: player.x + aside[0], y: player.y + aside[1] });
  if (answered !== null) {
    const near = () => boss.blades.some((blade) => blade.stage === 'home' && Math.hypot(blade.x - player.x, blade.y - player.y) < 75);
    for (let index = 0; index < 200 && !near(); index++) window.step(1 / 60);
    const [blade] = boss.blades.filter(({ stage }) => stage === 'home');
    blade.onDefended(game.clock, state);
    state.playDefenseFeedback(player, true);
    window.step(answered);
  }
  window.step(at);
  for (let index = 0; index < refused; index++) {
    state.damageNumbers.refuse(boss);
    window.step(0.36);
  }
};

const greeting = (time) => {
  const state = window.game.currentState;
  state.fight({ intro: true });
  window.step(time);
};

const SHOTS = [
  ['rest', {}], ['rest-two-left', { move: 'rest', broken: 2 }],
  ['straight-sign', { move: 'straight', at: 0.3 }], ['straight-lane', { move: 'straight', until: 'poised', at: 0.3 }], ['straight-out', { move: 'straight', until: 'out', at: 0.15 }],
  ['straight-stuck', { move: 'straight', until: 'stuck', at: 0.08 }], ['straight-thread', { move: 'straight', until: 'tight', at: 0.45 }], ['straight-home', { move: 'straight', until: 'home', at: 0.15 }],
  ['moon-lane', { move: 'moon', until: 'poised', at: 0.3 }], ['moon-thread', { move: 'moon', until: 'tight', at: 0.45, phase: 2 }],
  ['anchor-fall', { move: 'anchor', at: 0.95 }], ['anchor-thread', { move: 'anchor', until: 'tight', at: 0.5 }],
  ['crossing-lanes', { move: 'crossing', until: 'poised', at: 0.35, phase: 2 }], ['crossing-home', { move: 'crossing', until: 'home', at: 0.1, phase: 2 }],
  ['wheel', { move: 'wheel', at: 0.6, distance: 150 }], ['reach', { move: 'reach', at: 0.7, distance: 190 }],
  ['needles', { move: 'needles', at: 0.8 }], ['mending', { move: 'surge', at: 1, broken: 1 }],
  ['roads-lanes', { move: 'roads', at: 0.5 }], ['roads-home', { move: 'roads', until: 'home', at: 0.2 }],
  ['star-flight', { move: 'star', until: 'flying', at: 0.3 }], ['star-late', { move: 'star', until: 'flying', at: 0.72 }],
  ['win-blade', { move: 'win', at: 0.9, phase: 2 }], ['win-nod', { move: 'win', at: 1.9, phase: 2 }], ['win-sink', { move: 'win', at: 2.7, phase: 2 }],
  ['stun', { move: 'stun', at: 1 }], ['stun-half-mask', { move: 'stun', at: 2, phase: 2 }],
  ['rest-half-mask', { phase: 2 }], ['rest-left', { angle: Math.PI }], ['rest-up', { angle: -Math.PI / 2, distance: 200 }], ['rest-down', { angle: Math.PI / 2, distance: 200 }],
  ['wheel-spin', { move: 'wheel', at: 0.93, distance: 170 }], ['cut', { move: 'cut', at: 0.4, distance: 130 }], ['reach-blow', { move: 'reach', at: 1.05, distance: 190 }],
  ['straight-left', { move: 'straight', until: 'poised', at: 0.3, angle: Math.PI }], ['anchor-drop', { move: 'anchor', at: 1.27, aside: [170, -60] }], ['anchor-stands', { move: 'anchor', until: 'stuck', at: 0.35, aside: [170, -60] }], ['anchor-gold', { move: 'anchor', until: 'tight', at: 0.5, aside: [170, -60] }], ['anchor-home', { move: 'anchor', until: 'home', at: 0.1, aside: [170, -60] }],
  ['answer-1', { move: 'straight', answered: 0.05 }], ['answer-2', { move: 'straight', answered: 0.14 }], ['answer-3', { move: 'straight', answered: 0.3 }], ['answer-4', { move: 'straight', answered: 0.5 }], ['answer-last', { move: 'straight', broken: 3, answered: 0.1 }],
  ['straight-dust', { move: 'straight', until: 'out', at: 0.3, angle: Math.PI, aside: [0, 130] }], ['moon-crescent', { move: 'moon', until: 'out', at: 0.4, angle: Math.PI, aside: [0, 190] }], ['anchor-hit', { move: 'anchor', until: 'stuck', at: 0.08, aside: [170, -60] }],
  ['return-pull', { move: 'anchor', until: 'tight', at: 0.62, aside: [170, -60] }], ['return-yank', { move: 'anchor', until: 'home', at: 0.03, aside: [170, -60] }], ['return-rip', { move: 'straight', until: 'home', at: 0.05, angle: Math.PI, aside: [0, 130] }],
  ['roads-web', { move: 'roads', until: 'stuck', at: 0.35 }], ['roads-first', { move: 'roads', until: 'tight', at: 0.5 }], ['crossing-tight', { move: 'crossing', until: 'tight', at: 0.7, phase: 2 }], ['crossing-second', { move: 'crossing', until: 'home', at: 0.95, phase: 2, aside: [0, 40] }],
  ['wheel-steel', { move: 'wheel', at: 0.88, distance: 290 }], ['wheel-scar', { move: 'wheel', at: 1.25, distance: 290 }], ['reach-stroke', { move: 'reach', at: 1.02, distance: 330, aside: [-60, 90] }], ['reach-ghosts', { move: 'reach', at: 1.12, distance: 330, aside: [-60, 90] }], ['cut-stroke', { move: 'cut', at: 0.58, distance: 250 }], ['mending-late', { move: 'surge', at: 1.45, broken: 1 }],
  ['star-opens', { move: 'anchor', until: 'tight', at: 0.5, aside: [230, -60] }], ['star-home', { move: 'straight', until: 'home', at: 0.2, aside: [-120, 200] }], ['star-crossing', { move: 'crossing', until: 'home', at: 0.3, phase: 2, aside: [0, 200] }], ['star-roads', { move: 'roads', until: 'home', at: 0.25, aside: [0, 60] }], ['star-answer', { move: 'straight', answered: 0.12 }], ['star-answer-late', { move: 'straight', answered: 0.3 }], ['star-fold', { move: 'anchor', until: 'home', at: 0.28, aside: [170, -260] }],
  ['immune-number', { move: 'star', until: 'growing', at: 0.3, refused: 2 }],
  ['caught', { move: 'straight', until: 'home', at: 0.52 }],
];

const only = process.env.ONLY ? new RegExp(process.env.ONLY) : null;

export default async (page) => {
  await page.open();
  await page.evaluate(enter);
  await page.evaluate(begin);
  if (!only) await page.shot('00-list');
  await page.evaluate(meetYori);
  if (!only) await page.shot('01-intro');
  for (const time of only ? [] : [0.4, 0.6, 0.75, 2]) {
    await page.evaluate(greeting, time);
    await page.shot(`01-intro-${time}`);
  }
  for (const [index, [name, settings]] of SHOTS.entries()) {
    if (only && !only.test(name)) continue;
    await page.evaluate(moment, { move: 'rest', ...settings });
    await page.shot(`${String(index + 2).padStart(2, '0')}-${name}`);
  }
};
