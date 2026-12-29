import { AAH, bossRecipe } from '../soundParts.js';

const air = (from, to, peak, shape = {}) => ({ filter: 'bandpass', from, to, q: 0.8, attack: 0.03, decay: 0.35, peak, ...shape });
const low = (from, to, peak, shape = {}) => ({ filter: 'lowpass', from, to, attack: 0.04, decay: 0.5, peak, ...shape });
const stone = (from, peak, shape = {}) => ({ from, ratio: 1.41, index: 1.6, attack: 0.004, decay: 0.8, peak, ...shape });
const draw = (from, to, attack, peak) => air(from, to, peak, { attack, decay: 0.14 });

export const PASH_LOOPS = {
  pashPresence: { bus: 'ambience', fadeIn: 1, fadeOut: 0.8, reverb: 0.4, noises: [{ filter: 'bandpass', from: 520, q: 1.4, level: 0.07, sweep: { rate: 0.13, depth: 180 }, pulse: { rate: 0.19, depth: 0.7 } }], tones: [{ from: 146.83, level: 0.018, pulse: { rate: 0.11, depth: 0.8 } }] },
  pashStormLoop: { fadeIn: 0.1, fadeOut: 0.3, noises: [{ filter: 'bandpass', from: 760, q: 0.6, level: 0.3, sweep: { rate: 2.6, depth: 300 }, flicker: { rate: 13, depth: 0.85 } }, { filter: 'lowpass', from: 210, level: 0.34, flicker: { rate: 13, depth: 0.7 } }] },
};

export const PASH_VOICES = {
  presence: 'pashPresence',
  greet: 'pashBow',
  roar: 'pashShout',
  impact: 'pashImpact',
  chip: 'pashFade',
  moves: {
    surge: ['pashBreathe', 'pashDrag'],
    long: ['pashCoil', 'pashLong'],
    mountain: ['pashTurn', 'pashMountain'],
    twins: ['pashGather', 'pashTwins'],
    returning: ['pashWhistle', 'pashReturning'],
    door: ['pashCross', 'pashDoor'],
    palm: ['pashRaise', 'pashCall'],
    hands: ['pashSpread', 'pashHands'],
    step: ['pashLift', 'pashStep'],
    rising: ['pashRiseSign', 'pashRiseCall'],
    storm: ['pashStormCall', 'pashStormLet'],
  },
};

