import { AAH, OOH, VOID, bossRecipe as zen } from './soundParts.js';

const KNUCKLES = [480, 610, 760, 940];
const LINKS = [1244.5, 1480, 1864.7, 2217, 2637];
const SPLINTERS = [1661.2, 2217, 2637, 3322.4, 3951];
const FRIENDS = [415.3, 466.2, 622.3, 932.3];
const RALLY = { D5: 587.33, A5: 880, D6: 1174.7, A6: 1760 };

const KNUCKLE = { kind: 'noise', filter: 'bandpass', q: 7, attack: 0.001, decay: 0.045, peak: 0.6 };
const LINK = { kind: 'bell', ratio: 2.4, index: 1.3, attack: 0.001, decay: 0.09, peak: 0.075 };
const SPLINTER = { kind: 'bell', ratio: 2.76, index: 1.1, attack: 0.001, decay: 0.28, peak: 0.075 };
const LIGHT = { kind: 'bell', ratio: 2.01, index: 0.8, attack: 0.004, decay: 0.7, peak: 0.12 };

const GRASP = {
  graspDraw: zen({ gain: 0.65, reverb: 0.4, choirs: [{ notes: [VOID.Eb3, VOID.D4], glide: 1.06, vowel: OOH, attack: 0.65, decay: 0.3, peak: 0.6 }], noises: [{ filter: 'bandpass', from: 260, to: 900, q: 4, attack: 0.72, decay: 0.24, peak: 0.6, flicker: { rate: 16, depth: 0.8 } }], runs: [{ notes: KNUCKLES, pick: [7, 9], start: 0.1, gap: 0.095, jitter: 0.6, spread: 0.6, voice: KNUCKLE }] }),
  graspReach: zen({ gain: 1.35, drive: 1.8, reverb: 0.25, noises: [{ filter: 'bandpass', from: 420, to: 2600, q: 0.9, attack: 0.05, decay: 0.22, peak: 1 }, { filter: 'lowpass', from: 230, attack: 0.02, decay: 0.36, peak: 0.8 }], tones: [{ type: 'sawtooth', from: VOID.Eb2, to: VOID.Bb2, attack: 0.04, decay: 0.26, peak: 0.16, buzz: { rate: 27, depth: 0.8 } }] }),
  graspCatch: zen({ gain: 0.82, drive: 2.2, reverb: 0.35, noises: [{ filter: 'bandpass', from: 1700, to: 300, q: 0.7, attack: 0.001, decay: 0.16, peak: 1 }, { filter: 'bandpass', from: 420, to: 250, q: 8, start: 0.03, attack: 0.05, decay: 0.5, peak: 1, buzz: { rate: 29, depth: 0.9 } }, { filter: 'lowpass', from: 170, attack: 0.004, decay: 0.55, peak: 1 }], bells: [{ from: VOID.Eb3, ratio: 1.41, index: 2.2, decay: 0.7, peak: 0.24 }], runs: [{ notes: KNUCKLES, pick: [4, 5], start: 0.04, gap: 0.05, jitter: 0.5, spread: 0.5, voice: KNUCKLE }] }),
  graspBreak: zen({ gain: 1.29, reverb: 0.5, noises: [{ filter: 'bandpass', from: 4200, to: 900, q: 0.8, attack: 0.001, decay: 0.22, peak: 1 }], tones: [{ type: 'triangle', from: VOID.D4, to: RALLY.D5, attack: 0.01, decay: 0.32, peak: 0.24 }], bells: [{ from: RALLY.A5, ratio: 2.01, index: 1.2, start: 0.05, decay: 0.8, peak: 0.18 }], runs: [{ notes: SPLINTERS, pick: [7, 9], start: 0.02, gap: 0.045, jitter: 0.7, spread: 0.9, voice: SPLINTER }] }),
  wallThrow: zen({ gain: 1.13, drive: 1.6, reverb: 0.3, noises: [{ filter: 'bandpass', from: 1900, to: 420, q: 1, attack: 0.03, decay: 0.4, peak: 1, flicker: { rate: 24, depth: 0.5 } }, { filter: 'lowpass', from: 260, attack: 0.02, decay: 0.42, peak: 0.8 }] }),
};

