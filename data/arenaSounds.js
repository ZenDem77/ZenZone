import { bossRecipe, OOH } from './soundParts.js';

const deep = (from, to, peak, shape = {}) => ({ from, to, attack: 0.4, decay: 1.4, peak, ...shape });
const glass = (frequency, decay, peak, start = 0) => ({ from: frequency, start, attack: 0.004, decay, peak });
const air = (from, to, peak, shape = {}) => ({ filter: 'bandpass', from, to, q: 0.8, attack: 0.4, decay: 0.9, peak, ...shape });

export const ARENA_LOOPS = {
  arenaDeep: {
    bus: 'ambience', fadeIn: 1.5, fadeOut: 1,
    tones: [{ from: 55, level: 0.06, pulse: { rate: 0.07, depth: 0.7 } }, { from: 82.4, level: 0.03, pulse: { rate: 0.11, depth: 0.8 } }, { from: 329.63, level: 0.006, wobble: { rate: 0.09, depth: 2 }, pulse: { rate: 0.13, depth: 1 } }],
    noises: [{ filter: 'lowpass', from: 210, level: 0.09, sweep: { rate: 0.05, depth: 80 }, pulse: { rate: 0.08, depth: 0.6 } }],
  },
  moonglassHum: {
    bus: 'ambience', fadeIn: 1.6, fadeOut: 1.4,
    tones: [{ from: 73.42, level: 0.05, pulse: { rate: 0.08, depth: 0.7 } }, { from: 220, level: 0.012, wobble: { rate: 0.13, depth: 1.5 }, pulse: { rate: 0.11, depth: 0.9 } }, { from: 659.26, level: 0.004, pulse: { rate: 0.17, depth: 1 } }],
    noises: [{ filter: 'bandpass', from: 1400, q: 4, level: 0.012, sweep: { rate: 0.07, depth: 500 }, pulse: { rate: 0.13, depth: 0.9 } }],
  },
};

