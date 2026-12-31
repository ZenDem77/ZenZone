const NOTE = { E2: 82.41, B2: 123.47, E3: 164.81, B3: 246.94, E4: 329.63, G4: 392, B4: 493.88, E5: 659.26, B5: 987.77, E6: 1318.51 };
const SOFT = { pitch: 0.05, gain: 0.12 };
const LIVELY = { pitch: 0.09, gain: 0.2 };
const STEEL = { ratio: 1.414, index: 0.6, attack: 0.001 };
const IRON = { ratio: 1.73, index: 1.3, attack: 0.002 };

const air = (from, to, peak, shape = {}) => ({ filter: 'bandpass', from, to, q: 1.1, attack: 0.02, decay: 0.07, peak, ...shape });
const edge = (peak, start = 0, decay = 0.03) => ({ filter: 'highpass', from: 6800, start, attack: 0.001, decay, peak });
const smoke = (from, to, peak, shape = {}) => ({ filter: 'lowpass', from, to, q: 0.8, attack: 0.03, decay: 0.16, peak, ...shape });
const snap = (peak, start = 0, shape = {}) => ({ from: 3000, speed: 1.5, start, attack: 0.001, decay: 0.08, peak, ...shape });
const tear = (from, to, peak, start = 0, decay = 0.14) => ({ type: 'sawtooth', from, to, start, attack: 0.001, decay, peak, buzz: { rate: 57, depth: 0.9 } });
const tail = (peak, start = 0, decay = 0.7) => ({ filter: 'lowpass', from: 520, to: 130, q: 0.5, start, attack: 0.08, decay, peak });
const under = (from, to, peak, decay = 0.3, start = 0) => ({ from, to, start, attack: 0.035, decay, peak });
const ring = (from, peak, start = 0, decay = 0.2) => ({ from, ...STEEL, start, decay, peak });
const clank = (from, peak, start = 0, decay = 0.14) => ({ from, ...IRON, start, decay, peak });
const links = (count, start, gap, peak) => ({ notes: [1480, 1760, 2090, 2480], pick: [count, count + 1], start, gap, jitter: 0.5, voice: { kind: 'bell', ...IRON, decay: 0.05, peak } });
const struck = (noise, more = {}) => ({ vary: LIVELY, voices: 4, gap: 0.012, noises: [noise, edge(0.08)], tones: [{ type: 'triangle', from: 210, to: 168, attack: 0.002, decay: 0.05, peak: 0.08 }], ...more });

const close = (sounds) => Object.fromEntries(Object.entries(sounds).map(([name, recipe]) => [name, { near: true, ...recipe }]));

export const DAGGER_LOOPS = close({
  shackleWire: {
    fadeIn: 0.12,
    fadeOut: 0.04,
    tones: [
      { from: NOTE.E5, level: 0.03, wobble: { rate: 7.3, depth: 5 } },
      { from: NOTE.E5 * 2.76, level: 0.014, wobble: { rate: 9.1, depth: 11 } },
      { type: 'triangle', from: NOTE.E4 * 1.005, level: 0.03, pulse: { rate: 11, depth: 0.35 } },
    ],
    noises: [{ filter: 'bandpass', from: 3300, q: 14, level: 0.05, sweep: { rate: 0.9, depth: 520 } }],
  },
  wireGather: {
    fadeIn: 0.08,
    fadeOut: 0.06,
    tones: [
      { type: 'sawtooth', from: NOTE.B2, level: 0.045, pulse: { rate: 47, depth: 0.9 } },
      { type: 'triangle', from: NOTE.B3 * 1.01, level: 0.045, wobble: { rate: 9, depth: 9 } },
    ],
    noises: [{ filter: 'bandpass', from: 4600, q: 3.5, level: 0.18, pulse: { rate: 29, depth: 0.95 } }],
  },
  wireAura: {
    fadeIn: 0.05,
    fadeOut: 0.14,
    tones: [
      { from: NOTE.E2, level: 0.09, wobble: { rate: 5.3, depth: 2 } },
      { type: 'sawtooth', from: NOTE.B2 * 1.006, level: 0.02, pulse: { rate: 53, depth: 0.85 } },
      { type: 'triangle', from: NOTE.E4, level: 0.014, wobble: { rate: 7.7, depth: 12 } },
    ],
    noises: [
      { filter: 'bandpass', from: 1300, q: 0.9, level: 0.06, sweep: { rate: 1.1, depth: 420 } },
      { filter: 'highpass', from: 5600, q: 0.8, level: 0.05, pulse: { rate: 19, depth: 0.95 } },
    ],
  },
  daggerCharge: {
    fadeIn: 0.08,
    fadeOut: 0.05,
    tones: [
      { from: NOTE.E2, level: 0.1, pulse: { rate: 1.1, depth: 0.4 } },
      { from: NOTE.E2 * 1.013, level: 0.06 },
      { type: 'triangle', from: NOTE.B3, level: 0.01, wobble: { rate: 5.2, depth: 7 } },
    ],
    noises: [{ filter: 'bandpass', from: 2100, q: 9, level: 0.05, sweep: { rate: 1.7, depth: 640 }, pulse: { rate: 3.1, depth: 0.9 } }],
  },
});