export const PASH_SOUNDS = {
  pashCoil: bossRecipe({ gain: 1.2, noises: [draw(500, 1700, 0.5, 0.5), { filter: 'highpass', from: 3600, attack: 0.004, decay: 0.08, peak: 0.14 }] }),
  pashLong: bossRecipe({ gain: 1.2, drive: 1.6, reverb: 0.25, noises: [air(2600, 420, 0.8, { attack: 0.006, decay: 0.32 }), low(260, 140, 0.7, { attack: 0.01, decay: 0.4 })] }),
  pashTurn: bossRecipe({ gain: 1.1, reverb: 0.4, noises: [draw(180, 620, 0.9, 0.7), low(120, 240, 0.6, { attack: 0.85, decay: 0.2 })], bells: [stone(220, 0.08, { start: 0.1, decay: 1 })] }),
  pashMountain: bossRecipe({ gain: 0.95, drive: 1.8, reverb: 0.5, noises: [air(700, 180, 0.9, { decay: 0.8 }), low(190, 110, 1, { decay: 1 })], bells: [stone(146.83, 0.18, { decay: 1.2 })] }),
  pashGather: bossRecipe({ gain: 1.1, reverb: 0.35, noises: [draw(240, 900, 0.7, 0.6)], bells: [stone(293.66, 0.07), stone(293.66, 0.07, { start: 0.3 })] }),
  pashTwins: bossRecipe({ gain: 0.95, drive: 1.7, reverb: 0.45, voices: 3, noises: [air(900, 240, 0.85, { decay: 0.55 }), low(210, 130, 0.9, { decay: 0.7 })], bells: [stone(196, 0.16, { decay: 0.9 })] }),
  pashWhistle: bossRecipe({ gain: 0.9, reverb: 0.4, tones: [{ from: 880, to: 1480, attack: 0.55, decay: 0.2, peak: 0.07, wobble: { rate: 7, depth: 24 } }], noises: [draw(1200, 3600, 0.55, 0.25)] }),
  pashReturning: bossRecipe({ gain: 1, reverb: 0.4, tones: [{ from: 1760, to: 1100, attack: 0.02, decay: 0.7, peak: 0.08, wobble: { rate: 9, depth: 40 } }], noises: [air(3000, 900, 0.6, { decay: 0.55 })] }),
  pashTurnBack: bossRecipe({ gain: 1.1, reverb: 0.4, tones: [{ from: 1100, to: 1960, attack: 0.18, decay: 0.45, peak: 0.1, wobble: { rate: 9, depth: 30 } }], noises: [air(800, 2800, 0.6, { attack: 0.2, decay: 0.4 })] }),
  pashCross: bossRecipe({ gain: 1.2, noises: [draw(900, 380, 0.4, 0.6), { filter: 'highpass', from: 3000, attack: 0.003, decay: 0.1, peak: 0.2 }] }),
  pashDoor: bossRecipe({ gain: 0.9, drive: 2, reverb: 0.35, noises: [air(1800, 260, 1, { attack: 0.004, decay: 0.4 }), low(240, 130, 0.9, { attack: 0.01, decay: 0.55 })] }),
  pashRaise: bossRecipe({ gain: 1.1, noises: [draw(420, 1500, 0.36, 0.55)] }),
  pashCall: bossRecipe({ gain: 1, reverb: 0.4, noises: [air(2400, 700, 0.45, { attack: 0.3, decay: 0.45 }), low(120, 260, 0.6, { attack: 0.55, decay: 0.2 })] }),
  pashPalm: bossRecipe({ gain: 0.8, drive: 2, reverb: 0.45, noises: [air(1500, 220, 1, { attack: 0.002, decay: 0.35 }), low(200, 120, 1, { attack: 0.006, decay: 0.7 })], crackles: [{ filter: 'bandpass', from: 2600, to: 1200, speed: 0.8, decay: 0.5, peak: 0.7 }] }),
  pashSpread: bossRecipe({ gain: 1.1, noises: [draw(600, 2000, 0.45, 0.5), low(150, 220, 0.4, { attack: 0.4, decay: 0.15 })] }),
  pashHands: bossRecipe({ gain: 1.05, drive: 1.6, reverb: 0.3, noises: [air(500, 2200, 0.8, { attack: 0.55, decay: 0.28 }), low(150, 280, 0.7, { attack: 0.55, decay: 0.3 })] }),
  pashLift: bossRecipe({ gain: 1.1, reverb: 0.3, noises: [draw(200, 760, 0.7, 0.6)], bells: [stone(246.94, 0.08, { start: 0.2 })] }),
  pashStep: bossRecipe({ gain: 0.95, drive: 1.8, reverb: 0.4, noises: [air(1300, 260, 0.9, { attack: 0.1, decay: 0.3 }), low(230, 120, 0.9, { attack: 0.12, decay: 0.5 })], bells: [stone(174.61, 0.18, { start: 0.16 })] }),
  pashBurst: bossRecipe({ gain: 0.8, drive: 1.5, reverb: 0.4, voices: 3, noises: [air(1500, 360, 0.8, { attack: 0.003, decay: 0.4 }), low(220, 130, 0.6)], bells: [stone(880, 0.05, { decay: 0.6 })] }),
  pashSentBack: bossRecipe({ gain: 1.1, reverb: 0.4, noises: [air(500, 3000, 0.7, { attack: 0.02, decay: 0.4 })], bells: [stone(440, 0.16, { decay: 0.9 }), stone(659.26, 0.1, { start: 0.03 })] }),
  pashCaught: bossRecipe({ gain: 0.9, drive: 1.8, reverb: 0.4, noises: [air(1400, 260, 1, { attack: 0.002, decay: 0.35 }), low(220, 120, 0.9, { attack: 0.006 })], bells: [stone(220, 0.2, { decay: 0.9 })] }),
  pashStormCall: bossRecipe({ gain: 1.1, reverb: 0.4, noises: [draw(300, 2200, 0.85, 0.7), low(120, 260, 0.7, { attack: 0.85, decay: 0.2 })] }),
  pashStormLet: bossRecipe({ gain: 1, drive: 1.8, reverb: 0.4, noises: [air(2400, 500, 0.9, { attack: 0.01, decay: 0.6 }), low(240, 130, 0.9, { attack: 0.02, decay: 0.8 })] }),
  pashRiseSign: bossRecipe({ gain: 1, reverb: 0.4, noises: [draw(700, 220, 0.5, 0.5), low(110, 200, 0.5, { attack: 0.45, decay: 0.2 })], bells: [stone(233.08, 0.06, { start: 0.1 })] }),
  pashRiseCall: bossRecipe({ gain: 1, reverb: 0.5, noises: [low(100, 300, 0.7, { attack: 0.9, decay: 0.12 }), air(300, 1300, 0.4, { attack: 0.9, decay: 0.1 })], tones: [{ from: 98, to: 233, attack: 0.9, decay: 0.12, peak: 0.07 }] }),
  pashRise: bossRecipe({ gain: 0.85, drive: 2, reverb: 0.45, noises: [air(700, 3200, 1, { attack: 0.004, decay: 0.4 }), low(240, 130, 0.9, { attack: 0.006, decay: 0.7 })], crackles: [{ filter: 'highpass', from: 2600, to: 1800, speed: 1, decay: 0.5, peak: 0.6 }], bells: [stone(1174.66, 0.05, { decay: 0.7 })] }),
  pashLaugh: bossRecipe({ gain: 0.9, vary: {}, reverb: 0.25, choirs: [0, 0.22, 0.44, 0.66, 0.9].map((start, index) => ({ notes: [130.81 - index * 6], glide: 0.86, vowel: AAH, start, attack: 0.02, hold: 0.05, decay: 0.12, peak: 0.6 })) }),
  pashChuckle: bossRecipe({ gain: 0.8, vary: {}, reverb: 0.25, choirs: [0, 0.24, 0.48].map((start, index) => ({ notes: [110 - index * 5], glide: 0.86, vowel: AAH, start, attack: 0.02, hold: 0.05, decay: 0.12, peak: 0.5 })) }),
  pashCough: bossRecipe({ gain: 1, vary: {}, reverb: 0.2, noises: [0, 0.31].map((start) => air(1100, 420, 0.8, { start, q: 1.4, attack: 0.008, decay: 0.16 })) }),
  pashBow: bossRecipe({ gain: 0.9, reverb: 0.5, noises: [air(900, 340, 0.4, { attack: 0.25, decay: 0.6 })], bells: [stone(293.66, 0.1, { start: 0.25, decay: 1.5 })] }),
  pashSink: bossRecipe({ gain: 0.95, reverb: 0.7, noises: [low(420, 120, 0.8, { attack: 0.35, decay: 0.8 }), air(500, 200, 0.4, { attack: 0.3, decay: 0.8 })], bells: [stone(587.33, 0.05, { start: 0.2, decay: 1.4 }), stone(440, 0.05, { start: 0.6, decay: 1.4 })] }),
  pashBreathe: bossRecipe({ gain: 1.1, vary: {}, reverb: 0.4, noises: [draw(260, 3400, 2.7, 0.55), low(110, 300, 0.7, { attack: 2.8, decay: 0.15 })], tones: [{ from: 196, to: 392, attack: 2.7, decay: 0.2, peak: 0.05 }] }),
  pashDrag: bossRecipe({ gain: 1, vary: {}, reverb: 0.4, noises: [draw(300, 2600, 0.95, 0.7), low(130, 420, 0.8, { attack: 0.9, decay: 0.14 })] }),
  pashTap: bossRecipe({ gain: 0.7, vary: {}, reverb: 0.9, bells: [stone(1318.51, 0.16, { decay: 0.5 })], noises: [{ filter: 'highpass', from: 4200, attack: 0.002, decay: 0.03, peak: 0.16 }] }),
  pashWorldFist: bossRecipe({ gain: 1.25, drive: 2.4, vary: {}, reverb: 0.7, noises: [air(3200, 180, 1.2, { attack: 0.003, decay: 1.2 }), low(320, 100, 1.3, { attack: 0.008, decay: 1.9 })], crackles: [{ filter: 'bandpass', from: 2400, to: 900, speed: 0.8, decay: 1, peak: 0.7 }], bells: [stone(110, 0.2, { decay: 1.8 })] }),
  pashSkip: bossRecipe({ gain: 1, vary: {}, reverb: 0.5, gap: 0.05, noises: [air(1500, 480, 0.7, { attack: 0.004, decay: 0.2 })], bells: [stone(659.26, 0.12, { decay: 0.7 })] }),
  pashLiftUp: bossRecipe({ gain: 1, vary: {}, reverb: 0.6, noises: [draw(240, 1500, 0.75, 0.55)], bells: [stone(440, 0.07, { decay: 1.1 }), stone(554.37, 0.06, { start: 0.22, decay: 1 }), stone(659.26, 0.05, { start: 0.44, decay: 0.9 })] }),
  pashFallingFist: bossRecipe({ gain: 1.1, vary: {}, noises: [draw(3000, 500, 0.19, 0.8), low(160, 380, 0.8, { attack: 0.18, decay: 0.08 })] }),
  pashThrough: bossRecipe({ gain: 1.1, drive: 2, vary: {}, reverb: 0.6, noises: [air(2600, 300, 1.1, { attack: 0.003, decay: 0.6 }), low(280, 110, 1.1, { attack: 0.008, decay: 1.1 })], crackles: [{ filter: 'highpass', from: 3400, to: 2000, speed: 1, decay: 0.7, peak: 0.7 }] }),
  pashUnder: bossRecipe({ gain: 0.7, vary: {}, reverb: 0.9, noises: [low(240, 170, 0.4, { attack: 0.12, decay: 0.8 })], tones: [{ from: 146.83, to: 138.59, attack: 0.15, decay: 0.8, peak: 0.06 }] }),
  pashMirrorHit: bossRecipe({ gain: 1.2, drive: 2.2, vary: {}, reverb: 0.7, noises: [air(700, 2900, 1.1, { attack: 0.003, decay: 0.8 }), low(300, 110, 1.2, { attack: 0.008, decay: 1.5 })], bells: [stone(130.81, 0.2, { decay: 1.5 })] }),
  pashBurstOut: bossRecipe({ gain: 1.05, drive: 1.7, vary: {}, reverb: 0.7, noises: [air(900, 3600, 0.9, { attack: 0.004, decay: 0.8 }), low(260, 130, 0.8, { decay: 0.9 })], crackles: [{ filter: 'highpass', from: 3000, to: 2400, speed: 1, decay: 1.1, peak: 0.7 }], bells: [stone(880, 0.07, { decay: 1.4 }), stone(1174.66, 0.05, { start: 0.1, decay: 1.4 })] }),
  pashMirrorLand: bossRecipe({ gain: 1, vary: {}, reverb: 0.5, noises: [air(1000, 320, 0.7, { attack: 0.005, decay: 0.3 }), low(240, 150, 0.5, { attack: 0.01, decay: 0.4 })], bells: [stone(440, 0.09, { start: 0.12, decay: 1 }), stone(349.23, 0.07, { start: 0.3, decay: 1 })] }),
  pashShout: bossRecipe({ gain: 0.8, drive: 1.6, reverb: 0.7, choirs: [{ notes: [146.83, 220], glide: 0.84, vowel: AAH, attack: 0.05, hold: 0.25, decay: 0.7, peak: 0.6 }], noises: [air(700, 240, 0.7, { decay: 1.1 }), low(200, 120, 0.8, { decay: 1.1 })] }),
  pashImpact: bossRecipe({ gain: 1.1, drive: 1.7, noises: [air(1200, 300, 0.8, { attack: 0.001, decay: 0.2 }), low(240, 150, 0.6, { attack: 0.004, decay: 0.3 })] }),
  pashFade: bossRecipe({ gain: 0.9, priority: false, voices: 3, noises: [air(1600, 500, 0.4, { decay: 0.3 })] }),
  pashDeath: bossRecipe({ gain: 0.9, reverb: 0.9, noises: [air(900, 200, 0.7, { attack: 0.3, decay: 1.4 }), low(200, 110, 0.7, { attack: 0.3, decay: 1.4 })], bells: [stone(293.66, 0.14, { decay: 1.8 }), stone(220, 0.12, { start: 0.3, decay: 1.8 })] }),
};
