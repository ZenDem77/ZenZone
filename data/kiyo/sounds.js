import { bossRecipe, OOH } from '../soundParts.js';

const water = (from, to, peak, shape = {}) => ({ filter: 'lowpass', from, to, q: 0.8, attack: 0.05, decay: 0.4, peak, ...shape });
const spray = (from, to, peak, shape = {}) => ({ filter: 'bandpass', from, to, q: 0.7, attack: 0.02, decay: 0.3, peak, ...shape });
const depth = (from, to, peak, shape = {}) => ({ from, to, attack: 0.25, decay: 0.8, peak, ...shape });
const bubble = (from, start, peak) => ({ from, to: from * 1.9, start, attack: 0.012, decay: 0.09, peak });
const rising = (count, from, gap, peak, start = 0) => Array.from({ length: count }, (_, index) => bubble(from * (1 + ((index * 5) % 4) * 0.22), start + index * gap * (1 - index / count / 3), peak * (0.6 + ((index * 3) % 3) * 0.2)));

export const KIYO_LOOPS = {
  kiyoDeep: {
    bus: 'ambience', fadeIn: 1.4, fadeOut: 1.2,
    tones: [{ from: 41, level: 0.09, pulse: { rate: 0.07, depth: 0.8 } }, { from: 61.7, level: 0.05, wobble: { rate: 0.11, depth: 2 }, pulse: { rate: 0.05, depth: 0.9 } }],
    noises: [{ filter: 'lowpass', from: 190, level: 0.12, sweep: { rate: 0.06, depth: 70 }, pulse: { rate: 0.09, depth: 0.7 } }],
  },
  kiyoRough: {
    bus: 'ambience', fadeIn: 1.2, fadeOut: 1.6,
    tones: [{ from: 38, level: 0.05, pulse: { rate: 0.16, depth: 0.8 } }],
    noises: [{ filter: 'bandpass', from: 640, q: 0.6, level: 0.13, sweep: { rate: 0.21, depth: 300 }, pulse: { rate: 0.27, depth: 0.7 } }, { filter: 'lowpass', from: 320, level: 0.2, pulse: { rate: 0.33, depth: 0.6 } }],
  },
  kiyoSwim: {
    bus: 'ambience', fadeIn: 0.4, fadeOut: 0.7,
    tones: [{ from: 47, level: 0.06, pulse: { rate: 0.5, depth: 0.6 } }],
    noises: [{ filter: 'bandpass', from: 520, q: 0.7, level: 0.11, sweep: { rate: 0.6, depth: 220 }, pulse: { rate: 0.55, depth: 0.6 } }, { filter: 'lowpass', from: 260, level: 0.16, pulse: { rate: 0.8, depth: 0.5 } }],
  },
};

const hiss = (from, to, peak, shape = {}) => ({ filter: 'bandpass', from, to, q: 1.6, attack: 0.12, decay: 0.4, peak, flicker: { rate: 27, depth: 0.35 }, ...shape });
const rope = (from, to, peak, shape = {}) => ({ filter: 'bandpass', from, to, q: 8, attack: 0.3, decay: 0.3, peak, buzz: { rate: 19, depth: 0.9 }, ...shape });

export const KIYO_VOICES = {
  impact: 'kiyoBite',
  roar: 'kiyoRoar',
  breath: ['kiyoInhale', 'kiyoMist'],
  every: [2.6, 5],
  body: { tongue: 'kiyoTongue', hiss: 'kiyoIdle', hurt: 'kiyoHurt', angry: 'kiyoAngry', leave: 'kiyoLeave' },
  land: { crawl: 'kiyoCrawl', thud: 'kiyoThud' },
  moves: {
    surge: ['kiyoTighten', 'kiyoFlood'],
    strike: ['kiyoDraw', 'kiyoStrike'],
    falseStrike: ['kiyoSway', 'kiyoStrikeLate'],
    below: ['kiyoDive', 'kiyoHunt'],
    erupt: ['kiyoRumble', 'kiyoErupt'],
    burst: ['kiyoStalk', 'kiyoBurst'],
    tailSweep: ['kiyoTailLift', 'kiyoTailSweep'],
    coil: ['kiyoCoilClose', 'kiyoCoilGrip'],
    coilSecond: ['kiyoCoilAgain', 'kiyoCoilGripAgain'],
    dragUnder: ['kiyoWhirl', 'kiyoGulp'],
    flick: ['kiyoRipple', 'kiyoSlap'],
    snap: ['kiyoHiss', 'kiyoSnap'],
  },
};