const CHAIN = {
  chainDraw: zen({ gain: 1.43, reverb: 0.3, noises: [{ filter: 'bandpass', from: 620, to: 1900, q: 2, attack: 0.74, decay: 0.22, peak: 0.8, buzz: { rate: 8, depth: 0.9, shape: 'sine' } }, { filter: 'lowpass', from: 150, to: 260, attack: 0.7, decay: 0.25, peak: 0.5 }], runs: [{ notes: LINKS, pick: [13, 16], gap: 0.06, jitter: 0.5, spread: 0.7, voice: LINK }] }),
  chainThrow: zen({ gain: 1.5, drive: 1.6, reverb: 0.3, noises: [{ filter: 'bandpass', from: 800, to: 4600, q: 1.1, attack: 0.04, decay: 0.2, peak: 1 }, { filter: 'lowpass', from: 240, attack: 0.02, decay: 0.26, peak: 0.7 }], runs: [{ notes: LINKS, pick: [9, 11], gap: 0.022, jitter: 0.4, spread: 0.8, voice: { ...LINK, peak: 0.1 } }] }),
  chainHook: zen({ gain: 0.9, drive: 1.8, reverb: 0.4, bells: [{ from: 622.3, ratio: 1.41, index: 2.6, decay: 0.4, peak: 0.3 }, { from: 1480, ratio: 2.76, index: 1.6, decay: 0.24, peak: 0.16 }], noises: [{ filter: 'bandpass', from: 2800, to: 700, q: 0.9, attack: 0.001, decay: 0.09, peak: 0.9 }, { filter: 'bandpass', from: 760, to: 1500, q: 9, start: 0.06, attack: 0.16, decay: 0.24, peak: 0.9, buzz: { rate: 37, depth: 0.9 } }] }),
  chainBreak: zen({ gain: 0.85, drive: 1.6, reverb: 0.5, noises: [{ filter: 'bandpass', from: 4200, to: 800, q: 0.8, attack: 0.001, decay: 0.16, peak: 1.1 }], bells: [{ from: VOID.Eb4, ratio: 2.76, index: 1.9, decay: 0.7, peak: 0.24 }], runs: [{ notes: LINKS, pick: [11, 14], start: 0.03, gap: 0.05, jitter: 0.8, spread: 1, voice: { ...LINK, decay: 0.16, peak: 0.11 } }] }),
};

