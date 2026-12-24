import { LAUGH } from './companionSounds.js';

const BELL = { kind: 'bell', ratio: 3.5, index: 1.2, attack: 0.004, decay: 1.2, peak: 0.1 };

export const ENDING_SOUNDS = {
  zenWord: { priority: true, reverb: 0.5, gap: 0.05, tones: [{ from: 146.83, to: 138.59, attack: 0.03, decay: 0.24, peak: 0.15 }, { type: 'triangle', from: 293.66, to: 277.18, attack: 0.04, decay: 0.18, peak: 0.035 }] },
  endingKneel: { priority: true, reverb: 0.8, tones: [{ from: 73.42, to: 48.99, attack: 0.05, decay: 1.6, peak: 0.3 }], noises: [{ filter: 'lowpass', from: 520, to: 140, attack: 0.03, decay: 0.7, peak: 0.16 }, { filter: 'highpass', from: 3000, to: 1800, start: 0.1, attack: 0.1, decay: 0.7, peak: 0.03 }] },
  endingFloat: { priority: true, reverb: 0.9, tones: [{ from: 87.31, attack: 1, decay: 1.9, peak: 0.16 }, { type: 'triangle', from: 349.23, to: 440, attack: 1, decay: 1.7, peak: 0.04 }], runs: [{ notes: [698.46, 880, 1046.5], gap: 0.6, start: 0.4, voice: { ...BELL, peak: 0.045 }, lastDecay: 1.6 }] },
  zenLaugh: { priority: true, reverb: 0.7, runs: [{ notes: LAUGH.notes.map((note) => note / 4), gap: LAUGH.gap * 2.1, voice: { ...BELL, ratio: 2, index: 0.6, attack: 0.02, decay: 0.7, peak: 0.17 }, lastDecay: 1.6 }], tones: [{ from: 87.31, attack: 0.4, decay: 1.8, peak: 0.13 }] },
  endingStep: { reverb: 0.35, vary: { pitch: 0.06, gain: 0.15 }, noises: [{ filter: 'bandpass', from: 1500, to: 700, q: 0.8, attack: 0.02, decay: 0.12, peak: 0.07 }] },
  endingGate: { priority: true, reverb: 0.9, tones: [{ from: 65.41, attack: 0.8, decay: 2.4, peak: 0.22 }, { type: 'triangle', from: 261.63, to: 392, attack: 1, decay: 2, peak: 0.05 }], noises: [{ filter: 'bandpass', from: 500, to: 2600, q: 0.8, attack: 1.2, decay: 1.4, peak: 0.06 }] },
  morningStep: { reverb: 0.2, vary: { pitch: 0.08, gain: 0.2 }, noises: [{ filter: 'bandpass', from: 2300, to: 1200, q: 0.7, attack: 0.03, decay: 0.16, peak: 0.07, flicker: { rate: 38, depth: 0.6 } }] },
  morningDoor: { priority: true, reverb: 0.9, tones: [{ type: 'triangle', from: 392, to: 196, attack: 0.5, decay: 1.9, peak: 0.05 }, { from: 98, to: 65.41, attack: 0.7, decay: 1.8, peak: 0.16 }], noises: [{ filter: 'bandpass', from: 2400, to: 320, q: 0.9, attack: 0.6, decay: 1.4, peak: 0.05 }] },
  morningSun: { priority: true, reverb: 0.95, tones: [{ from: 87.31, attack: 1.4, decay: 2.4, peak: 0.15 }, { type: 'triangle', from: 174.61, attack: 1.6, decay: 2.2, peak: 0.05 }, { type: 'triangle', from: 261.63, attack: 1.8, decay: 2, peak: 0.03 }] },
  endingOnly: { priority: true, reverb: 0.95, tones: [{ from: 73.42, attack: 1.2, decay: 2.4, peak: 0.2 }, { type: 'triangle', from: 146.83, to: 138.59, attack: 1.4, decay: 2.1, peak: 0.05 }] },
  endingTurn: { priority: true, reverb: 0.95, tones: [{ from: 87.31, attack: 1.1, decay: 2.2, peak: 0.13 }], runs: [{ notes: [523.25, 698.46], gap: 0.8, start: 0.4, voice: { ...BELL, peak: 0.05 }, lastDecay: 1.8 }] },
  endingTitle: { priority: true, reverb: 0.95, tones: [{ from: 87.31, attack: 0.4, decay: 2.8, peak: 0.2 }, { type: 'triangle', from: 174.61, attack: 0.6, decay: 2.4, peak: 0.07 }], runs: [{ notes: [698.46, 880, 1046.5, 1396.91], gap: 0.22, start: 0.1, voice: { ...BELL, decay: 1.5, peak: 0.08 }, lastDecay: 2.2 }] },
};