const ENDING = {
  deepNight: bossRecipe({ gain: 0.8, reverb: 0.7, noises: [hiss(420, 300, 0.12, { q: 0.8, attack: 1.2, decay: 2, flicker: { rate: 0.6, depth: 0.4 } }), water(170, 230, 0.2, { attack: 1, decay: 2 })], tones: [bubble(760, 0.9, 0.05), bubble(610, 1.9, 0.04)] }),
  deepGaze: bossRecipe({ gain: 0.9, reverb: 0.9, noises: [hiss(2300, 3400, 0.05, { q: 5, attack: 0.3, decay: 0.7 })], tones: [depth(58.3, 55, 0.3, { attack: 0.35, decay: 1.8 }), depth(61.7, 59.6, 0.2, { attack: 0.4, decay: 1.9 }), depth(932, 924, 0.016, { attack: 0.5, decay: 1.4 })] }),
  deepBreath: bossRecipe({ reverb: 0.7, noises: [hiss(700, 420, 0.3, { q: 0.9, attack: 0.5, decay: 0.9 }), hiss(2600, 1300, 0.1, { attack: 0.55, decay: 0.7 })], tones: [depth(46, 34, 0.25, { attack: 0.5, decay: 0.9 })] }),
  deepLower: bossRecipe({ gain: 0.9, reverb: 0.7, noises: [water(180, 520, 0.42, { attack: 1.1, decay: 1.4 }), spray(1100, 520, 0.06, { start: 0.4, attack: 0.9, decay: 1.2, flicker: { rate: 6, depth: 0.6 } })], tones: [depth(52, 33, 0.3, { attack: 0.8, decay: 1.8 }), ...rising(5, 230, 0.32, 0.04, 0.8)] }),
  deepLowerShort: bossRecipe({ gain: 0.9, reverb: 0.5, noises: [water(180, 520, 0.42, { attack: 0.5, decay: 0.9 })], tones: [depth(52, 34, 0.3, { attack: 0.4, decay: 0.9 })] }),
  deepClose: bossRecipe({ gain: 0.95, reverb: 0.8, noises: [water(620, 130, 0.45, { attack: 0.25, decay: 1.4 })], tones: [depth(44, 27, 0.34, { attack: 0.3, decay: 1.6 }), ...rising(8, 170, 0.15, 0.08, 0.35)] }),
  deepCloseShort: bossRecipe({ gain: 0.9, reverb: 0.5, noises: [water(620, 140, 0.45, { attack: 0.12, decay: 0.7 })], tones: [depth(44, 29, 0.32, { attack: 0.15, decay: 0.7 }), ...rising(4, 190, 0.1, 0.07, 0.15)] }),
  deepDrip: bossRecipe({ gain: 0.7, reverb: 0.8, tones: [bubble(980, 0, 0.12), bubble(640, 0.05, 0.05)] }),
};