const ORB = {
  orbGather: zen({ reverb: 0.5, tones: [{ from: 440, to: RALLY.A5, attack: 0.85, decay: 0.2, peak: 0.13, wobble: { rate: 7, depth: 14 } }], choirs: [{ notes: [VOID.D4, 440], vowel: AAH, attack: 0.75, decay: 0.3, peak: 0.45 }], noises: [{ filter: 'bandpass', from: 1300, to: 5600, q: 3, attack: 0.84, decay: 0.16, peak: 0.3 }], runs: [{ notes: [440, RALLY.D5, RALLY.A5, RALLY.D6, RALLY.A6], start: 0.05, gap: 0.17, spread: 0.6, voice: { ...LIGHT, decay: 0.35 } }] }),
  orbThrow: zen({ drive: 1.5, reverb: 0.35, noises: [{ filter: 'bandpass', from: 600, to: 2600, q: 1, attack: 0.05, decay: 0.24, peak: 0.9 }, { filter: 'lowpass', from: 260, attack: 0.02, decay: 0.3, peak: 0.6 }], bells: [{ from: 440, to: RALLY.D5, ratio: 2.01, index: 1.5, decay: 0.6, peak: 0.24 }] }),
  orbSwat: zen({ gain: 1.27, reverb: 0.4, bells: [{ from: RALLY.D6, ratio: 2.01, index: 1.7, decay: 0.6, peak: 0.28 }, { from: RALLY.D5, ratio: 1.5, index: 1.4, decay: 0.35, peak: 0.24 }], noises: [{ filter: 'bandpass', from: 3600, to: 1100, q: 0.9, attack: 0.001, decay: 0.1, peak: 0.9 }, { filter: 'bandpass', from: 900, to: 3200, q: 1.2, start: 0.02, attack: 0.05, decay: 0.2, peak: 0.4 }] }),
  orbReturn: zen({ drive: 1.6, reverb: 0.35, bells: [{ from: 466.2, ratio: 1.41, index: 2.2, decay: 0.5, peak: 0.26 }], noises: [{ filter: 'bandpass', from: 1700, to: 480, q: 0.8, attack: 0.001, decay: 0.14, peak: 0.9 }, { filter: 'bandpass', from: 500, to: 2200, q: 1.1, start: 0.02, attack: 0.05, decay: 0.2, peak: 0.6 }] }),
  orbBurst: zen({ gain: 0.87, drive: 1.8, reverb: 0.45, noises: [{ filter: 'bandpass', from: 2800, to: 420, q: 0.7, attack: 0.001, decay: 0.3, peak: 1 }, { filter: 'lowpass', from: 230, attack: 0.004, decay: 0.5, peak: 0.8 }], bells: [{ from: 440, ratio: 1.41, index: 2, decay: 0.7, peak: 0.2 }], runs: [{ notes: SPLINTERS, pick: [5, 7], start: 0.02, gap: 0.04, jitter: 0.6, spread: 0.9, voice: SPLINTER }] }),
  rallyWon: zen({ gain: 1.06, drive: 1.5, reverb: 0.6, noises: [{ filter: 'bandpass', from: 5200, to: 500, q: 0.6, attack: 0.001, decay: 0.45, peak: 1 }, { filter: 'lowpass', from: 210, attack: 0.004, decay: 0.8, peak: 0.9 }], crackles: [{ filter: 'bandpass', from: 2600, to: 900, decay: 0.9, peak: 1 }], runs: [{ notes: [RALLY.D5, RALLY.A5, RALLY.D6, RALLY.A6], start: 0.06, gap: 0.075, spread: 0.6, lastDecay: 1.3, voice: { ...LIGHT, peak: 0.2 } }] }),
};

const SWAP = {
  swapDraw: zen({ gain: 0.62, reverb: 0.5, tones: [{ from: VOID.Bb3, to: 466.2, attack: 0.5, decay: 0.12, peak: 0.2, wobble: { rate: 11, depth: 8 } }, { from: 466.2, to: VOID.Bb3, attack: 0.5, decay: 0.12, peak: 0.2, wobble: { rate: 13, depth: 8 } }], noises: [{ filter: 'bandpass', from: 700, to: 4200, q: 3, attack: 0.5, decay: 0.12, peak: 0.5 }] }),
  swapTrade: zen({ gain: 0.91, drive: 1.5, reverb: 0.55, noises: [{ filter: 'bandpass', from: 5600, to: 480, q: 1.1, attack: 0.008, decay: 0.24, peak: 1 }, { filter: 'bandpass', from: 480, to: 5600, q: 1.1, attack: 0.16, decay: 0.1, peak: 0.8 }], bells: [{ from: 932.3, to: VOID.Eb4, ratio: 2.01, index: 1.6, decay: 0.5, peak: 0.2 }, { from: VOID.Eb4, to: 932.3, ratio: 2.01, index: 1.6, start: 0.08, decay: 0.5, peak: 0.16 }] }),
  swapBlast: zen({ gain: 0.78, drive: 2.2, reverb: 0.45, noises: [{ filter: 'bandpass', from: 1700, to: 240, q: 0.6, attack: 0.001, decay: 0.34, peak: 1.1 }, { filter: 'lowpass', from: 170, attack: 0.004, decay: 0.8, peak: 1.2, flicker: { rate: 12, depth: 0.6 } }], bells: [{ from: VOID.Eb3, ratio: 1.41, index: 2.4, decay: 0.8, peak: 0.24 }], runs: [{ notes: SPLINTERS, pick: [6, 8], start: 0.03, gap: 0.05, jitter: 0.7, spread: 1, voice: SPLINTER }] }),
};