export const ARENA_SOUNDS = {
  starLit1: bossRecipe({ gain: 1, reverb: 0.9, tones: [glass(880, 1.3, 0.12), glass(1760, 0.8, 0.04, 0.01)] }),
  starLit2: bossRecipe({ gain: 1, reverb: 0.9, tones: [glass(1108.7, 1.3, 0.12), glass(2217.5, 0.8, 0.04, 0.01)] }),
  starLit3: bossRecipe({ gain: 1, reverb: 1, tones: [glass(1318.5, 1.8, 0.12), glass(2637, 1.1, 0.05, 0.01), glass(880, 1.8, 0.05, 0.04)] }),
  starMissed: bossRecipe({ gain: 0.6, reverb: 0.8, tones: [glass(587.3, 0.7, 0.05), glass(440, 1, 0.05, 0.12)] }),
  stunCrack: bossRecipe({ gain: 1.2, reverb: 0.9, tones: [glass(2349.3, 0.9, 0.1), glass(3136, 0.7, 0.07, 0.02), glass(1568, 1.3, 0.08, 0.03), deep(73.42, 61, 0.34, { attack: 0.06, decay: 1.2 })], noises: [air(5200, 1500, 0.34, { attack: 0.002, decay: 0.28, q: 1.4 }), air(3000, 700, 0.14, { start: 0.08, attack: 0.01, decay: 0.7 })] }),
  stunRise: bossRecipe({ gain: 0.9, reverb: 0.6, tones: [deep(196, 392, 0.1, { attack: 1.7, decay: 0.3 }), deep(293.66, 587.3, 0.06, { attack: 1.8, decay: 0.25 }), deep(49, 98, 0.16, { attack: 1.7, decay: 0.3 })], noises: [air(500, 2600, 0.08, { attack: 1.8, decay: 0.2 })] }),
  stunWave: bossRecipe({ gain: 1, reverb: 0.85, tones: [deep(98, 49, 0.28, { attack: 0.03, decay: 0.9 }), glass(587.3, 1.2, 0.05)], noises: [air(1600, 220, 0.24, { filter: 'lowpass', attack: 0.05, decay: 0.8 })] }),
  arenaChoose: bossRecipe({ gain: 1, reverb: 0.95, tones: [glass(440, 1.2, 0.1), glass(659.26, 1.1, 0.07, 0.08), deep(55, 73.42, 0.22, { attack: 0.5, decay: 0.8 })] }),
  arenaSink: bossRecipe({ gain: 1, reverb: 0.8, tones: [deep(110, 41, 0.3, { attack: 0.1, decay: 1.1 }), { from: 300, to: 620, start: 0.15, attack: 0.01, decay: 0.09, peak: 0.07 }, { from: 240, to: 520, start: 0.32, attack: 0.01, decay: 0.09, peak: 0.06 }], noises: [air(900, 140, 0.3, { filter: 'lowpass', attack: 0.15, decay: 1 })] }),
  arenaWake: bossRecipe({ gain: 0.95, reverb: 0.8, tones: [deep(41, 98, 0.24, { attack: 0.4, decay: 0.7 }), glass(880, 1.1, 0.05, 0.75), glass(1318.5, 0.9, 0.03, 0.85)], noises: [air(160, 1300, 0.26, { filter: 'lowpass', attack: 0.5, decay: 0.8 })] }),
  arenaWon: bossRecipe({ gain: 1, reverb: 1, tones: [glass(440, 1.6, 0.1), glass(587.3, 1.6, 0.1, 0.14), glass(880, 1.9, 0.09, 0.28), glass(1174.7, 1.8, 0.05, 0.42), deep(73.42, 73.42, 0.2, { attack: 0.2, decay: 1.8 })] }),
  arenaLost: bossRecipe({ gain: 0.9, reverb: 1, tones: [glass(587.3, 1.4, 0.08), glass(440, 1.7, 0.08, 0.25), deep(73.42, 55, 0.2, { attack: 0.3, decay: 1.6 })] }),
  moonRipple: bossRecipe({ gain: 0.85, reverb: 0.95, tones: [glass(587.3, 1.2, 0.07), glass(880, 0.9, 0.04, 0.09), { from: 380, to: 760, attack: 0.004, decay: 0.11, peak: 0.1 }] }),
  timeRise: bossRecipe({ gain: 0.7, reverb: 0.7, tones: [deep(293.66, 587.3, 0.07, { attack: 1, decay: 0.35 }), deep(440, 880, 0.04, { attack: 1.05, decay: 0.3 })], noises: [air(700, 2800, 0.05, { attack: 1, decay: 0.25 })] }),
  recordCrack: bossRecipe({ gain: 1, reverb: 0.8, tones: [glass(2349.3, 0.6, 0.08), glass(3136, 0.45, 0.06, 0.03), glass(1864.7, 0.8, 0.05, 0.06)], noises: [air(5200, 1700, 0.24, { attack: 0.002, decay: 0.24, q: 1.4 })] }),
  recordRise: bossRecipe({ gain: 1.1, reverb: 1, tones: [glass(587.3, 2, 0.1), glass(880, 2, 0.09, 0.07), glass(1174.7, 2.1, 0.08, 0.14), glass(1480, 1.9, 0.05, 0.21), deep(73.42, 146.83, 0.2, { attack: 0.3, decay: 1.7 })] }),
  moonGold: bossRecipe({ gain: 1, reverb: 1, tones: [glass(1760, 2.2, 0.06, 0.3), glass(2217.5, 2, 0.05, 0.42), glass(2637, 2.2, 0.05, 0.54), deep(220, 220, 0.07, { start: 0.25, attack: 0.5, decay: 1.9 })], choirs: [{ notes: [293.66, 440, 587.3], glide: 1, vowel: OOH, attack: 0.5, hold: 0.5, decay: 1.4, peak: 0.16 }] }),
  moonWane: bossRecipe({ gain: 1.3, reverb: 0.85, tones: [glass(880, 0.9, 0.06), glass(659.26, 1.2, 0.06, 0.14)] }),
  moonglassStep: { gain: 0.9, reverb: 0.8, vary: { pitch: 0.1, gain: 0.2 }, tones: [glass(1046.5, 0.45, 0.05), glass(1568, 0.3, 0.02, 0.01), { from: 420, to: 760, attack: 0.004, decay: 0.09, peak: 0.05 }] },
  glassHush: bossRecipe({ reverb: 0.8, noises: [air(2600, 300, 0.2, { attack: 0.08, decay: 1.5 })], tones: [deep(98, 55, 0.12)] }),
  glassStill: bossRecipe({ gain: 0.9, reverb: 0.95, tones: [deep(73.42, 73.42, 0.22, { attack: 0.8, decay: 1.8 }), deep(110, 110.4, 0.12, { attack: 0.9, decay: 1.7 }), deep(440, 440, 0.02, { attack: 1, decay: 1.4 })] }),
  glassDrop: bossRecipe({ gain: 1.1, reverb: 1, tones: [{ from: 520, to: 1240, attack: 0.003, decay: 0.12, peak: 0.24 }, glass(1174.7, 1.6, 0.06, 0.05), glass(587.3, 1.9, 0.05, 0.05)] }),
  glassShapes: bossRecipe({ gain: 1.1, reverb: 0.95, tones: [deep(36.71, 41, 0.34, { attack: 0.9, decay: 1.9 }), deep(55, 51.9, 0.22, { attack: 1, decay: 1.8 })], noises: [air(180, 420, 0.16, { filter: 'lowpass', attack: 1, decay: 1.6 })], choirs: [{ notes: [73.42, 110, 116.54], glide: 0.98, vowel: OOH, attack: 0.8, hold: 0.4, decay: 1.2, peak: 0.26 }] }),
  glassSelf: bossRecipe({ gain: 0.9, reverb: 0.9, tones: [deep(311.13, 293.66, 0.05, { attack: 0.6, decay: 0.9 }), glass(1864.7, 0.8, 0.03, 0.95), glass(1760, 0.8, 0.03, 0.97)], noises: [air(900, 500, 0.05, { attack: 0.5, decay: 0.7 })] }),
  glassName: bossRecipe({ gain: 1, reverb: 1, tones: [glass(587.3, 1.9, 0.12), glass(880, 1.7, 0.08, 0.06), glass(1174.7, 1.5, 0.06, 0.12), glass(1760, 1.2, 0.03, 0.18), deep(73.42, 73.42, 0.2, { attack: 0.1, decay: 1.8 })] }),
  glassReturn: bossRecipe({ gain: 0.8, reverb: 0.5, noises: [air(400, 2400, 0.1, { attack: 0.7, decay: 0.6 })] }),
};