const FIGHT = {
  kiyoWake: bossRecipe({ drive: 1.6, reverb: 0.5, noises: [water(260, 1700, 0.8, { attack: 0.06, decay: 1.2 }), spray(1400, 500, 0.4, { decay: 0.9 }), hiss(2600, 1700, 0.16, { start: 0.25, attack: 0.2, decay: 0.9 })], tones: [depth(62, 37, 0.4, { attack: 0.05, decay: 1.2 })] }),
  kiyoSink: bossRecipe({ gain: 0.9, reverb: 0.5, noises: [water(900, 160, 0.5, { attack: 0.1, decay: 1.4 })], tones: [depth(58, 33, 0.3, { decay: 1.3 }), ...rising(7, 170, 0.16, 0.09, 0.3)] }),
  kiyoRoar: bossRecipe({ drive: 2.2, reverb: 0.7, noises: [hiss(3100, 1300, 0.4, { attack: 0.15, decay: 1.5 }), water(300, 1100, 0.6, { attack: 0.2, decay: 1.3 })], tones: [{ type: 'sawtooth', from: 73, to: 49, attack: 0.12, decay: 1.4, peak: 0.2, buzz: { rate: 17, depth: 0.9 } }, depth(41, 34, 0.35, { decay: 1.5 })] }),
  kiyoBite: bossRecipe({ drive: 1.8, noises: [spray(1500, 320, 0.7, { attack: 0.002, decay: 0.2 }), water(380, 180, 0.6, { attack: 0.005, decay: 0.3 })] }),
  kiyoFake: bossRecipe({ gain: 0.8, noises: [spray(500, 1700, 0.3, { attack: 0.05, decay: 0.12 }), hiss(2900, 2300, 0.12, { attack: 0.04, decay: 0.12 })] }),
  kiyoSqueeze: bossRecipe({ drive: 1.4, noises: [rope(240, 420, 0.7, { attack: 0.08, decay: 0.25 })] }),
  poisonDose: bossRecipe({ gain: 0.7, reverb: 0.2, tones: rising(5, 420, 0.05, 0.1), noises: [hiss(4200, 2200, 0.14, { attack: 0.02, decay: 0.35 })] }),
  kiyoTighten: bossRecipe({ reverb: 0.5, noises: [water(200, 900, 0.6, { attack: 1.4, decay: 0.4 }), rope(160, 330, 0.35, { attack: 1.4, decay: 0.3 })], tones: [depth(36, 62, 0.35, { attack: 1.5, decay: 0.3 })] }),
  kiyoFlood: bossRecipe({ drive: 1.8, reverb: 0.5, noises: [water(1600, 240, 1, { attack: 0.02, decay: 1.1 }), hiss(3600, 1500, 0.25, { attack: 0.05, decay: 0.8 })], tones: [depth(55, 36, 0.45, { attack: 0.04, decay: 1 })] }),
  kiyoInhale: bossRecipe({ reverb: 0.5, noises: [hiss(900, 3000, 0.3, { attack: 1.45, decay: 0.25 }), water(180, 420, 0.3, { attack: 1.3, decay: 0.4 })], tones: [depth(49, 73, 0.24, { attack: 1.5, decay: 0.3 })] }),
  kiyoMist: bossRecipe({ drive: 1.5, reverb: 0.6, noises: [hiss(3400, 1100, 0.8, { attack: 0.03, decay: 1.4 }), spray(1200, 500, 0.4, { attack: 0.04, decay: 1.1 })], tones: [depth(52, 38, 0.3, { attack: 0.05, decay: 0.9 })] }),
  kiyoDraw: bossRecipe({ noises: [spray(1700, 420, 0.4, { q: 1.4, attack: 0.5, decay: 0.3 }), rope(320, 520, 0.2, { attack: 0.55, decay: 0.2 })] }),
  kiyoStrike: bossRecipe({ drive: 2, reverb: 0.25, noises: [spray(420, 2300, 1, { attack: 0.03, decay: 0.3 }), water(700, 220, 0.8, { attack: 0.02, decay: 0.5 })], tones: [depth(82, 41, 0.3, { attack: 0.03, decay: 0.3 })] }),
  kiyoSway: bossRecipe({ noises: [spray(1500, 620, 0.35, { q: 1.4, attack: 0.5, decay: 0.7, flicker: { rate: 5, depth: 0.7 } }), hiss(2300, 2700, 0.12, { attack: 0.4, decay: 0.7 })] }),
  kiyoStrikeLate: bossRecipe({ drive: 2.1, reverb: 0.3, noises: [spray(520, 2700, 1, { attack: 0.025, decay: 0.28 }), hiss(3300, 1700, 0.35, { attack: 0.03, decay: 0.35 }), water(620, 200, 0.8, { attack: 0.02, decay: 0.5 })] }),
  kiyoDive: bossRecipe({ reverb: 0.3, noises: [water(1100, 210, 0.7, { attack: 0.04, decay: 0.7 }), spray(900, 260, 0.25, { decay: 0.4 })], tones: rising(5, 210, 0.07, 0.1, 0.2) }),
  kiyoHunt: bossRecipe({ reverb: 0.4, tones: [...rising(12, 170, 0.13, 0.12), depth(39, 52, 0.25, { attack: 0.9, decay: 0.6 })], noises: [water(170, 330, 0.3, { attack: 0.8, decay: 0.7 })] }),
  kiyoRumble: bossRecipe({ drive: 1.5, noises: [water(140, 700, 0.8, { attack: 0.7, decay: 0.2, flicker: { rate: 15, depth: 0.7 } })], tones: rising(9, 240, 0.07, 0.14) }),
  kiyoErupt: bossRecipe({ drive: 2.4, reverb: 0.4, noises: [spray(600, 2100, 1, { attack: 0.01, decay: 0.7 }), water(1500, 240, 1.1, { attack: 0.01, decay: 0.9 })], tones: [depth(73, 37, 0.45, { attack: 0.045, decay: 0.7 })] }),
  kiyoTailLift: bossRecipe({ reverb: 0.3, noises: [water(400, 1300, 0.5, { attack: 0.7, decay: 0.35 }), spray(2300, 1500, 0.22, { attack: 0.5, decay: 0.6, flicker: { rate: 21, depth: 0.8 } })] }),
  kiyoTailSweep: bossRecipe({ drive: 2.1, reverb: 0.4, noises: [spray(380, 1900, 1.1, { attack: 0.09, decay: 0.8 }), water(1000, 190, 1, { attack: 0.06, decay: 1 })], tones: [depth(61, 35, 0.4, { attack: 0.06, decay: 0.8 })] }),
  kiyoCoilClose: bossRecipe({ noises: [rope(190, 520, 0.7, { attack: 0.9, decay: 0.2 }), water(300, 760, 0.4, { attack: 0.8, decay: 0.3 })] }),
  kiyoCoilGrip: bossRecipe({ drive: 1.8, noises: [rope(520, 230, 1, { attack: 0.02, decay: 0.4 }), water(700, 240, 0.6, { attack: 0.02, decay: 0.4 })] }),
  kiyoCoilAgain: bossRecipe({ noises: [rope(280, 760, 0.8, { attack: 0.45, decay: 0.15 }), water(400, 1000, 0.4, { attack: 0.4, decay: 0.2 })] }),
  kiyoCoilGripAgain: bossRecipe({ drive: 2, noises: [rope(640, 260, 1.1, { attack: 0.015, decay: 0.45 }), spray(1100, 380, 0.5, { attack: 0.01, decay: 0.3 })] }),
  kiyoWhirl: bossRecipe({ reverb: 0.3, noises: [water(260, 760, 0.55, { attack: 0.8, decay: 0.4 }), spray(520, 1500, 0.3, { q: 1.3, attack: 0.9, decay: 0.35, flicker: { rate: 6, depth: 0.7 } })], tones: [...rising(8, 300, 0.1, 0.09), depth(44, 66, 0.24, { attack: 0.9, decay: 0.3 })] }),
  kiyoGulp: bossRecipe({ drive: 1.7, reverb: 0.4, noises: [water(1300, 150, 1, { attack: 0.03, decay: 1.1 })], tones: [depth(110, 34, 0.5, { attack: 0.06, decay: 0.9 }), ...rising(9, 150, 0.12, 0.14, 0.35)] }),
  kiyoRipple: bossRecipe({ gain: 0.7, noises: [spray(900, 1500, 0.2, { attack: 0.3, decay: 0.2 })], tones: rising(3, 520, 0.09, 0.07) }),
  kiyoSlap: bossRecipe({ drive: 1.5, noises: [spray(2400, 700, 0.9, { attack: 0.003, decay: 0.22 }), water(600, 260, 0.5, { attack: 0.008, decay: 0.35 })] }),
  kiyoStalk: bossRecipe({ gain: 0.9, reverb: 0.5, noises: [water(150, 480, 0.5, { attack: 0.8, decay: 0.25 }), hiss(1500, 2600, 0.16, { attack: 0.85, decay: 0.2 })], tones: [...rising(7, 200, 0.11, 0.09), depth(37, 55, 0.3, { attack: 0.85, decay: 0.3 })] }),
  kiyoBurst: bossRecipe({ drive: 2, reverb: 0.4, noises: [water(1500, 260, 1, { attack: 0.02, decay: 0.8 }), spray(600, 2600, 0.8, { attack: 0.03, decay: 0.45 }), hiss(3200, 1500, 0.35, { attack: 0.03, decay: 0.5 })], tones: [depth(78, 39, 0.35, { attack: 0.03, decay: 0.5 })] }),
  kiyoCrawl: bossRecipe({ gain: 0.8, reverb: 0.2, noises: [spray(620, 1250, 0.3, { q: 0.9, attack: 0.18, decay: 0.7, flicker: { rate: 31, depth: 0.55 } }), rope(190, 120, 0.3, { attack: 0.2, decay: 0.6 }), water(240, 160, 0.3, { attack: 0.12, decay: 0.6 })] }),
  kiyoThud: bossRecipe({ drive: 1.5, reverb: 0.2, noises: [spray(1500, 420, 0.7, { attack: 0.003, decay: 0.16 }), water(320, 120, 0.7, { attack: 0.006, decay: 0.3 }), spray(2600, 1500, 0.2, { start: 0.05, attack: 0.02, decay: 0.35, flicker: { rate: 38, depth: 0.7 } })] }),
  kiyoLeave: bossRecipe({ gain: 0.9, reverb: 0.6, noises: [hiss(2400, 1100, 0.3, { attack: 0.25, decay: 1.5 }), water(420, 190, 0.4, { attack: 0.4, decay: 1.8 }), rope(170, 110, 0.18, { attack: 0.3, decay: 0.9 })], tones: [depth(52, 36, 0.24, { attack: 0.4, decay: 1.7 })] }),
  kiyoHiss: bossRecipe({ noises: [hiss(3500, 2700, 0.5, { attack: 0.18, decay: 0.3 })] }),
  kiyoSnap: bossRecipe({ drive: 1.8, noises: [spray(2000, 480, 0.9, { attack: 0.002, decay: 0.14 }), hiss(3000, 1500, 0.3, { attack: 0.01, decay: 0.16 })] }),
};

