export const BOSS_BREAK = {
  gains: { heavy: 0.12, parry: 0.2, dodge: 0.11, strikeBack: 0.25, crash: 0.2 },
  dodgeGap: 0.3,
  collapse: 4,
  vulnerable: 0.3,
  color: '#ffffff',
  label: { size: 24, drop: 46 },
  burst: { ring: { startRadius: 40, endRadius: 260, duration: 0.45, lineWidth: 10 }, sparks: { count: 34, duration: 0.55, speed: 620, size: 9 }, shake: { magnitude: 10, duration: 0.3, decay: true } },
};

export const BOSS_RANKS = {
  C: { phases: 1, tempo: 1.15, signatureFirst: 18, combined: false },
  B: { phases: 2, tempo: 1, signatureFirst: 15, combined: false },
  A: { phases: 2, tempo: 0.88, signatureFirst: 9, combined: false },
  S: { phases: 2, tempo: 0.82, signatureFirst: 8, combined: true },
};

export const BOSS_AI = {
  patience: 1.3,
  mercy: 0.35,
  suitWeight: 3,
  pause: { link: 0.28, opening: 1.25, rest: [0.15, 0.6] },
  habits: { learn: 0.4, forget: 0.05, known: 0.35, farDistance: 420, farRate: 0.18, earlyLead: 0.55 },
  room: { near: 150, corner: 210, edge: 50, spacing: 260 },
  surge: { first: 12, cooldown: 15 },
};

export const BOSS_PHASE = {
  at: 0.5,
  roar: 1,
  ring: { startRadius: 50, endRadius: 420, duration: 0.6, lineWidth: 12 },
  shake: { magnitude: 7, duration: 0.7, decay: true },
};

const SURGE = { style: 'surge', type: 'blue', reach: Infinity, blind: true };
const FULL_CIRCLE = { arcDegrees: 360, sweepDuration: 0.12, visualDuration: 0.24 };