const ECHOES = {
  friendsCall: zen({ gain: 0.64, reverb: 0.7, choirs: [{ notes: [VOID.Eb4, VOID.Bb3], vowel: OOH, attack: 0.55, hold: 0.1, decay: 0.5, peak: 0.6 }], runs: [{ notes: FRIENDS, gap: 0.16, spread: 0.7, lastDecay: 1.2, voice: { ...LIGHT, peak: 0.17 } }], noises: [{ filter: 'bandpass', from: 900, to: 3600, q: 2.4, attack: 0.6, decay: 0.2, peak: 0.24 }] }),
  friendsArrive: zen({ gain: 0.95, reverb: 0.7, noises: [{ filter: 'bandpass', from: 500, to: 5200, q: 1.2, attack: 0.4, decay: 0.16, peak: 0.8 }, { filter: 'lowpass', from: 190, start: 0.36, attack: 0.02, decay: 0.6, peak: 0.8 }], bells: [{ from: VOID.Eb4, ratio: 1.5, index: 1.8, start: 0.4, decay: 1, peak: 0.24 }, { from: 466.2, ratio: 2.01, index: 1.2, start: 0.42, decay: 1, peak: 0.16 }], choirs: [{ notes: [VOID.Eb4, VOID.Ab3], vowel: AAH, start: 0.3, attack: 0.14, decay: 0.7, peak: 0.55 }] }),
};

const COLLAPSE = {
  collapseGather: zen({ gain: 0.44, drive: 1.6, reverb: 0.4, tones: [{ from: VOID.D1, to: VOID.D1 * 2, attack: 2.05, decay: 0.2, peak: 0.6 }, { type: 'sawtooth', from: VOID.Eb2, to: VOID.Eb3, attack: 2.05, decay: 0.2, peak: 0.12, buzz: { rate: 17, depth: 0.7, shape: 'sine' } }], noises: [{ filter: 'lowpass', from: 110, to: 720, q: 0.8, attack: 2.05, decay: 0.2, peak: 1, flicker: { rate: 14, depth: 0.7 } }, { filter: 'bandpass', from: 420, to: 4600, q: 2.6, attack: 2.08, decay: 0.16, peak: 0.5 }], choirs: [{ notes: [VOID.Eb3, VOID.D4], glide: 1.5, vowel: OOH, attack: 2, decay: 0.24, peak: 0.6 }] }),
  collapseBlast: zen({ gain: 0.55, drive: 2.8, reverb: 0.7, noises: [{ filter: 'bandpass', from: 3000, to: 170, q: 0.5, attack: 0.001, decay: 0.8, peak: 1.3 }, { filter: 'lowpass', from: 150, attack: 0.006, decay: 1.9, peak: 1.6, flicker: { rate: 9, depth: 0.6 } }], crackles: [{ filter: 'bandpass', from: 1700, to: 380, speed: 0.5, start: 0.04, decay: 1.6, peak: 2.2 }], bells: [{ from: VOID.Eb2, ratio: 1.41, index: 3, decay: 1.6, peak: 0.3 }, { from: VOID.Bb2, ratio: 2.76, index: 1.8, decay: 1.2, peak: 0.16 }], choirs: [{ notes: [VOID.Eb3, VOID.Bb2], glide: 0.7, vowel: AAH, attack: 0.03, hold: 0.15, decay: 1, peak: 0.7 }] }),
};