const FEEL = {
  kiyoUnder: bossRecipe({ gain: 1.1, reverb: 0.6, noises: [water(420, 150, 0.7, { attack: 0.06, decay: 1.3 })], tones: [depth(62, 38, 0.36, { attack: 0.08, decay: 1.2 }), ...rising(12, 190, 0.09, 0.13, 0.1)] }),
  kiyoCurtain: bossRecipe({ drive: 1.4, reverb: 0.35, noises: [spray(900, 2600, 0.5, { attack: 0.08, decay: 0.3 }), spray(3200, 1100, 0.35, { start: 0.22, attack: 0.1, decay: 0.7, flicker: { rate: 17, depth: 0.6 } }), water(520, 260, 0.4, { attack: 0.06, decay: 0.6 })] }),
  kiyoDrench: bossRecipe({ gain: 0.8, reverb: 0.15, noises: [spray(2600, 900, 0.5, { attack: 0.004, decay: 0.24 })], tones: [bubble(1150, 0.32, 0.05), bubble(840, 0.6, 0.045), bubble(1010, 1, 0.035)] }),
  kiyoStorm: bossRecipe({ drive: 1.4, reverb: 0.7, noises: [water(150, 620, 0.7, { attack: 1.1, decay: 1.7 }), hiss(420, 760, 0.2, { q: 0.8, attack: 1, decay: 1.6, flicker: { rate: 3, depth: 0.5 } }), spray(1500, 700, 0.18, { start: 0.7, attack: 0.7, decay: 1.3 })], tones: [depth(33, 47, 0.38, { attack: 1.1, decay: 1.6 })] }),
  snagCrack: bossRecipe({ gain: 0.8, reverb: 0.4, vary: { pitch: 0.16, gain: 0.15 }, noises: [spray(1900, 700, 0.5, { attack: 0.002, decay: 0.07 }), rope(210, 130, 0.35, { start: 0.05, attack: 0.12, decay: 0.6 })] }),
  snagFall: bossRecipe({ drive: 1.4, reverb: 0.4, vary: { pitch: 0.14, gain: 0.15 }, noises: [water(1200, 230, 0.7, { attack: 0.01, decay: 0.8 }), spray(1800, 600, 0.4, { attack: 0.01, decay: 0.5 })], tones: [depth(84, 46, 0.22, { attack: 0.03, decay: 0.4 })] }),
  kiyoGone: bossRecipe({ gain: 0.6, reverb: 0.6, noises: [water(420, 160, 0.3, { attack: 0.15, decay: 0.8 }), hiss(1400, 800, 0.1, { attack: 0.2, decay: 0.7 })], tones: rising(5, 210, 0.1, 0.06, 0.25) }),
  kiyoParting: bossRecipe({ gain: 0.7, reverb: 0.7, noises: [water(190, 430, 0.32, { attack: 1.1, decay: 2 }), hiss(1500, 950, 0.07, { q: 1, start: 0.9, attack: 0.7, decay: 1.1 })], tones: [depth(46, 37, 0.16, { attack: 1, decay: 1.9 })] }),
  kiyoOmen: bossRecipe({ gain: 0.7, reverb: 0.8, noises: [water(140, 260, 0.26, { attack: 0.9, decay: 1.3 })], tones: [depth(41.2, 38.9, 0.26, { attack: 0.8, decay: 1.5 }), depth(43.6, 41.2, 0.13, { attack: 0.9, decay: 1.4 })] }),
};