export const DUNGEON_BOSSES = {
  matt: {
    title: 'The Rootheart',
    colors: { glow: '#ffb347', rage: '#8a3b2a', shot: '#ffcf87' },
    brain: { reactionDelay: 0.2, turnRate: 95, aimLead: 0.4 },
    moves: {
      surge: SURGE,
      swipe: { style: 'slash', type: 'normal', windup: 0.55, reach: 190, radius: 215, arcDegrees: 150, sweepDuration: 0.12, visualDuration: 0.22 },
      sweep: { style: 'slash', type: 'red', windup: 0.95, reach: 230, radius: 265, arcDegrees: 210, sweepDuration: 0.14, visualDuration: 0.26 },
      stomp: { style: 'slash', type: 'gold', windup: 1.1, reach: 190, radius: 230, ...FULL_CIRCLE },
      charge: { style: 'lunge', type: 'red', windup: 1.05, reach: 720, blind: true, maxDistance: 760, travelDuration: 0.42, rush: { distance: 760, duration: 0.42, turnaround: 0.3 } },
      seeds: { style: 'projectile', type: 'normal', windup: 0.6, reach: 760, speed: 400, radius: 13, range: 1100, count: 5, spreadDegrees: 13 },
      roots: { style: 'cast', type: 'normal', windup: 0.7, reach: Infinity, blind: true, cast: 'roots' },
      thicket: { style: 'cast', type: 'normal', windup: 0.7, reach: Infinity, blind: true, cast: 'thicket' },
    },
    combos: [
      { intent: 'pressure', weight: 3, suits: ['near'], moves: ['swipe', 'swipe', 'sweep'] },
      { intent: 'pressure', weight: 2, suits: ['near', 'cornered'], moves: ['swipe', 'stomp'] },
      { intent: 'bait', weight: 1.4, suits: ['early'], moves: ['swipe', { move: 'sweep', hold: 0.4 }, 'stomp'] },
      { intent: 'close', weight: 2, suits: ['far', 'hidden'], moves: ['charge', 'swipe'] },
      { intent: 'punish', weight: 1.4, suits: ['greedy', 'far'], moves: ['seeds', 'charge'] },
      { intent: 'pressure', weight: 2, phase: 2, suits: ['early'], moves: ['charge', 'sweep', { move: 'stomp', hold: 0.3 }] },
    ],
    signature: { cooldown: 20, moves: ['roots'], enraged: ['roots', 'thicket'], combined: ['roots', 'thicket', 'charge'] },
    bark: { arcDegrees: 170, health: 12, chips: { normal: 1, heavy: 4, beast: 0.4 }, broken: 9, offset: 8, width: 13, face: '#c79a6b', edge: '#3b2320', sparks: { count: 7, duration: 0.22, speed: 260, size: 5, fanDegrees: 120 }, shatter: { count: 26, duration: 0.5, speed: 460, size: 10 } },
    back: { bonus: 0.25 },
    crash: { stun: 2, shake: { magnitude: 11, duration: 0.3, decay: true } },
    roots: { fan: [-28, 0, 28], length: 1500, width: 74, delay: 0.95, gap: 0.26, thicket: { rows: 4, delay: 1, gap: 0.3 } },
  },
  qyrie: {
    title: 'The Twin Moon',
    colors: { glow: '#cbb8ff', rage: '#7a2f8f', shot: '#e6dbff' },
    brain: { reactionDelay: 0.14, turnRate: 300, aimLead: 0.7 },
    moves: {
      surge: SURGE,
      cut: { style: 'slash', type: 'normal', windup: 0.45, reach: 170, radius: 195, arcDegrees: 130, sweepDuration: 0.1, visualDuration: 0.2 },
      dart: { style: 'lunge', type: 'normal', windup: 0.5, reach: 360, maxDistance: 360, travelDuration: 0.2 },
      moonslash: { style: 'slash', type: 'gold', windup: 0.95, reach: 230, radius: 260, arcDegrees: 200, sweepDuration: 0.12, visualDuration: 0.24 },
      echo: { style: 'slash', type: 'gold', windup: 0.72, reach: 260, radius: 260, arcDegrees: 200, sweepDuration: 0.12, visualDuration: 0.24 },
      crescent: { style: 'projectile', type: 'gold', windup: 0.8, reach: 760, speed: 430, radius: 34, range: 1200 },
      spin: { style: 'slash', type: 'red', windup: 0.85, reach: 200, radius: 235, ...FULL_CIRCLE },
      split: { style: 'script', type: 'normal', reach: Infinity, blind: true, script: 'split' },
    },
    combos: [
      { intent: 'pressure', weight: 3, suits: ['near'], link: 0.18, moves: ['moonslash', 'echo', 'spin'] },
      { intent: 'pressure', weight: 2, suits: ['near', 'cornered'], link: 0.16, moves: ['cut', 'cut', 'moonslash'] },
      { intent: 'bait', weight: 1.4, suits: ['early'], moves: ['dart', { move: 'moonslash', hold: 0.4 }, 'echo'] },
      { intent: 'close', weight: 2, suits: ['far', 'hidden'], moves: ['dart', 'dart', 'spin'] },
      { intent: 'punish', weight: 1.6, suits: ['greedy', 'far'], moves: ['crescent', 'dart'] },
      { intent: 'pressure', weight: 2.4, phase: 2, suits: ['near'], link: 0.14, moves: ['moonslash', 'echo', 'echo', 'spin'] },
    ],
    signature: { cooldown: 18, moves: ['split'], enraged: ['split', 'crescent', 'moonslash'], combined: ['split', 'moonslash', 'echo', 'spin'] },
    split: { vanish: 0.5, distance: 250, life: 7, hitsToReveal: 3, twins: 1, combinedTwins: 2, burst: { radius: 165, delay: 0.65 } },
    shadow: { drop: 26, opacity: 0.45 },
  },
  terence: {
    title: 'The Everfrost',
    colors: { glow: '#a9e8ff', rage: '#23508f', shot: '#e4f8ff' },
    brain: { reactionDelay: 0.18, turnRate: 200, aimLead: 0.6 },
    moves: {
      surge: SURGE,
      stab: { style: 'lunge', type: 'normal', windup: 0.55, reach: 300, maxDistance: 300, travelDuration: 0.22 },
      shards: { style: 'projectile', type: 'normal', windup: 0.55, reach: 760, speed: 440, radius: 12, range: 1200, count: 5, spreadDegrees: 12 },
      breath: { style: 'slash', type: 'red', windup: 0.95, reach: 250, radius: 300, arcDegrees: 120, sweepDuration: 0.14, visualDuration: 0.3 },
      icicles: { style: 'cast', type: 'normal', windup: 0.55, reach: Infinity, blind: true, cast: 'icicles' },
      glacier: { style: 'projectile', type: 'gold', windup: 1, reach: 800, speed: 390, radius: 46, range: 1300 },
      freeze: { style: 'script', type: 'normal', reach: Infinity, blind: true, script: 'freeze' },
    },
    combos: [
      { intent: 'pressure', weight: 2.6, suits: ['near'], moves: ['stab', 'breath'] },
      { intent: 'pressure', weight: 2, suits: ['cornered', 'hidden'], moves: ['icicles', 'breath'] },
      { intent: 'bait', weight: 1.4, suits: ['early'], moves: ['shards', { move: 'breath', hold: 0.4 }] },
      { intent: 'close', weight: 1.8, suits: ['far', 'hidden'], moves: ['icicles', 'stab', 'stab'] },
      { intent: 'punish', weight: 1.8, suits: ['greedy', 'far'], moves: ['shards', 'glacier'] },
      { intent: 'pressure', weight: 2.2, phase: 2, suits: ['early'], moves: ['icicles', 'shards', 'glacier'] },
    ],
    signature: { cooldown: 24, moves: ['freeze'], enraged: ['freeze', 'shards'], combined: ['freeze', 'icicles', 'glacier'] },
    pillars: { spots: [[365, 295], [1075, 295], [365, 585], [1075, 585]], size: 88, least: 2, rise: 0.45, shelter: 190, labelTop: 125, body: '#bfe9f8', top: '#f2fcff', edge: '#2d5578', safe: '#8dffb0', burst: { count: 26, duration: 0.5, speed: 480, size: 10 } },
    icicles: { count: 5, ring: 170, radius: 74, delay: 1, gap: 0.12 },
    frost: { radius: 96, life: 7, max: 9, slow: 0.4, breath: [[120, -26], [150, 26], [235, 0]] },
    freeze: { glide: 0.6, channel: 2.7, icicleEvery: 0.8 },
  },
  frank: {
    title: 'The Last Sun',
    colors: { glow: '#ffd76b', rage: '#c23a1e', shot: '#fff0b8' },
    brain: { reactionDelay: 0.16, turnRate: 260, aimLead: 0.7 },
    moves: {
      surge: SURGE,
      cleave: { style: 'slash', type: 'normal', windup: 0.5, reach: 175, radius: 205, ...FULL_CIRCLE },
      roll: { style: 'lunge', type: 'normal', windup: 0.55, reach: 380, maxDistance: 380, travelDuration: 0.24 },
      blades: { style: 'slash', type: 'red', windup: 0.95, reach: 220, radius: 270, ...FULL_CIRCLE },
      flares: { style: 'projectile', type: 'normal', windup: 0.6, reach: 760, speed: 360, radius: 13, range: 1100, count: 10, spreadDegrees: 36 },
      lance: { style: 'projectile', type: 'gold', windup: 1, reach: 800, speed: 470, radius: 36, range: 1300 },
      dive: { style: 'script', type: 'normal', reach: Infinity, blind: true, script: 'dive' },
      erupt: { style: 'slash', type: 'gold', windup: 0.95, reach: Infinity, blind: true, radius: 150, ...FULL_CIRCLE },
      hands: { style: 'script', type: 'normal', reach: Infinity, blind: true, script: 'hands' },
    },
    combos: [
      { intent: 'pressure', weight: 2.6, suits: ['near'], moves: ['cleave', 'cleave', 'blades'] },
      { intent: 'pressure', weight: 2, suits: ['cornered', 'near'], moves: ['roll', 'blades'] },
      { intent: 'bait', weight: 1.4, suits: ['early'], moves: ['roll', { move: 'blades', hold: 0.4 }] },
      { intent: 'close', weight: 2.2, suits: ['far', 'hidden'], moves: ['dive'] },
      { intent: 'punish', weight: 1.8, suits: ['greedy', 'far'], moves: ['lance', 'roll'] },
      { intent: 'pressure', weight: 2.2, phase: 2, suits: ['far', 'early'], moves: ['flares', 'dive'] },
    ],
    signature: { cooldown: 24, moves: ['hands'], enraged: ['hands'], combined: ['hands', 'dive'] },
    dive: { sink: 0.35, speed: 320, maxTime: 1.8, close: 14, mound: '#7a5e42', dust: '#ffe3ab', crumbs: 12, eruption: { startRadius: 20, endRadius: 190, duration: 0.35, lineWidth: 10 }, sparks: { count: 26, duration: 0.45, speed: 520, size: 9 }, shake: { magnitude: 9, duration: 0.24, decay: true } },
    hands: { glide: 0.6, warn: 1.2, time: 6.5, speed: 0.5, enragedSpeed: 0.6, turnAt: 0.5, turnPause: 0.5, width: 34, length: 1500, step: 14, hitGap: 0.6, share: 0.9, flareEvery: 1.7 },
    blades: { count: 8, inner: 0.95, outer: 1.42, spin: 1.4, fastSpin: 9, color: '#fff3cf', edge: '#6b3417' },
  },
};