const falls = (count, gap, peak) => Array.from({ length: count }, (_, index) => clank([196, 233, 175, 220][index % 4], peak * (0.7 + 0.3 * ((index * 7) % 5) / 4), index * gap, 0.34));
const rises = (count, gap, peak) => Array.from({ length: count }, (_, index) => smoke(420 + index * 60, 1500 + index * 120, peak, { start: index * gap, attack: 0.07, decay: 0.12 }));

export const DAGGER_SOUNDS = close({
  nowhereClap: { priority: true, reverb: 0.5, noises: [edge(0.24, 0, 0.05), { filter: 'bandpass', from: 4200, to: 1300, q: 0.8, attack: 0.001, decay: 0.09, peak: 0.26 }], bells: [clank(NOTE.E4, 0.13, 0, 0.8), ring(NOTE.E6, 0.05, 0.002, 1), clank(NOTE.B4, 0.06, 0.012, 0.6)] },
  nowhereDrain: { priority: true, reverb: 0.4, noises: [{ filter: 'bandpass', from: 4200, to: 240, q: 1.2, attack: 0.3, decay: 0.06, peak: 0.26 }, { filter: 'lowpass', from: 900, to: 90, q: 0.8, attack: 0.28, decay: 0.08, peak: 0.24 }], tones: [{ from: 180, to: 41, attack: 0.26, decay: 0.12, peak: 0.2 }] },
  nowhereChains: { priority: true, reverb: 0.5, noises: [air(420, 5600, 0.22, { attack: 0.34, decay: 0.08 })], runs: [links(14, 0, 0.026, 0.026)], bells: [clank(196, 0.06, 0.02, 0.4), clank(247, 0.06, 0.12, 0.4), clank(294, 0.06, 0.22, 0.4), clank(NOTE.B3, 0.12, 0.4, 0.8)], tones: [under(49, 98, 0.24, 0.16, 0.05)] },
  nowhereBolt: { priority: true, reverb: 0.6, noises: [edge(0.5, 0, 0.07), { filter: 'bandpass', from: 2600, to: 320, q: 0.6, attack: 0.001, decay: 0.16, peak: 0.5 }, tail(0.4, 0.03, 1.2)], tones: [tear(1500, 220, 0.1), under(82, 41, 0.42, 0.7)], crackles: [snap(1.1, 0, { decay: 0.14 }), snap(0.5, 0.07)], bells: [clank(NOTE.E3, 0.1, 0.004, 1)] },
  lastLinkLoose: { priority: true, reverb: 0.7, bells: falls(12, 0.05, 0.075), runs: [links(12, 0, 0.05, 0.014)] },
  lastLinkStand: { priority: true, reverb: 0.7, noises: rises(12, 0.05, 0.075), tones: [{ from: NOTE.E2, to: NOTE.E2 * 1.02, attack: 0.5, decay: 0.34, peak: 0.16 }] },
  lastLinkTight: { priority: true, reverb: 0.25, noises: [edge(0.16, 0, 0.04), { filter: 'bandpass', from: 900, to: 5200, q: 6, start: 0.1, attack: 0.9, decay: 0.03, peak: 0.16 }], bells: [clank(NOTE.B2, 0.14, 0, 0.5), clank(NOTE.B3, 0.08, 0.02, 0.4)], tones: [{ type: 'sawtooth', from: 110, to: 330, start: 0.1, attack: 0.9, decay: 0.03, peak: 0.05, buzz: { rate: 43, depth: 0.8 } }, { from: NOTE.E4, to: NOTE.E6, start: 0.2, attack: 0.82, decay: 0.02, peak: 0.026 }], crackles: [0.3, 0.5, 0.66, 0.8, 0.9, 0.98].map((at, index) => snap(0.16 + index * 0.06, at, { decay: 0.04 })) },
  lastLinkShade: { vary: SOFT, voices: 8, gap: 0.03, reverb: 0.3, noises: [air(3200, 900, 0.12, { attack: 0.004, decay: 0.06 }), edge(0.12)], bells: [clank(NOTE.B3, 0.05, 0.004, 0.16)], tones: [tear(1500, 260, 0.05, 0, 0.06)] },
  lastLinkPull: { priority: true, reverb: 0.3, noises: [edge(0.18, 0.08, 0.03)], bells: [clank(NOTE.B2, 0.12, 0.08, 0.3)], runs: [links(5, 0, 0.018, 0.03)] },
  lastLinkAgain: { priority: true, reverb: 0.6, noises: [edge(0.7, 0, 0.08), { filter: 'bandpass', from: 2600, to: 180, q: 0.5, attack: 0.001, decay: 0.3, peak: 0.7 }, tail(0.7, 0.05, 1.8)], tones: [tear(1700, 120, 0.14), under(62, 29, 0.6, 1.3)], crackles: [snap(1.5, 0, { decay: 0.2 }), snap(0.7, 0.1)] },
  lastLinkHit: { priority: true, reverb: 0.6, noises: [edge(0.8, 0, 0.09), { filter: 'bandpass', from: 3400, to: 240, q: 0.5, attack: 0.001, decay: 0.24, peak: 0.8 }, tail(0.7, 0.04, 1.7)], tones: [tear(2100, 160, 0.16), tear(1200, 130, 0.1, 0.05, 0.2), under(74, 33, 0.66, 1.1)], crackles: [snap(1.7, 0, { decay: 0.2 }), snap(0.9, 0.08), snap(0.6, 0.17)], bells: [clank(NOTE.E3, 0.16, 0.003, 1.4), clank(NOTE.B2, 0.12, 0.006, 1.2)] },
  lastLinkBreak: { priority: true, reverb: 0.5, noises: [edge(0.4, 0, 0.07), air(6800, 1800, 0.2, { attack: 0.002, decay: 0.2 }), air(300, 2600, 0.12, { start: 0.1, attack: 0.34, decay: 0.3 })], crackles: [{ filter: 'bandpass', from: 5200, speed: 1.4, start: 0, decay: 0.3, peak: 0.9 }, { filter: 'highpass', from: 4200, speed: 1.1, start: 0.12, decay: 0.45, peak: 0.5 }], bells: [2637, 3136, 3951, 3322, 2960, 4186, 3520].map((from, index) => ({ from, ratio: 2.76, index: 0.5, start: 0.02 + index * 0.055, attack: 0.001, decay: 0.3, peak: 0.03 - index * 0.002 })) },
  domainCut: { vary: LIVELY, voices: 4, gap: 0.03, reverb: 0.3, noises: [air(1500, 8800, 0.13, { attack: 0.03, decay: 0.03 }), edge(0.12, 0.03, 0.035), air(7200, 1700, 0.11, { start: 0.034, attack: 0.002, decay: 0.12 })], crackles: [snap(0.8, 0.02, { decay: 0.1 }), snap(0.35, 0.09)], tones: [tear(1500, 130, 0.07, 0.02, 0.13), under(88, 42, 0.3, 0.32, 0.01)] },
  domainLash: { vary: LIVELY, voices: 3, gap: 0.03, reverb: 0.3, noises: [air(1100, 5200, 0.1, { attack: 0.03, decay: 0.05 }), edge(0.09, 0.034)], runs: [links(6, 0.02, 0.014, 0.028)], bells: [clank(311, 0.09, 0.1, 0.36), clank(466, 0.05, 0.108, 0.24)], tones: [under(150, 104, 0.09, 0.12, 0.1)] },
  domainAnswer: { vary: SOFT, voices: 4, gap: 0.05, reverb: 0.7, bells: [clank(NOTE.B3, 0.05, 0.05, 0.5), clank(NOTE.B3 * 1.5, 0.022, 0.062, 0.4)], runs: [links(2, 0.06, 0.05, 0.012)] },
  domainWarn: { priority: true, reverb: 0.5, noises: [{ filter: 'bandpass', from: 1900, to: 3400, q: 3, attack: 0.7, decay: 0.3, peak: 0.07 }, edge(0.08, 0.02, 0.05), edge(0.06, 0.34, 0.04), edge(0.07, 0.82, 0.05)], crackles: [{ filter: 'bandpass', from: 2600, speed: 1, start: 0, decay: 0.12, peak: 0.4 }, { filter: 'bandpass', from: 3000, speed: 1, start: 0.8, decay: 0.12, peak: 0.44 }], tones: [{ type: 'sawtooth', from: 164, to: 246, attack: 0.8, decay: 0.4, peak: 0.02, buzz: { rate: 23, depth: 0.8 } }], bells: [clank(NOTE.E3, 0.06, 0, 0.6)] },
  domainClose: { priority: true, reverb: 0.6, noises: [smoke(900, 160, 0.14, { attack: 0.05, decay: 0.34 })], runs: [links(6, 0.02, 0.06, 0.016)], bells: [clank(NOTE.E3, 0.05, 0.02, 0.6)], tones: [under(98, 65, 0.1, 0.4)] },
  finishThousand: { priority: true, reverb: 0.4, noises: [0, 0.025, 0.05, 0.075, 0.1, 0.125, 0.15, 0.175].map((at, index) => air(7600 - index * 380, 2600, 0.06 + index * 0.008, { start: at, attack: 0.002, decay: 0.045 })), bells: [ring(NOTE.E6, 0.03, 0.17, 0.6), clank(NOTE.E5, 0.05, 0.176, 0.4)], crackles: [snap(0.7, 0), snap(1.1, 0.17, { decay: 0.16 })], tones: [tear(1900, 130, 0.12, 0.17, 0.18), under(80, 36, 0.42, 0.7, 0.14)] },
  finishGallows: { priority: true, reverb: 0.45, noises: [air(500, 5200, 0.16, { attack: 0.11, decay: 0.05 }), edge(0.18, 0.12, 0.05)], runs: [links(12, 0, 0.011, 0.034)], bells: [clank(NOTE.B2, 0.13, 0.12, 0.7), clank(NOTE.E4, 0.07, 0.13, 0.5)], crackles: [snap(0.5, 0)], tones: [under(70, 128, 0.18, 0.16)] },
  finishExecution: { priority: true, reverb: 0.5, noises: [air(7800, 1200, 0.2, { attack: 0.004, decay: 0.14 }), edge(0.36, 0, 0.06), { filter: 'bandpass', from: 900, to: 220, q: 0.7, attack: 0.002, decay: 0.16, peak: 0.26 }, tail(0.18, 0.04, 0.8)], crackles: [snap(0.9, 0, { decay: 0.12 })], bells: [clank(NOTE.E3, 0.13, 0.004, 0.9), ring(NOTE.B5, 0.03, 0, 0.6)], tones: [tear(1800, 120, 0.14, 0, 0.2), under(84, 34, 0.5, 0.9)] },
  rowSwell: { priority: true, reverb: 0.7, noises: [{ filter: 'lowpass', from: 170, to: 620, q: 0.7, attack: 0.22, decay: 0.5, peak: 0.16 }], tones: [{ type: 'sawtooth', from: 73, to: 82, attack: 0.2, decay: 0.7, peak: 0.05, buzz: { rate: 19, depth: 0.6 } }, under(82, 82, 0.12, 0.8, 0.06)], bells: [clank(NOTE.E2, 0.07, 0.1, 1.1)] },
  rowDone: { priority: true, reverb: 0.5, bells: [ring(NOTE.E5, 0.05, 0.03, 0.7), clank(NOTE.B4, 0.06, 0.03, 0.5), ring(NOTE.B5, 0.024, 0.08, 0.6)], noises: [edge(0.06, 0.03)] },
  shackleThrow: { priority: true, reverb: 0.2, noises: [air(700, 4600, 0.14, { attack: 0.3, decay: 0.08 }), edge(0.07, 0.38)], runs: [links(9, 0.06, 0.036, 0.024)], bells: [clank(392, 0.04, 0.34, 0.2)] },
  shackleLock: { priority: true, reverb: 0.3, noises: [edge(0.18, 0, 0.04), { filter: 'bandpass', from: 1500, to: 380, q: 0.8, attack: 0.001, decay: 0.09, peak: 0.24 }], bells: [clank(NOTE.B2 * 2, 0.12, 0, 0.42), clank(523, 0.06, 0.012, 0.3)], runs: [links(4, 0.05, 0.034, 0.018)], crackles: [snap(0.4, 0.004, { decay: 0.06 })], tones: [under(118, 74, 0.2, 0.18)] },
  shackleSlip: { priority: true, reverb: 0.25, noises: [smoke(1700, 280, 0.2, { attack: 0.006, decay: 0.1 }), air(6800, 1500, 0.16, { attack: 0.002, decay: 0.1 })], runs: [links(6, 0, 0.016, 0.026)] },
  shackleSnap: { priority: true, reverb: 0.3, noises: [air(1300, 6800, 0.14, { attack: 0.085, decay: 0.02 }), edge(0.2, 0.1, 0.05), air(5200, 1100, 0.18, { start: 0.098, attack: 0.002, decay: 0.1 }), tail(0.09, 0.12, 0.4)], crackles: [snap(0.6, 0.1)], bells: [clank(587, 0.1, 0.1, 0.34), clank(880, 0.05, 0.108, 0.24)], runs: [links(5, 0.12, 0.034, 0.03)] },
  shackleSnapLate: { priority: true, reverb: 0.45, noises: [air(900, 7600, 0.18, { attack: 0.088, decay: 0.02 }), edge(0.34, 0.1, 0.06), air(6400, 800, 0.28, { start: 0.099, attack: 0.002, decay: 0.18 }), tail(0.2, 0.12, 0.9)], crackles: [snap(1, 0.1, { decay: 0.12 })], bells: [clank(NOTE.E4, 0.15, 0.1, 0.8), clank(NOTE.E5, 0.08, 0.108, 0.6), ring(NOTE.E6, 0.045, 0.104, 0.8)], runs: [links(9, 0.13, 0.036, 0.036)], tones: [under(92, 48, 0.3, 0.4, 0.1)] },
  shackleGone: { reverb: 0.25, noises: [smoke(620, 200, 0.1, { attack: 0.02, decay: 0.2 })], runs: [links(7, 0, 0.05, 0.024)], bells: [clank(196, 0.05, 0.04, 0.3)] },
  shackleStep: { vary: { pitch: 0.08, gain: 0.3 }, voices: 2, gap: 0.1, yields: true, tones: [{ type: 'sawtooth', from: 232, to: 287, attack: 0.03, decay: 0.08, peak: 0.012, buzz: { rate: 31, depth: 0.9 } }], bells: [{ from: 1240, ...IRON, start: 0.05, decay: 0.04, peak: 0.016 }] },
  daggerRush: { vary: SOFT, voices: 3, gap: 0.03, noises: [air(2600, 7600, 0.09, { attack: 0.07, decay: 0.05 }), edge(0.09, 0.08)], bells: [ring(4180, 0.014, 0.085)] },
  daggerCross: { vary: SOFT, voices: 3, gap: 0.03, noises: [air(3400, 8200, 0.07, { start: 0.05, attack: 0.025, decay: 0.03 }), edge(0.08, 0.075), air(8000, 3600, 0.07, { start: 0.12, attack: 0.02, decay: 0.05 }), edge(0.08, 0.145)], bells: [ring(4430, 0.012, 0.078, 0.12), ring(3950, 0.013, 0.148, 0.18)] },
  daggerGone: { vary: SOFT, voices: 2, gap: 0.03, noises: [smoke(1900, 260, 0.16, { attack: 0.006, decay: 0.08 }), air(5200, 1500, 0.05, { attack: 0.004, decay: 0.05 })] },
  daggerBehind: { vary: SOFT, voices: 2, reverb: 0.18, noises: [edge(0.2, 0, 0.04), air(6400, 1700, 0.14, { attack: 0.002, decay: 0.07 }), tail(0.07, 0.03, 0.34)], crackles: [snap(0.5)], bells: [ring(3520, 0.022, 0.004, 0.24)] },
  daggerThrow: { priority: true, vary: SOFT, noises: [air(1800, 5200, 0.12, { attack: 0.05, decay: 0.05 }), edge(0.1, 0.1)], runs: [links(5, 0.01, 0.018, 0.02)], bells: [clank(880, 0.05, 0.1)] },
  daggerBackstab: { priority: true, reverb: 0.2, noises: [smoke(1500, 320, 0.18, { attack: 0.01, decay: 0.08 }), edge(0.17, 0.098, 0.04), air(5200, 1300, 0.18, { start: 0.096, attack: 0.002, decay: 0.09 })], bells: [ring(2790, 0.03, 0.1, 0.34), clank(620, 0.05, 0.1, 0.2)], tones: [under(88, 60, 0.2, 0.22, 0.09)] },
  daggerReel: { priority: true, reverb: 0.2, noises: [air(900, 5600, 0.16, { attack: 0.13, decay: 0.05 }), edge(0.17, 0.158, 0.04), air(5600, 1500, 0.16, { start: 0.156, attack: 0.002, decay: 0.09 })], runs: [links(8, 0, 0.018, 0.024)], bells: [ring(3140, 0.03, 0.16, 0.34)], tones: [under(82, 58, 0.18, 0.22, 0.15)] },
  daggerParry: { priority: true, reverb: 0.2, noises: [edge(0.14, 0, 0.04), air(3400, 1200, 0.14, { attack: 0.002, decay: 0.08 })], bells: [clank(740, 0.1, 0, 0.26), clank(1110, 0.05, 0.03, 0.18)], runs: [links(4, 0.04, 0.03, 0.02)], tones: [under(110, 78, 0.16, 0.16)] },
  daggerParryPerfect: { priority: true, reverb: 0.35, noises: [edge(0.2, 0, 0.05), air(4200, 1100, 0.18, { attack: 0.002, decay: 0.12 }), tail(0.12, 0.05, 0.6)], crackles: [snap(0.7, 0.01)], bells: [clank(659, 0.13, 0, 0.6), ring(NOTE.E6, 0.05, 0.01, 0.8), clank(988, 0.05, 0.03, 0.4)], runs: [links(6, 0.05, 0.026, 0.024)], tones: [under(82, 55, 0.24, 0.34)] },
  daggerHit: struck({ filter: 'bandpass', from: 4600, to: 1500, q: 0.9, attack: 0.001, decay: 0.04, peak: 0.2 }),
  daggerHitArmor: struck({ filter: 'bandpass', from: 5600, to: 2600, q: 1, attack: 0.001, decay: 0.04, peak: 0.16 }, { bells: [clank(1560, 0.05, 0, 0.14)] }),
  daggerHitStone: struck({ filter: 'bandpass', from: 2800, to: 900, q: 0.8, attack: 0.001, decay: 0.05, peak: 0.24 }, { crackles: [{ filter: 'bandpass', from: 2200, speed: 1, start: 0.008, decay: 0.09, peak: 0.5 }] }),
  daggerHitIce: struck({ filter: 'bandpass', from: 7000, to: 3400, q: 1, attack: 0.001, decay: 0.04, peak: 0.16 }, { bells: [{ from: 2489, ratio: 2.76, index: 0.6, attack: 0.002, decay: 0.14, peak: 0.04 }] }),
  daggerHitWood: struck({ filter: 'bandpass', from: 2100, to: 760, q: 0.9, attack: 0.001, decay: 0.05, peak: 0.24 }),
  boltHit: { vary: SOFT, voices: 4, gap: 0.02, noises: [edge(0.16, 0, 0.05), { filter: 'bandpass', from: 3600, to: 800, q: 0.8, attack: 0.001, decay: 0.08, peak: 0.26 }], bells: [clank(980, 0.04, 0, 0.16)], tones: [under(104, 76, 0.16, 0.12)] },
  shadowCut: { vary: SOFT, voices: 3, gap: 0.03, noises: [{ filter: 'bandpass', from: 2400, to: 760, q: 1.4, attack: 0.012, decay: 0.07, peak: 0.09 }, smoke(700, 200, 0.08, { attack: 0.02, decay: 0.1 })] },
  wireCall: { priority: true, reverb: 0.55, noises: [edge(0.6, 0, 0.06), { filter: 'bandpass', from: 3200, to: 260, q: 0.6, attack: 0.001, decay: 0.17, peak: 0.55 }, edge(0.3, 0.085, 0.04), air(5200, 900, 0.2, { start: 0.09, attack: 0.004, decay: 0.26 }), tail(0.4, 0.05, 1.1)], tones: [tear(1700, 190, 0.12), tear(1300, 240, 0.07, 0.086, 0.18), under(88, 41, 0.42, 0.6)], crackles: [snap(1.2, 0, { decay: 0.16 }), snap(0.8, 0.088, { decay: 0.2 }), snap(0.35, 0.3, { decay: 0.24 })] },
  wireCrackle: { vary: LIVELY, voices: 5, gap: 0.05, reverb: 0.2, noises: [edge(0.08, 0, 0.02)], crackles: [snap(0.4, 0, { decay: 0.1 })], tones: [tear(1250, 460, 0.025, 0, 0.05)] },
  wireLaunch: { priority: true, gap: 0.12, reverb: 0.4, noises: [edge(0.3, 0, 0.05), air(900, 6800, 0.3, { attack: 0.004, decay: 0.1 }), air(5600, 420, 0.3, { start: 0.05, attack: 0.02, decay: 0.42 }), tail(0.26, 0.03, 0.6)], crackles: [snap(0.7, 0, { decay: 0.1 })], tones: [under(104, 44, 0.26, 0.4)] },
  wireStop: { gap: 0.12, reverb: 0.35, noises: [air(700, 3400, 0.22, { attack: 0.07, decay: 0.12 }), smoke(1300, 240, 0.26, { start: 0.08, attack: 0.06, decay: 0.42 })] },
  wireEnd: { reverb: 0.35, noises: [air(4200, 420, 0.2, { attack: 0.006, decay: 0.26 }), edge(0.1, 0, 0.03)], crackles: [snap(0.5, 0, { decay: 0.12 }), snap(0.22, 0.16, { decay: 0.12 })], tones: [tear(620, 90, 0.05, 0, 0.24)] },
  neverThere: { vary: LIVELY, voices: 4, gap: 0.05, reverb: 0.2, noises: [air(2400, 700, 0.18, { attack: 0.015, decay: 0.12 }), smoke(500, 1300, 0.1, { decay: 0.14 })] },
  cloneRise: { priority: true, reverb: 0.25, noises: [smoke(260, 1100, 0.2, { attack: 0.12, decay: 0.16 }), smoke(700, 180, 0.12, { start: 0.1, attack: 0.03, decay: 0.24 })], tones: [under(82, 123, 0.12, 0.2, 0.02)] },
  cloneCut: { vary: LIVELY, voices: 2, gap: 0.04, noises: [smoke(1050, 340, 0.17, { attack: 0.014, decay: 0.07 }), smoke(420, 160, 0.1, { start: 0.02, attack: 0.02, decay: 0.09 })], tones: [{ type: 'triangle', from: 176, to: 138, attack: 0.004, decay: 0.05, peak: 0.05 }] },
  cloneGone: { priority: true, reverb: 0.3, noises: [smoke(1300, 190, 0.3, { attack: 0.008, decay: 0.24 }), air(1500, 420, 0.1, { attack: 0.01, decay: 0.2 })], bells: [clank(247, 0.05, 0.02, 0.4)], tones: [under(110, 62, 0.2, 0.3)] },
  linkOne: { priority: true, reverb: 0.25, bells: [clank(NOTE.E4, 0.07, 0, 0.3), ring(NOTE.E5, 0.02, 0.004, 0.24)], noises: [edge(0.04)] },
  linkTwo: { priority: true, reverb: 0.3, bells: [clank(NOTE.B4, 0.075, 0, 0.36), ring(NOTE.B5, 0.024, 0.004, 0.3)], noises: [edge(0.05)] },
  linkFull: { priority: true, reverb: 0.5, bells: [clank(NOTE.E5, 0.09, 0, 0.7), ring(NOTE.E6, 0.034, 0.004, 0.8), clank(NOTE.B4, 0.04, 0.01, 0.5)], noises: [edge(0.24, 0, 0.05), air(5200, 900, 0.16, { attack: 0.002, decay: 0.16 }), tail(0.24, 0.06, 1.3)], crackles: [snap(0.8, 0, { decay: 0.12 })], tones: [under(62, 44, 0.2, 0.8, 0.02)] },
  boltPush1: { priority: true, reverb: 0.15, noises: [edge(0.2, 0, 0.04), air(1200, 4200, 0.2, { attack: 0.05, decay: 0.05 })], runs: [links(3, 0, 0.022, 0.05)], bells: [clank(NOTE.E3, 0.13, 0, 0.3)], crackles: [snap(0.7, 0.06, { decay: 0.07 })], tones: [tear(420, 1300, 0.05, 0.02, 0.09), under(82, 66, 0.2, 0.18)] },
  boltPush2: { priority: true, reverb: 0.2, noises: [edge(0.26, 0, 0.045), air(1100, 5200, 0.26, { attack: 0.06, decay: 0.07 })], runs: [links(4, 0, 0.02, 0.06)], bells: [clank(NOTE.B3, 0.17, 0, 0.4), clank(NOTE.E3, 0.07, 0, 0.36)], crackles: [snap(1, 0.05, { decay: 0.06 }), snap(1.1, 0.1, { decay: 0.08 })], tones: [tear(560, 1900, 0.06, 0.02, 0.1), tear(640, 2100, 0.05, 0.09, 0.08), under(74, 56, 0.28, 0.26)] },
  boltPush3: { priority: true, reverb: 0.45, noises: [edge(0.4, 0, 0.07), air(7400, 700, 0.36, { attack: 0.002, decay: 0.24 }), air(900, 300, 0.2, { start: 0.04, attack: 0.05, decay: 0.42 }), tail(0.34, 0.04, 1.1)], runs: [links(6, 0, 0.018, 0.05)], bells: [clank(NOTE.E4, 0.2, 0, 0.8), clank(NOTE.E3, 0.1, 0, 0.7), ring(NOTE.E6, 0.05, 0.01, 0.6)], crackles: [snap(1.6, 0, { decay: 0.2 })], tones: [tear(2400, 260, 0.09, 0, 0.18), under(58, 38, 0.4, 0.7)] },
  boltEye: { priority: true, reverb: 0.2, noises: [air(700, 6200, 0.14, { attack: 0.18, decay: 0.02 })], tones: [{ from: 41, to: 98, attack: 0.18, decay: 0.03, peak: 0.3 }], bells: [ring(NOTE.E6, 0.03, 0.02, 0.18)] },
  boltSpark: { priority: true, reverb: 0.25, noises: [air(1200, 7000, 0.12, { attack: 0.095, decay: 0.02 }), edge(0.26, 0.115, 0.05), air(6800, 1100, 0.2, { start: 0.114, attack: 0.002, decay: 0.12 }), tail(0.12, 0.15, 0.5)], crackles: [snap(0.8, 0.114, { decay: 0.12 })], tones: [tear(1900, 300, 0.05, 0.114, 0.1), under(92, 60, 0.16, 0.2, 0.1)] },
  boltSurge: { priority: true, reverb: 0.3, noises: [air(1000, 6400, 0.12, { attack: 0.08, decay: 0.02 }), ...[0.095, 0.195, 0.295].flatMap((at, index) => [edge(0.2 + index * 0.05, at, 0.045), air(6400, 1300 - index * 150, 0.14 + index * 0.04, { start: at, attack: 0.002, decay: 0.07 + index * 0.05 })]), tail(0.18, 0.34, 0.7)], crackles: [0.095, 0.195, 0.295].map((at, index) => snap(0.5 + index * 0.25, at, { decay: 0.07 + index * 0.05 })), tones: [tear(1700, 420, 0.035, 0.095, 0.06), tear(1900, 460, 0.04, 0.195, 0.06), tear(2200, 260, 0.055, 0.295, 0.14), under(84, 54, 0.2, 0.3, 0.27)] },
  boltBlack: { priority: true, reverb: 0.5, noises: [air(500, 7600, 0.2, { attack: 0.1, decay: 0.02 }), edge(0.42, 0.115, 0.07), air(7400, 600, 0.34, { start: 0.114, attack: 0.002, decay: 0.26 }), { filter: 'bandpass', from: 420, to: 160, q: 0.5, start: 0.13, attack: 0.05, decay: 0.8, peak: 0.44 }, tail(0.4, 0.3, 1.5)], crackles: [snap(1.3, 0.114, { decay: 0.26 }), { filter: 'bandpass', from: 1500, q: 0.6, speed: 0.8, start: 0.18, decay: 0.6, peak: 0.7 }], tones: [tear(2600, 160, 0.1, 0.114, 0.24), under(54, 33, 0.5, 0.9, 0.1)], bells: [clank(NOTE.E3, 0.07, 0.12, 0.9)] },
  echoEye: { priority: true, reverb: 0.4, noises: [air(520, 5200, 0.16, { attack: 0.18, decay: 0.02 })], tones: [{ from: 36, to: 82, attack: 0.18, decay: 0.03, peak: 0.34 }], bells: [ring(NOTE.B5, 0.035, 0.02, 0.2), ring(NOTE.E6, 0.03, 0.09, 0.14)] },
  boltEcho: { priority: true, reverb: 0.5, noises: [edge(0.38, 0, 0.07), air(6800, 560, 0.32, { attack: 0.002, decay: 0.24 }), tail(0.36, 0.05, 1.3)], crackles: [snap(1.2, 0, { decay: 0.24 }), snap(0.7, 0.05, { decay: 0.2 })], tones: [tear(2100, 150, 0.09, 0, 0.22), under(60, 34, 0.44, 0.8)], bells: [clank(NOTE.B3, 0.06, 0.01, 0.8)] },
  slipStill: { priority: true, reverb: 0.5, noises: [air(5200, 380, 0.24, { attack: 0.004, decay: 0.2 }), tail(0.18, 0.02, 0.5)], tones: [under(150, 46, 0.34, 0.3)], bells: [ring(NOTE.E6, 0.05, 0, 0.5)] },
  slipSmoke: { priority: true, reverb: 0.3, noises: [air(900, 4200, 0.3, { attack: 0.06, decay: 0.09 }), smoke(1500, 220, 0.34, { attack: 0.02, decay: 0.24 })], tones: [under(96, 60, 0.18, 0.2)] },
  slipChain: { priority: true, reverb: 0.35, noises: [air(700, 3600, 0.22, { attack: 0.2, decay: 0.08 })], runs: [links(12, 0.02, 0.022, 0.05)], bells: [clank(NOTE.E3, 0.14, 0.28, 0.4), clank(NOTE.B3, 0.1, 0.31, 0.3)] },
  slipCrawl: { priority: true, reverb: 0.2, noises: [air(900, 7600, 0.16, { attack: 0.23, decay: 0.02 })], crackles: [0, 0.05, 0.1, 0.15, 0.2].map((at, index) => snap(0.5 + index * 0.16, at, { decay: 0.04 })), tones: [{ type: 'sawtooth', from: 180, to: 1500, attack: 0.23, decay: 0.02, peak: 0.05, buzz: { rate: 61, depth: 0.8 } }] },
  slipBreak: { priority: true, reverb: 0.6, noises: [edge(0.44, 0, 0.07), air(7200, 560, 0.36, { attack: 0.002, decay: 0.26 }), tail(0.4, 0.05, 1.3)], crackles: [snap(1.4, 0, { decay: 0.24 })], bells: [clank(NOTE.E3, 0.2, 0, 0.9), clank(NOTE.E4, 0.14, 0, 0.7), ring(NOTE.E6, 0.05, 0.01, 0.7)], tones: [tear(2300, 180, 0.08, 0, 0.2), under(60, 34, 0.48, 0.8)] },
  chainStep: { vary: { pitch: 0.14, gain: 0.4 }, voices: 2, gap: 0.08, yields: true, bells: [{ from: 2350, ...IRON, decay: 0.03, peak: 0.018 }, { from: 3080, ...IRON, start: 0.03, decay: 0.025, peak: 0.01 }] },
});