const STYLE = {
  cutDraw: zen({ gain: 0.62, reverb: 0.35, noises: [{ filter: 'bandpass', from: 700, to: 2600, q: 3, attack: 0.28, decay: 0.14, peak: 0.5 }], bells: [{ from: VOID.Bb3, to: VOID.Eb4, ratio: 1.41, index: 1.4, attack: 0.2, decay: 0.3, peak: 0.12 }] }),
  cutSwing: zen({ gain: 1.05, drive: 1.6, reverb: 0.4, noises: [{ filter: 'bandpass', from: 5200, to: 620, q: 0.9, attack: 0.004, decay: 0.24, peak: 1 }, { filter: 'highpass', from: 3800, start: 0.05, attack: 0.03, decay: 0.3, peak: 0.36, flicker: { rate: 32, depth: 0.6 } }], bells: [{ from: 932.3, to: VOID.Bb3, ratio: 1.41, index: 2, decay: 0.45, peak: 0.16 }] }),
  tearSnap: zen({ gain: 0.86, drive: 1.9, reverb: 0.45, noises: [{ filter: 'bandpass', from: 900, to: 4800, q: 1.3, attack: 0.05, decay: 0.05, peak: 0.8 }, { filter: 'bandpass', from: 2600, to: 420, q: 0.8, start: 0.06, attack: 0.001, decay: 0.2, peak: 1 }], bells: [{ from: VOID.Eb4, ratio: 2.76, index: 1.9, start: 0.06, decay: 0.5, peak: 0.18 }], runs: [{ notes: SPLINTERS, pick: [3, 5], start: 0.08, gap: 0.05, jitter: 0.6, spread: 0.8, voice: SPLINTER }] }),
  stepDraw: zen({ gain: 0.66, reverb: 0.6, noises: [{ filter: 'bandpass', from: 380, to: 3200, q: 2.6, attack: 0.44, decay: 0.12, peak: 0.6 }], choirs: [{ notes: [VOID.Eb3, VOID.Bb3], glide: 1.12, vowel: OOH, attack: 0.4, decay: 0.2, peak: 0.4 }] }),
  stepOut: zen({ gain: 1, drive: 1.6, reverb: 0.45, noises: [{ filter: 'bandpass', from: 6000, to: 380, q: 1, attack: 0.004, decay: 0.26, peak: 1 }, { filter: 'lowpass', from: 220, attack: 0.02, decay: 0.34, peak: 0.7 }], bells: [{ from: VOID.Eb4, to: 932.3, ratio: 2.01, index: 1.6, decay: 0.4, peak: 0.18 }] }),
  starsDraw: zen({ gain: 0.6, reverb: 0.7, runs: [{ notes: SPLINTERS, gap: 0.085, spread: 0.9, voice: SPLINTER, lastDecay: 0.6 }], noises: [{ filter: 'bandpass', from: 1200, to: 3800, q: 3, attack: 0.42, decay: 0.2, peak: 0.3 }] }),
  starsScatter: zen({ gain: 0.8, reverb: 0.5, noises: [{ filter: 'bandpass', from: 500, to: 1900, q: 1.2, attack: 0.08, decay: 0.3, peak: 0.7, flicker: { rate: 9, depth: 0.5 } }], bells: [{ from: VOID.Eb4, ratio: 1.5, index: 1.2, decay: 0.7, peak: 0.16 }] }),
  starShot: zen({ gain: 0.8, drive: 1.4, reverb: 0.35, noises: [{ filter: 'bandpass', from: 3400, to: 700, q: 1.2, attack: 0.003, decay: 0.17, peak: 0.9 }], bells: [{ from: 1244.5, to: 622.3, ratio: 2.01, index: 1.4, decay: 0.28, peak: 0.16 }] }),
  starsFall: zen({ gain: 0.8, reverb: 0.5, noises: [{ filter: 'bandpass', from: 2400, to: 500, q: 0.9, attack: 0.001, decay: 0.24, peak: 0.8 }], runs: [{ notes: SPLINTERS, pick: [5, 7], gap: 0.045, jitter: 0.7, spread: 1, voice: SPLINTER }] }),
};

