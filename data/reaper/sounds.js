const SOFT = { pitch: 0.06, gain: 0.12 };
const LIVELY = { pitch: 0.1, gain: 0.2 };
const RUST = { ratio: 1.73, index: 1.6, attack: 0.002 };

const wind = (from, to, peak, shape = {}) => ({ filter: 'bandpass', from, to, q: 0.9, attack: 0.03, decay: 0.12, peak, ...shape });
const scrape = (from, to, peak, shape = {}) => ({ filter: 'bandpass', from, to, q: 3.2, attack: 0.01, decay: 0.09, peak, ...shape });
const wet = (peak, start = 0) => ({ filter: 'lowpass', from: 1500, to: 240, q: 2, start, attack: 0.003, decay: 0.08, peak });
const deep = (from, to, peak, decay = 0.2, start = 0) => ({ from, to, start, attack: 0.03, decay, peak });
const drop = (from, peak, start = 0) => ({ from, to: from * 2.1, start, attack: 0.004, decay: 0.07, peak });
const beats = (from, peak, count) => Array.from({ length: count }, (_, index) => [[1, 0], [0.62, 0.13]].map(([share, late]) => ({ from, to: from * 0.68, start: index * 0.24 + late, attack: 0.014, decay: 0.13, peak: peak * share }))).flat();
const heavy = (from, peak, decay) => ({ from, to: from * 0.72, attack: 0.03, decay, peak });

const swing = (low, high, peak) => ({ vary: SOFT, voices: 3, gap: 0.03, noises: [wind(low, high, peak), scrape(high, low * 1.4, peak * 0.5, { start: 0.02 })], bells: [{ from: 820, ...RUST, start: 0.02, decay: 0.16, peak: 0.02 }], tones: [deep(92, 66, 0.12, 0.14)] });
const struck = (noise, more = {}) => ({ vary: LIVELY, voices: 4, gap: 0.012, noises: [noise, wet(0.16)], tones: [{ from: 150, to: 84, attack: 0.002, decay: 0.07, peak: 0.14 }], ...more });

export const REAPER_LOOPS = {
  drinkCharge: {
    fadeIn: 0.1,
    fadeOut: 0.05,
    tones: [
      { from: 55, level: 0.16, pulse: { rate: 2.1, depth: 0.55 } },
      { from: 58.3, level: 0.09, pulse: { rate: 2.1, depth: 0.4 } },
      { type: 'triangle', from: 233, level: 0.014, wobble: { rate: 6.4, depth: 14 } },
    ],
    noises: [{ filter: 'bandpass', from: 1300, q: 7, level: 0.06, sweep: { rate: 2.1, depth: 520 }, pulse: { rate: 4.2, depth: 0.8 } }],
  },
};

