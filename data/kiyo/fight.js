export const POISON = {
  most: 3,
  lasts: 6,
  share: 0.007,
  color: '#8fe05a',
  dark: '#2f5f1e',
  bar: { color: '#2f6b1f', stripe: '#a6ee6a', gap: 6, width: 2.5, slant: 0.6, speed: 9, edge: 1.5 },
  bubbles: { each: 4, size: 5, rise: 34, spread: 24, rate: 0.9, opacity: 0.85 },
};

export const KIYO_TIER = {
  name: 'Kiyo', sides: 12, radius: 48, color: '#06090e', outline: '#010204', light: null, mapDot: { color: '#ff4a2e', radius: 5 }, moveSpeed: 250, detectionRange: Infinity,
  recovery: 1, exp: 0, attackTypeWeights: { normal: 1 },
};

const LUNGE = { style: 'lunge', type: 'red', reach: 520, blind: true, maxDistance: 560, travelDuration: 0.26 };
const RING = { style: 'cast', type: 'gold', reach: Infinity, blind: true, cast: 'closeCoil', radius: 96 };

export const KIYO = {
  title: 'The Thing in the Lake',
  colors: { glow: '#a9dccf', rage: '#05080c', shot: '#8fe05a' },
  rules: { phases: 2, tempo: 1, opening: 1.4, combined: false, patience: 1.1 },
  brain: { reactionDelay: 0.16, turnRate: 220, aimLead: 0.5 },
  headSize: 54,
  reward: { share: 1.1, pieces: 14 },
  moves: {
    surge: { style: 'surge', type: 'blue', reach: Infinity, blind: true },
    strike: { ...LUNGE, windup: 0.95 },
    falseStrike: { ...LUNGE, windup: 1.35, fake: { at: 0.69, time: 0.14, reach: 84, back: 0.24 } },
    below: { style: 'script', type: 'red', reach: Infinity, blind: true, script: 'dive' },
    erupt: { style: 'slash', type: 'red', windup: 0.85, reach: Infinity, blind: true, radius: 120, arcDegrees: 360, sweepDuration: 0.12, visualDuration: 0.2 },
    burst: { ...LUNGE, windup: 1.05, travelDuration: 0.3 },
    tailSweep: { style: 'cast', type: 'red', windup: 1.05, reach: Infinity, blind: true, cast: 'sweepTail', beyond: 60, past: 36, degrees: 180, after: 0.42 },
    coil: { ...RING, windup: 1.1, ring: [150, 88] },
    coilSecond: { ...RING, windup: 0.6, ring: [190, 88] },
    dragUnder: { style: 'cast', type: 'gold', windup: 1.05, reach: Infinity, blind: true, cast: 'pullUnder', radius: 130, behind: 74, after: 0.2 },
    flick: { style: 'cast', type: 'normal', windup: 0.55, reach: Infinity, blind: true, cast: 'flickTail', radius: 84, after: 0.22 },
    snap: { style: 'slash', type: 'normal', windup: 0.5, reach: 125, instead: 'flick', blind: true, radius: 130, arcDegrees: 90, sweepDuration: 0.09, visualDuration: 0.18 },
  },
  combos: [
    { intent: 'pressure', weight: 3, suits: ['near'], moves: ['strike', 'coil'] },
    { intent: 'close', weight: 2.2, suits: ['far'], moves: ['below'] },
    { intent: 'pressure', weight: 2, suits: ['near', 'greedy'], moves: ['snap', 'tailSweep', 'strike'] },
    { intent: 'punish', weight: 2, suits: ['far', 'early'], moves: ['strike', 'strike', 'dragUnder'] },
    { intent: 'close', weight: 1.6, suits: ['far', 'cornered'], moves: ['flick', 'below'] },
    { intent: 'pressure', weight: 1.8, suits: ['near'], moves: ['tailSweep', 'coil'] },
    { intent: 'bait', weight: 2.4, phase: 2, suits: ['early'], moves: ['falseStrike', 'tailSweep'] },
    { intent: 'bait', weight: 2, phase: 2, suits: ['early', 'near'], moves: ['strike', 'falseStrike', 'coil'] },
    { intent: 'punish', weight: 2, phase: 2, suits: ['greedy', 'far'], moves: ['flick', 'below', 'dragUnder'] },
  ],
  double: 0.5,
  rising: { wait: 0.55, distance: 126 },
  dive: { back: 0.5, beyond: 130, least: 190, sink: 0.35, speed: 330, maxTime: 2.2, close: 14, ring: { startRadius: 20, endRadius: 170, duration: 0.35, lineWidth: 9 }, shake: { magnitude: 8, duration: 0.24, decay: true } },
  burst: { inside: 70, from: 0, spray: { count: 26, scale: 1.8, arc: 1.7 }, dust: { count: 8, scale: 1.05, reach: 40, wide: 74 } },
  retreat: { back: 1.05, beyond: 150, least: 230, stare: 0.75, lower: 1.05, under: 1.55, drift: 40, speed: 270, turn: 3.4, fade: 0.75, eyes: 0.05, deepest: -1.5, again: 0.45 },
  slip: { back: 0.85, beyond: 200, least: 240, speed: 430, close: 34, maxTime: 1.3, wait: 0.35, lean: 0.35 },
  hold: { first: 0.4, squeezes: 3, share: 0.2, safe: 0.5, ring: [88, 74], shake: { magnitude: 5, duration: 0.14, decay: true } },
  rest: { beside: 30, distance: 126, speed: 330, homing: 430 },
  surge: { distance: 112, speed: 760, arrive: 9 },
  coilHead: 46,
  fall: 0.35,
  fallRoom: 1.4,
  drawBack: { time: 0.45, release: 0.08 },
  tell: { speed: 9, sway: 24 },
  sweepMarks: { shares: [-0.6, 0, 0.6], reach: 0.8 },
  ground: { color: '#a9dccf', ring: { startRadius: 30, endRadius: 150, duration: 0.4, lineWidth: 7 } },
};