const STILLNESS = {
  stillDraw: zen({ gain: 0.6, reverb: 0.75, choirs: [{ notes: [VOID.D4, VOID.Bb3], glide: 0.94, vowel: OOH, attack: 0.5, decay: 0.3, peak: 0.45 }], noises: [{ filter: 'bandpass', from: 3400, to: 420, q: 2.2, attack: 0.5, decay: 0.2, peak: 0.4 }] }),
  stillHold: zen({ gain: 0.6, reverb: 0.8, bells: [{ from: 466.2, ratio: 2.01, index: 0.7, attack: 0.006, decay: 1.6, peak: 0.2 }, { from: 932.3, ratio: 2.76, index: 0.5, attack: 0.01, decay: 1.2, peak: 0.08 }], tones: [{ from: VOID.Bb2, to: VOID.Bb2, attack: 0.3, decay: 1.4, peak: 0.16 }] }),
  stillBreak: zen({ gain: 1.1, drive: 1.7, reverb: 0.45, noises: [{ filter: 'bandpass', from: 5600, to: 700, q: 0.8, attack: 0.001, decay: 0.2, peak: 1.1 }], bells: [{ from: 932.3, to: 466.2, ratio: 2.76, index: 1.9, decay: 0.5, peak: 0.24 }], runs: [{ notes: SPLINTERS, pick: [7, 9], start: 0.01, gap: 0.03, jitter: 0.7, spread: 1, voice: SPLINTER }] }),
  stillOpen: zen({ gain: 0.7, reverb: 0.7, noises: [{ filter: 'bandpass', from: 1500, to: 380, q: 1.4, attack: 0.12, decay: 0.7, peak: 0.6 }], bells: [{ from: 466.2, to: 415.3, ratio: 1.5, index: 0.9, attack: 0.01, decay: 1.1, peak: 0.16 }] }),
};

const FOUR = {
  allCall: zen({ gain: 0.7, reverb: 0.85, choirs: [{ notes: [VOID.Eb3, VOID.Bb3, VOID.D4], glide: 1.06, vowel: OOH, attack: 0.8, hold: 0.2, decay: 0.8, peak: 0.6 }], runs: [{ notes: FRIENDS, gap: 0.17, spread: 0.8, lastDecay: 1.6, voice: { ...LIGHT, decay: 1, peak: 0.2 } }] }),
  allGather: zen({ gain: 0.75, reverb: 0.7, choirs: [{ notes: [VOID.Eb4, 466.2, 622.3], glide: 1.12, vowel: AAH, attack: 0.8, decay: 0.2, peak: 0.6 }], noises: [{ filter: 'bandpass', from: 400, to: 5200, q: 2, attack: 0.85, decay: 0.1, peak: 0.6 }], runs: [{ notes: [...FRIENDS].reverse(), start: 0.1, gap: 0.14, spread: 0.6, voice: LIGHT }] }),
  fifthDraw: zen({ gain: 0.7, reverb: 0.7, choirs: [{ notes: [VOID.Eb3, VOID.Bb3, VOID.Eb4], glide: 1.12, vowel: AAH, attack: 1.15, decay: 0.2, peak: 0.6 }], noises: [{ filter: 'bandpass', from: 320, to: 4200, q: 2.4, attack: 1.2, decay: 0.12, peak: 0.7 }], tones: [{ from: VOID.Eb2, to: VOID.Eb3, attack: 1.2, decay: 0.14, peak: 0.24 }] }),
  fifthOut: zen({ gain: 1, drive: 2, reverb: 0.7, noises: [{ filter: 'bandpass', from: 6400, to: 320, q: 0.8, attack: 0.002, decay: 0.45, peak: 1.2 }, { filter: 'lowpass', from: 170, attack: 0.008, decay: 0.9, peak: 1 }], runs: [{ notes: FRIENDS, start: 0.03, gap: 0.05, spread: 0.7, lastDecay: 1.6, voice: { ...LIGHT, peak: 0.24 } }], bells: [{ from: VOID.Eb4, ratio: 1.5, index: 1.8, decay: 1.4, peak: 0.24 }] }),
};