export const HAZARD_VIEW = {
  linger: 0.4,
  colors: { normal: '#ffffff', red: '#ff3030', gold: '#ffc21a' },
  floor: 0.12,
  fill: 0.3,
  line: 3,
};

export const BOSS_INTRO = {
  duration: 2.3,
  pan: 0.45,
  back: 0.4,
  zoom: 1.35,
  lift: 70,
  bars: { height: 84, color: '#0c0914', time: 0.25 },
  slam: { at: 0.5, time: 0.16, from: 2.3 },
  flash: { opacity: 0.45, time: 0.22 },
  shake: { magnitude: 9, duration: 0.3, decay: true },
  letter: { height: 78, spacing: 34, miter: 2.9, width: 17, edge: 13, ink: '#120c1c' },
  slash: { at: 0.72, time: 0.18, reach: 440, width: 7 },
  y: 528,
  title: { at: 0.8, time: 0.25, offset: 74, size: 20, spacing: 7 },
  fade: 0.3,
};

export const BOSS_CAMERA = { share: 0.5, reachX: 260, reachY: 210, ease: 4 };

export const BOSS_PANEL = {
  gap: 7,
  bar: { height: 7, back: '#17121f', color: '#ffe08a', full: '#ffffff', flash: 0.3 },
  notch: { width: 3, color: '#17121f' },
  title: { size: 16 },
};
