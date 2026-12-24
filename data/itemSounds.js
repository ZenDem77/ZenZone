const BELL = { kind: 'bell', ratio: 3.5, index: 1.4, attack: 0.002, decay: 0.7, peak: 0.12 };
const GLASS = { kind: 'bell', ratio: 2.76, index: 0.9, attack: 0.002, decay: 0.4, peak: 0.07 };
const KNOCK = { type: 'triangle', attack: 0.001, decay: 0.07, peak: 0.2 };

export const ITEM_SOUNDS = {
  waystoneSet: { priority: true, reverb: 0.5, noises: [{ filter: 'bandpass', from: 520, to: 260, q: 1.4, decay: 0.16, peak: 0.24 }, { filter: 'highpass', from: 2600, start: 0.02, decay: 0.09, peak: 0.05 }], tones: [{ from: 146.83, to: 293.66, start: 0.18, attack: 0.3, decay: 0.8, peak: 0.13, wobble: { rate: 5, depth: 3 } }], runs: [{ notes: [587.33, 880, 1174.66], gap: 0.11, start: 0.28, voice: { ...GLASS, decay: 0.8, peak: 0.08 }, lastDecay: 1.3 }] },
  waystoneCrumble: { priority: true, reverb: 0.4, noises: [{ filter: 'bandpass', from: 1500, to: 320, q: 0.8, attack: 0.02, decay: 0.7, peak: 0.17, flicker: { rate: 18, depth: 0.8 } }], crackles: [{ filter: 'bandpass', from: 2400, to: 700, speed: 0.9, attack: 0.02, decay: 0.9, peak: 0.24 }], runs: [{ notes: [1174.66, 880, 587.33], gap: 0.12, voice: { ...GLASS, peak: 0.055 } }] },
  campfireBuild: { priority: true, reverb: 0.2, tones: [{ ...KNOCK, from: 420, to: 260 }, { ...KNOCK, from: 360, to: 230, start: 0.14 }, { ...KNOCK, from: 470, to: 280, start: 0.27 }], noises: [{ filter: 'highpass', from: 3600, start: 0.45, attack: 0.004, decay: 0.05, peak: 0.12 }, { filter: 'bandpass', from: 380, to: 1300, q: 0.7, start: 0.52, attack: 0.16, decay: 0.7, peak: 0.24 }], crackles: [{ filter: 'highpass', from: 1800, start: 0.6, attack: 0.08, decay: 1, peak: 0.2 }] },
  campfireOut: { priority: true, reverb: 0.2, noises: [{ filter: 'highpass', from: 2400, to: 5200, attack: 0.03, decay: 1, peak: 0.1 }, { filter: 'bandpass', from: 900, to: 300, q: 0.7, attack: 0.02, decay: 0.5, peak: 0.12 }] },
  fateCoin: {
    priority: true, reverb: 0.35,
    bells: [{ from: 2489, ratio: 1.51, index: 1.2, decay: 0.5, peak: 0.13 }, { from: 1661, ratio: 1.51, index: 0.8, start: 0.76, decay: 0.12, peak: 0.12 }],
    runs: [{ notes: [2093, 2217, 2349, 2489, 2349, 2217, 2093], gap: 0.09, start: 0.08, voice: { ...GLASS, decay: 0.07, peak: 0.04 } }],
    tones: [{ ...KNOCK, from: 300, to: 190, start: 0.76, peak: 0.16 }],
    noises: [0.8, 0.87, 0.94].map((start) => ({ filter: 'bandpass', from: 1900, to: 3600, q: 0.9, start, attack: 0.02, decay: 0.07, peak: 0.14 })),
  },
  whistleCall: { priority: true, reverb: 0.7, tones: [{ from: 1174.66, to: 1196, attack: 0.05, decay: 0.5, peak: 0.12, wobble: { rate: 6, depth: 9 } }, { from: 1568, to: 1480, start: 0.42, attack: 0.05, decay: 1.1, peak: 0.13, wobble: { rate: 5.5, depth: 13 } }], noises: [{ filter: 'bandpass', from: 1300, to: 1700, q: 5, attack: 0.05, decay: 1.2, peak: 0.06 }] },
  whistleAnswer: { priority: true, reverb: 0.9, tones: [{ type: 'sawtooth', from: 92, to: 128, attack: 0.25, decay: 0.7, peak: 0.05 }, { type: 'triangle', from: 92, to: 130, attack: 0.2, decay: 0.8, peak: 0.14 }], noises: [{ filter: 'bandpass', from: 260, to: 520, q: 2, attack: 0.2, decay: 0.8, peak: 0.1, buzz: { rate: 26, depth: 0.6, shape: 'sine' } }] },
  whistleArrival: { priority: true, reverb: 0.6, tones: [{ from: 66, to: 38, attack: 0.03, decay: 0.9, peak: 0.34 }, { type: 'sawtooth', from: 110, to: 73, attack: 0.08, decay: 0.8, peak: 0.07, buzz: { rate: 23, depth: 0.6, shape: 'sine' } }], noises: [{ filter: 'lowpass', from: 420, to: 90, attack: 0.02, decay: 0.9, peak: 0.3 }, { filter: 'bandpass', from: 700, to: 240, q: 1.2, attack: 0.1, decay: 0.7, peak: 0.16 }] },
  keepsakeGain: { priority: true, reverb: 0.75, runs: [{ notes: [440, 587.33, 739.99, 880], gap: 0.16, start: 0.1, voice: { ...BELL, decay: 1, peak: 0.1 }, lastDecay: 1.6 }], tones: [{ type: 'triangle', from: 220, attack: 0.3, decay: 1.4, peak: 0.08 }] },
};