const SKY = {
  skyHush: zen({ gain: 0.6, reverb: 0.85, choirs: [{ notes: [VOID.Eb3, VOID.Bb3], glide: 1.06, vowel: OOH, attack: 0.5, decay: 0.3, peak: 0.45 }], tones: [{ from: VOID.Eb2, to: VOID.D1 * 2, attack: 0.4, decay: 0.4, peak: 0.3 }] }),
  skyCut: zen({ gain: 1, drive: 1.5, reverb: 0.6, noises: [{ filter: 'bandpass', from: 7200, to: 1100, q: 1, attack: 0.002, decay: 0.32, peak: 1 }], bells: [{ from: 1244.5, to: 622.3, ratio: 1.41, index: 1.8, decay: 0.9, peak: 0.2 }] }),
  skyCrack: zen({ gain: 0.9, reverb: 0.4, runs: [{ notes: SPLINTERS, pick: [12, 15], gap: 0.045, jitter: 0.8, spread: 1, voice: { ...SPLINTER, decay: 0.16 } }], noises: [{ filter: 'bandpass', from: 900, to: 3800, q: 2, attack: 0.55, decay: 0.1, peak: 0.6, flicker: { rate: 26, depth: 0.9 } }] }),
  skyBreak: zen({ gain: 0.9, drive: 2.2, reverb: 0.75, noises: [{ filter: 'bandpass', from: 4600, to: 260, q: 0.5, attack: 0.001, decay: 0.7, peak: 1.2 }, { filter: 'lowpass', from: 150, attack: 0.006, decay: 1.3, peak: 1.3 }], runs: [{ notes: SPLINTERS, pick: [10, 13], start: 0.05, gap: 0.06, jitter: 0.8, spread: 1, voice: SPLINTER }], choirs: [{ notes: [VOID.Eb4, 466.2, 622.3], vowel: AAH, attack: 0.35, decay: 1, peak: 0.45 }] }),
};

const WORLDS = {
  worldsTouch: zen({ gain: 0.7, reverb: 0.8, bells: [{ from: VOID.Eb4, ratio: 1.41, index: 1.5, attack: 0.01, decay: 1.5, peak: 0.2 }, { from: 440, ratio: 1.41, index: 1.2, start: 0.11, attack: 0.01, decay: 1.4, peak: 0.16 }], choirs: [{ notes: [VOID.Eb3, VOID.Bb3], vowel: OOH, attack: 0.3, decay: 1, peak: 0.4 }], tones: [{ from: VOID.Eb2, to: VOID.D1 * 2, attack: 0.2, decay: 0.9, peak: 0.3 }] }),
  worldOmen: zen({ gain: 0.6, drive: 1.5, reverb: 0.7, tones: [{ from: VOID.D1, to: VOID.Eb2, attack: 1.9, decay: 0.12, peak: 0.6 }, { type: 'triangle', from: VOID.Eb2, to: VOID.Eb3, attack: 1.9, decay: 0.12, peak: 0.2, wobble: { rate: 5, depth: 4 } }], choirs: [{ notes: [VOID.Eb3, VOID.Bb3, VOID.D4], glide: 1.06, vowel: AAH, attack: 1.8, decay: 0.2, peak: 0.6 }], noises: [{ filter: 'bandpass', from: 240, to: 3200, q: 1.4, attack: 1.92, decay: 0.08, peak: 0.6 }, { filter: 'lowpass', from: 90, to: 320, attack: 1.85, decay: 0.15, peak: 0.8, flicker: { rate: 9, depth: 0.5 } }] }),
};

export const ZEN_SOUNDS = { ...GRASP, ...CHAIN, ...ORB, ...SWAP, ...ECHOES, ...COLLAPSE, ...STYLE, ...STILLNESS, ...FOUR, ...SKY, ...WORLDS };

export const ZEN_VOICES = {
  grasp: ['graspDraw', 'graspReach'],
  chain: ['chainDraw', 'chainThrow'],
  rally: ['orbGather', 'orbThrow'],
  swap: ['swapDraw', 'swapTrade'],
  friends: ['friendsCall', 'friendsArrive'],
  surge: ['collapseGather', 'collapseBlast'],
  cut: ['cutDraw', 'cutSwing'],
  step: ['stepDraw', 'stepOut'],
  stars: ['starsDraw', 'starsScatter'],
  still: ['stillDraw', 'stillHold'],
  fifth: ['fifthDraw', 'fifthOut'],
};