export const KIYO_SOUNDS = {
  ...FIGHT,
  ...ENDING,
  ...FEEL,
  lakeShiver: { vary: { pitch: 0.12, gain: 0.2 }, voices: 2, gap: 0.5, tones: [{ type: 'triangle', from: 380, to: 300, attack: 0.05, decay: 0.35, peak: 0.05, wobble: { rate: 15, depth: 36 } }] },
  kiyoTongue: bossRecipe({ gain: 0.5, noises: [hiss(4600, 3900, 0.12, { attack: 0.04, decay: 0.3, flicker: { rate: 24, depth: 0.95 } })] }),
  kiyoIdle: bossRecipe({ gain: 0.7, reverb: 0.35, noises: [hiss(2100, 1500, 0.2, { q: 1, attack: 0.5, decay: 1.1 })], tones: [depth(44, 38, 0.12, { attack: 0.4, decay: 1 })] }),
  kiyoHurt: bossRecipe({ drive: 1.8, reverb: 0.5, noises: [hiss(3300, 900, 0.4, { attack: 0.03, decay: 1.5 })], tones: [{ type: 'sawtooth', from: 98, to: 41, attack: 0.04, decay: 1.2, peak: 0.16, buzz: { rate: 15, depth: 0.9 } }] }),
  kiyoAngry: bossRecipe({ drive: 1.5, reverb: 0.3, noises: [hiss(1700, 3400, 0.4, { attack: 0.3, decay: 0.6 })], tones: [depth(46, 62, 0.2, { attack: 0.3, decay: 0.5 })] }),
  kiyoLurk: bossRecipe({ gain: 0.6, reverb: 0.8, noises: [hiss(1500, 1050, 0.12, { q: 1.1, attack: 0.9, decay: 1.4 })], tones: rising(6, 170, 0.24, 0.06) }),
  kiyoRoll: bossRecipe({ gain: 0.7, reverb: 0.35, noises: [water(420, 900, 0.3, { attack: 0.5, decay: 1.6 }), spray(1500, 700, 0.06, { start: 0.5, attack: 0.4, decay: 1.4 })], tones: [depth(46, 40, 0.12, { attack: 0.5, decay: 1.4 })] }),
  kiyoSlide: bossRecipe({ gain: 0.6, reverb: 0.45, noises: [water(240, 380, 0.3, { attack: 0.7, decay: 1.7 })], tones: [depth(52, 41, 0.14, { attack: 0.7, decay: 1.6 })] }),
  kiyoBubbles: bossRecipe({ gain: 0.6, reverb: 0.3, tones: rising(11, 190, 0.19, 0.1), noises: [water(300, 500, 0.1, { attack: 0.4, decay: 1.6 })] }),
  kiyoCircle: bossRecipe({ gain: 0.9, reverb: 0.4, noises: [water(180, 620, 0.32, { attack: 0.75, decay: 0.45 })], tones: [depth(38, 58, 0.24, { attack: 0.8, decay: 0.4 })] }),
  sightDrain: bossRecipe({ reverb: 0.5, noises: [spray(2400, 160, 0.16, { q: 1.2, attack: 0.1, decay: 1.7 })], tones: [depth(98, 37, 0.14, { attack: 0.3, decay: 1.6 })] }),
  kiyoHump: bossRecipe({ gain: 0.45, reverb: 0.5, noises: [water(170, 560, 0.3, { attack: 0.45, decay: 0.9 }), spray(900, 420, 0.06, { start: 0.3, attack: 0.3, decay: 0.8 })], tones: [depth(37, 45, 0.14, { attack: 0.5, decay: 0.9 })] }),
  sightWake: bossRecipe({ gain: 0.8, reverb: 0.5, noises: [water(180, 460, 0.3, { attack: 0.9, decay: 1.3 }), spray(700, 1200, 0.05, { start: 0.3, attack: 0.8, decay: 1.1 })], tones: [depth(41, 46, 0.16, { attack: 1, decay: 1.2 })] }),
  sightSink: bossRecipe({ gain: 0.8, reverb: 0.5, noises: [water(760, 170, 0.32, { attack: 0.15, decay: 1.2 })], tones: [depth(47, 32, 0.22, { attack: 0.2, decay: 1.2 }), ...rising(6, 180, 0.13, 0.07, 0.3)] }),
  sightCoil: bossRecipe({ reverb: 0.4, noises: [water(500, 1300, 0.34, { attack: 0.45, decay: 1.7 }), spray(2600, 1100, 0.08, { start: 0.4, attack: 0.5, decay: 1.3 })], tones: [depth(43, 36, 0.2, { attack: 0.5, decay: 1.6 })] }),
  sightDeep: bossRecipe({ reverb: 0.7, tones: [depth(36.7, 34, 0.32, { attack: 0.9, decay: 1.5 }), depth(38.4, 36, 0.2, { attack: 1, decay: 1.4 })], noises: [water(150, 260, 0.24, { attack: 0.9, decay: 1.4 })], choirs: [{ notes: [73.4, 77.8], glide: 0.94, vowel: OOH, attack: 1, hold: 0.2, decay: 1.1, peak: 0.16 }] }),
  sightEyes: bossRecipe({ reverb: 0.9, tones: [{ from: 311, to: 293, attack: 0.09, decay: 0.8, peak: 0.07 }, depth(55, 49, 0.18, { attack: 0.1, decay: 0.7 })], bells: [{ from: 1244, to: 1174, ratio: 1.41, index: 0.5, attack: 0.06, decay: 0.8, peak: 0.025 }] }),
  sightReturn: bossRecipe({ gain: 0.8, reverb: 0.3, noises: [spray(300, 1500, 0.12, { q: 0.9, attack: 0.5, decay: 0.3 })] }),
};