export const REAPER_SOUNDS = {
  scytheSwing: swing(420, 2300, 0.2),
  scytheBack: swing(520, 2700, 0.2),
  scytheTurn: { ...swing(280, 1900, 0.28), voices: 2, tones: [deep(76, 50, 0.26, 0.26)] },
  scythePounce: { ...swing(300, 3000, 0.22), voices: 2, tones: [deep(88, 54, 0.22, 0.18, 0.08)] },
  scytheCarve: { ...swing(820, 3700, 0.18), noises: [wind(820, 3700, 0.15), scrape(4200, 1300, 0.18, { start: 0.02, decay: 0.07 }), wet(0.08, 0.05)] },
  scytheRip: { ...swing(640, 3300, 0.2), noises: [wind(640, 3300, 0.18), scrape(3300, 900, 0.16, { start: 0.03 }), wet(0.1, 0.07)] },
  scytheRipBack: { ...swing(560, 2900, 0.22), noises: [wind(560, 2900, 0.2), scrape(2600, 700, 0.18, { start: 0.03 }), wet(0.14, 0.08)] },
  scytheChop: { ...swing(220, 1700, 0.3), voices: 2, reverb: 0.15, tones: [deep(70, 41, 0.36, 0.3, 0.08)] },
  scytheWild: { vary: SOFT, voices: 2, gap: 0.05, reverb: 0.2, noises: [wind(160, 900, 0.24, { attack: 0.05, decay: 0.2 }), wet(0.2, 0.08)], tones: [deep(58, 38, 0.3, 0.3)] },
  scytheHit: struck({ filter: 'bandpass', from: 2600, to: 700, q: 0.8, attack: 0.001, decay: 0.06, peak: 0.28 }),
  scytheHitArmor: struck({ filter: 'bandpass', from: 4200, to: 1800, q: 1, attack: 0.001, decay: 0.05, peak: 0.2 }, { bells: [{ from: 1180, ...RUST, decay: 0.2, peak: 0.06 }] }),
  scytheHitStone: struck({ filter: 'bandpass', from: 1900, to: 600, q: 0.8, attack: 0.001, decay: 0.07, peak: 0.3 }, { crackles: [{ filter: 'bandpass', from: 1800, speed: 0.8, start: 0.01, decay: 0.14, peak: 0.6 }] }),
  scytheHitIce: struck({ filter: 'bandpass', from: 6200, to: 2800, q: 1, attack: 0.001, decay: 0.05, peak: 0.2 }, { bells: [{ from: 2093, ratio: 2.76, index: 0.6, attack: 0.002, decay: 0.16, peak: 0.05 }] }),
  scytheHitWood: struck({ filter: 'bandpass', from: 1500, to: 520, q: 0.9, attack: 0.001, decay: 0.06, peak: 0.3 }),
  drinkHit: { ...struck({ filter: 'bandpass', from: 3600, to: 1100, q: 0.9, attack: 0.001, decay: 0.04, peak: 0.22 }), voices: 5 },
  drinkPullEmpty: { vary: SOFT, noises: [scrape(700, 1400, 0.1, { attack: 0.08 })] },
  drinkPullSip: { priority: true, reverb: 0.25, noises: [scrape(700, 1400, 0.08, { attack: 0.08 })], tones: beats(74, 0.42, 1) },
  drinkPullHalf: { priority: true, reverb: 0.3, noises: [scrape(500, 1100, 0.12, { attack: 0.08 })], tones: [drop(230, 0.14, 0.02), ...beats(62, 0.56, 2)] },
  drinkPullFull: { priority: true, reverb: 0.4, noises: [scrape(380, 900, 0.16, { attack: 0.08, decay: 0.2 })], tones: [drop(150, 0.16, 0.02), ...beats(50, 0.72, 3)], bells: [{ from: 311, ...RUST, start: 0.03, decay: 1.4, peak: 0.13 }, { from: 622, ...RUST, start: 0.05, decay: 0.9, peak: 0.06 }] },
  drinkEye: { priority: true, reverb: 0.2, noises: [scrape(900, 5200, 0.12, { attack: 0.17, decay: 0.03 })], tones: [{ from: 38, to: 96, attack: 0.18, decay: 0.03, peak: 0.34 }] },
  drinkVanishSip: { priority: true, noises: [wind(500, 3600, 0.16, { attack: 0.06, decay: 0.04 })] },
  drinkVanish: { priority: true, noises: [wind(300, 4200, 0.24, { attack: 0.1, decay: 0.05 }), scrape(3800, 900, 0.1, { start: 0.1 })] },
  drinkVanishFull: { priority: true, reverb: 0.25, noises: [wind(200, 4800, 0.3, { attack: 0.12, decay: 0.05 }), scrape(4200, 700, 0.14, { start: 0.12, decay: 0.14 })], tones: [{ from: 60, to: 130, attack: 0.1, decay: 0.06, peak: 0.2 }] },
  drinkCut: { vary: { pitch: 0.02, gain: 0.1 }, voices: 5, gap: 0.015, noises: [scrape(5200, 1700, 0.26, { attack: 0.002, decay: 0.05 })], bells: [{ from: 1480, ...RUST, decay: 0.09, peak: 0.03 }] },
  drinkEndSip: { priority: true, reverb: 0.15, noises: [wet(0.24), scrape(2400, 900, 0.08, { decay: 0.1 })], tones: [deep(96, 64, 0.2, 0.16)] },
  drinkEnd: { priority: true, reverb: 0.3, noises: [wet(0.34), scrape(1800, 500, 0.12, { decay: 0.2 })], tones: [deep(68, 42, 0.4, 0.34)] },
  drinkGround: { priority: true, reverb: 0.4, vary: SOFT, noises: [{ filter: 'bandpass', from: 1700, to: 260, q: 0.7, attack: 0.004, decay: 0.34, peak: 0.24 }, { filter: 'lowpass', from: 420, to: 110, start: 0.05, attack: 0.03, decay: 0.7, peak: 0.26 }], tones: [deep(48, 30, 0.34, 0.7)] },
  drinkEndFull: { priority: true, reverb: 0.4, noises: [wet(0.44), wet(0.2, 0.09), scrape(1500, 360, 0.16, { decay: 0.3 })], tones: [deep(56, 34, 0.55, 0.55)], bells: [{ from: 185, ...RUST, decay: 0.9, peak: 0.08 }] },
  drinkBurst: { priority: true, reverb: 0.4, noises: [wet(0.4), { filter: 'lowpass', from: 2600, to: 200, attack: 0.004, decay: 0.32, peak: 0.36 }], tones: [deep(48, 31, 0.5, 0.5)] },
  woundOpen: { vary: SOFT, voices: 2, noises: [scrape(2400, 600, 0.2, { decay: 0.14 }), wet(0.26, 0.05)], tones: [deep(98, 58, 0.18, 0.16)] },
  bloodSpill: { vary: LIVELY, voices: 2, tones: [drop(420, 0.1)] },
  bloodLow: { reverb: 0.35, tones: [drop(340, 0.18), heavy(147, 0.07, 0.2)] },
  bloodHalf: { reverb: 0.45, tones: [drop(260, 0.22), heavy(110, 0.12, 0.3)] },
  bloodFull: { priority: true, reverb: 0.55, tones: [drop(170, 0.24), ...beats(48, 0.85, 1), heavy(82.4, 0.12, 0.6)] },
  bloodLost: { vary: SOFT, tones: [{ from: 340, to: 130, attack: 0.004, decay: 0.14, peak: 0.14 }], noises: [wet(0.14)] },
  comboStep: { voices: 2, gap: 0.03, reverb: 0.2, bells: [{ from: 392, ...RUST, decay: 0.16, peak: 0.045 }], tones: [{ type: 'triangle', from: 196, attack: 0.004, decay: 0.1, peak: 0.07 }] },
  comboDone: { priority: true, reverb: 0.35, noises: [scrape(1600, 5200, 0.16, { decay: 0.12 })], bells: [{ from: 392, ...RUST, start: 0.02, decay: 0.5, peak: 0.1 }], tones: [deep(98, 65, 0.24, 0.24)] },
  comboDoneTwo: { priority: true, reverb: 0.42, noises: [scrape(1400, 5400, 0.2, { decay: 0.15 }), wet(0.16, 0.04)], bells: [{ from: 392, ...RUST, start: 0.02, decay: 0.7, peak: 0.12 }, { from: 587, ...RUST, start: 0.05, decay: 0.5, peak: 0.06 }], tones: [deep(82, 49, 0.36, 0.36)] },
  comboDoneThree: { priority: true, reverb: 0.5, noises: [scrape(1100, 5800, 0.24, { decay: 0.2 }), wet(0.26, 0.04)], bells: [{ from: 392, ...RUST, start: 0.02, decay: 0.95, peak: 0.13 }, { from: 587, ...RUST, start: 0.05, decay: 0.7, peak: 0.08 }, { from: 784, ...RUST, start: 0.08, decay: 0.6, peak: 0.05 }], tones: [deep(65, 38, 0.52, 0.5)] },
  streakUp: { priority: true, reverb: 0.4, noises: [scrape(900, 2600, 0.1, { decay: 0.16 })], tones: [heavy(131, 0.2, 0.34), deep(66, 48, 0.22, 0.3)], bells: [{ from: 262, ...RUST, start: 0.03, decay: 0.5, peak: 0.06 }] },
  streakFull: { priority: true, reverb: 0.6, noises: [scrape(500, 4200, 0.24, { attack: 0.12, decay: 0.3 }), wet(0.3, 0.1)], tones: [deep(55, 34, 0.5, 0.8), { type: 'sawtooth', from: 73.4, to: 55, start: 0.08, attack: 0.05, decay: 0.6, peak: 0.07 }], bells: [{ from: 196, ...RUST, start: 0.1, decay: 1.2, peak: 0.12 }, { from: 294, ...RUST, start: 0.14, decay: 0.9, peak: 0.07 }] },
  streakLost: { priority: true, reverb: 0.2, noises: [scrape(3200, 420, 0.28, { attack: 0.002, decay: 0.14 }), wet(0.2, 0.06)], bells: [{ from: 415, ratio: 1.41, index: 2.4, attack: 0.002, decay: 0.12, peak: 0.12 }, { from: 156, ratio: 1.41, index: 2.2, start: 0.07, attack: 0.002, decay: 0.3, peak: 0.14 }] },
  comboCounter: { priority: true, reverb: 0.3, bells: [{ from: 587, ...RUST, decay: 0.3, peak: 0.08 }, { from: 784, ...RUST, start: 0.05, decay: 0.34, peak: 0.06 }], tones: [{ type: 'triangle', from: 294, attack: 0.004, decay: 0.14, peak: 0.08 }] },
  comboSlip: { priority: true, reverb: 0.12, noises: [scrape(1100, 520, 0.18, { attack: 0.002, decay: 0.07 })], bells: [{ from: 208, ratio: 1.41, index: 2.2, attack: 0.002, decay: 0.12, peak: 0.13 }] },
  comboDrop: { priority: true, reverb: 0.12, noises: [scrape(1300, 420, 0.3, { attack: 0.002, decay: 0.09 })], bells: [{ from: 208, ratio: 1.41, index: 2.4, attack: 0.002, decay: 0.14, peak: 0.2 }, { from: 147, ratio: 1.41, index: 2.2, start: 0.09, attack: 0.002, decay: 0.12, peak: 0.12 }] },
  reaperGrowl: { vary: { pitch: 0.1, gain: 0.15 }, voices: 1, gap: 0.12, tones: [{ type: 'sawtooth', from: 86, to: 70, attack: 0.02, decay: 0.12, peak: 0.05 }], noises: [{ filter: 'bandpass', from: 520, q: 2.4, attack: 0.02, decay: 0.12, peak: 0.08 }] },
  scytheHook: { priority: true, reverb: 0.2, noises: [scrape(1800, 4200, 0.24, { decay: 0.12 }), wind(300, 1800, 0.18, { start: 0.05, decay: 0.2 })], bells: [{ from: 620, ...RUST, decay: 0.34, peak: 0.12 }], tones: [deep(80, 52, 0.26, 0.24, 0.04)] },
  scytheHookPerfect: { priority: true, reverb: 0.4, noises: [scrape(1500, 4800, 0.28, { decay: 0.16 }), wind(220, 1700, 0.22, { start: 0.08, decay: 0.32 })], bells: [{ from: 466, ...RUST, decay: 0.8, peak: 0.16 }, { from: 932, ...RUST, start: 0.01, decay: 0.4, peak: 0.06 }], tones: [deep(62, 40, 0.38, 0.45, 0.04)] },
  dreadShiver: { vary: LIVELY, voices: 2, gap: 0.5, tones: [{ type: 'triangle', from: 420, to: 330, attack: 0.05, decay: 0.3, peak: 0.05, wobble: { rate: 17, depth: 34 } }] },
  grinBlood: { priority: true, reverb: 0.45, noises: [wind(180, 1500, 0.3, { attack: 0.42, decay: 0.1 }), { filter: 'lowpass', from: 300, to: 1700, q: 2, attack: 0.44, decay: 0.08, peak: 0.24 }, ...[0.12, 0.22, 0.3, 0.37, 0.43].map((start) => wet(0.16, start))], tones: [{ from: 38, to: 74, attack: 0.44, decay: 0.16, peak: 0.26 }] },
  grinOpen: { priority: true, reverb: 0.5, noises: [scrape(700, 2600, 0.16, { start: 0.14, attack: 0.18, decay: 0.12 })], tones: [{ type: 'sawtooth', from: 73.4, to: 110, attack: 0.3, decay: 0.24, peak: 0.07, wobble: { rate: 13, depth: 7 } }], bells: [{ from: 311, ...RUST, decay: 0.6, peak: 0.08 }, { from: 440, ...RUST, start: 0.03, decay: 0.5, peak: 0.06 }] },
  grinCut: { priority: true, floor: 0.3, reverb: 0.7, noises: [{ filter: 'highpass', from: 2600, attack: 0.001, decay: 0.09, peak: 0.36 }, scrape(4200, 500, 0.34, { attack: 0.003, decay: 0.34 }), wet(0.34, 0.03)], tones: [deep(62, 34, 0.5, 0.9)], bells: [{ from: 155, ...RUST, decay: 1.4, peak: 0.13 }] },
  agonyOpen: { priority: true, reverb: 0.4, noises: [wet(0.3), scrape(900, 3400, 0.12, { decay: 0.3 })], tones: [heavy(65, 0.4, 0.5)] },
  agonyRed: { priority: true, reverb: 0.35, noises: [wet(0.4), scrape(3600, 500, 0.24, { decay: 0.3 })], tones: [deep(55, 34, 0.55, 0.8), { type: 'sawtooth', from: 110, to: 70, attack: 0.05, decay: 0.6, peak: 0.08 }] },
  agonyRush: { priority: true, reverb: 0.5, noises: [wind(240, 3600, 0.4, { attack: 0.5, decay: 0.7 })], tones: [{ from: 40, to: 90, attack: 0.5, decay: 0.6, peak: 0.24 }] },
  agonyDivine: { priority: true, reverb: 0.5, noises: [wet(0.4)], tones: [deep(46, 30, 0.6, 1)] },
};
