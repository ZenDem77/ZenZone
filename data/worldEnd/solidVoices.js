import { VOWELS } from './voices.js';

export const strike = (at, power, pan) => [
  { kind: 'clip', at, clip: 'thunder-crack', speed: 1.7, from: 0.2, length: 0.9, fadeIn: 0.003, fadeOut: 0.7, high: 420, gain: 0.8 * power, pan, send: 0.5 },
  { kind: 'made', at, pan, send: 0.4, recipe: { gain: power, drive: 1.6, noises: [{ filter: 'highpass', from: 4200, attack: 0.001, decay: 0.05, peak: 0.55 }, { filter: 'bandpass', from: 5200, to: 1500, q: 2.4, attack: 0.002, decay: 0.24, peak: 0.42 }] } },
  { kind: 'noise', at, length: 0.34, filter: 'highpass', pitch: 3000, throb: [[0, 74], [0.34, 38]], depth: 1, pan: -pan, gain: [[0, 0], [0.01, 0.24 * power], [0.34, 0]], send: 0.3 },
];

export const swallow = (at, length, size = 1) => [
  { kind: 'clip', at: at - length, clip: 'rocket-roar', backwards: true, wide: 0.75, from: 0.2, speed: 1.15, length, fadeIn: length * 0.8, fadeOut: 0.012, high: 240, bus: 'close', gain: [[0, 0], [length * 0.6, 0.1 * size], [length, 0.62 * size]] },
  { kind: 'noise', at: at - length, length, wide: 0.6, pitch: [[0, 240], [length, 4600]], q: 0.8, bus: 'close', gain: [[0, 0], [length * 0.55, 0.05 * size], [length - 0.012, 0.4 * size], [length, 0]] },
  { kind: 'tone', at: at - length, length, pitch: [[0, 36], [length, 62]], voices: [1, [2, 0.3, 4]], drive: 1.6, bus: 'close', gain: [[0, 0], [length * 0.7, 0.18 * size], [length - 0.015, 0.4 * size], [length, 0]] },
];

export const boom = (at, size = 1) => [
  { kind: 'clip', at, clip: 'thunder-crack', speed: 1.5, from: 0.12, length: 0.75, fadeIn: 0.002, fadeOut: 0.6, high: 700, bus: 'close', gain: 1.5 * size, drive: 1.8, send: 0.5 },
  { kind: 'made', at, bus: 'close', send: 0.4, recipe: { gain: size, drive: 2, noises: [{ filter: 'highpass', from: 2200, attack: 0.001, decay: 0.2, peak: 1.3 }, { filter: 'bandpass', from: 1500, to: 300, q: 0.5, attack: 0.002, decay: 0.5, peak: 1.1 }, { filter: 'lowpass', from: 1500, to: 90, q: 0.6, attack: 0.003, decay: 0.85, peak: 0.8 }] } },
  { kind: 'noise', at, length: 1.3, wide: 0.95, filter: 'highpass', pitch: [[0, 1800], [1.3, 4600]], throb: [[0, 41], [1.3, 17]], depth: 0.5, gain: [[0, 0], [0.004, 0.5 * size], [0.2, 0.2 * size], [1.3, 0]], bus: 'close', send: 0.4 },
  { kind: 'tone', at, length: 3.4, bus: 'close', pitch: [[0, 55], [1.2, 40], [3.4, 31]], voices: [1, [1.5, 0.3, 5], [2, 0.28, -7]], drive: 1.6, gain: [[0, 0], [0.035, 0.72 * size], [0.5, 0.46 * size], [1.6, 0.2 * size], [3.4, 0]] },
  { kind: 'clip', at: at + 0.04, clip: 'rocket-roar', wide: 0.85, speed: 0.92, length: 4.3, fadeIn: 0.05, fadeOut: 3, low: [[0, 11000], [0.7, 5200], [4.3, 700]], gain: [[0, 0.95 * size], [0.7, 0.5 * size], [2, 0.24 * size], [4.3, 0]], send: 0.3 },
  { kind: 'clip', at: at + 0.02, clip: 'ice-break', speed: 0.62, length: 5, fadeIn: 0.03, fadeOut: 3.6, gain: 0.8 * size, drive: 1.6, pan: -0.25, send: 0.35 },
  { kind: 'clip', at: at + 0.1, clip: 'ice-howl', speed: 0.3, from: 1.4, length: 4, fadeIn: 0.2, fadeOut: 3, gain: 0.4 * size, drive: 2, pan: 0.35, send: 0.7 },
  { kind: 'clip', at: at + 0.16, clip: 'thunder-roll', speed: 0.6, from: 0.6, length: 5, fadeIn: 0.3, fadeOut: 3.4, gain: 0.55 * size, pan: [[0, -0.6], [5, 0.5]], send: 0.35 },
  { kind: 'grains', at: at + 0.06, length: 3.2, clip: 'rockslide', count: 44, lean: 1.7, grain: [0.08, 0.34], speeds: [0.9, 2.3], levels: [0.25 * size, 0.85 * size], reach: 7.6, high: 420, send: 0.4, drive: 1.5 },
  { kind: 'clip', at: at + 0.25, clip: 'fire-crackle', wide: 0.9, speed: 0.7, length: 4, fadeIn: 0.3, fadeOut: 2.4, gain: 0.6 * size, drive: 3, send: 0.3 },
  { kind: 'made', at: at + 0.12, send: 1, recipe: { choirs: [{ notes: [55, 73.4, 110, 130.8, 174.6], glide: 0.985, vowel: VOWELS.aah, attack: 0.35, hold: 0.6, decay: 2.2, peak: 0.34 * size }] } },
];

export const pass = (at, side, size = 1) => [
  { kind: 'noise', at, length: 0.55, pitch: [[0, 2600], [0.2, 1700], [0.55, 380]], q: 0.9, pan: [[0, side * 0.9], [0.55, side * -0.7]], gain: [[0, 0], [0.13, 0.5 * size], [0.55, 0]], send: 0.25 },
  { kind: 'clip', at, clip: 'steam-roar', from: 1, speed: 1.5, length: 0.55, fadeIn: 0.1, fadeOut: 0.38, pan: [[0, side], [0.55, side * -0.8]], gain: 0.42 * size, send: 0.2 },
];

export const meteorRide = ({ from, length, size = 1, heat = 1 }) => [
  { kind: 'clip', at: from, clip: 'steam-roar', wide: 0.8, shift: 0.7, speed: 0.95, length, fadeIn: 0.5, fadeOut: 0.012, low: [[0, 900], [length * 0.6, 4200], [length, 9000]], gain: [[0, 0.12 * size], [length * 0.55, 0.42 * size], [length, 0.95 * size]] },
  { kind: 'clip', at: from + length * 0.38, clip: 'rocket-roar', wide: 0.55, from: 0.5, speed: 1.2, length: length * 0.62, fadeIn: 0.5, fadeOut: 0.012, high: 90, gain: [[0, 0.08 * size * heat], [length * 0.62, 0.66 * size * heat]] },
  { kind: 'clip', at: from + length * 0.3, clip: 'fire-crackle', wide: 0.95, speed: 1.1, length: length * 0.7, fadeIn: 0.3, fadeOut: 0.012, gain: 0.7 * size * heat, drive: 4 },
  { kind: 'noise', at: from, length, wide: 0.7, pitch: [[0, 380], [length * 0.7, 900], [length, 2500]], q: 1.5, throb: [[0, 13], [length, 34]], depth: 0.45, gain: [[0, 0], [length * 0.5, 0.12 * size], [length - 0.012, 0.42 * size], [length, 0]] },
  { kind: 'tone', at: from + length * 0.45, length: length * 0.55, pitch: [[0, 41], [length * 0.55, 73]], voices: [1, [2, 0.35, 6], [3, 0.16, -5]], drive: 2, throb: [[0, 8], [length * 0.55, 21]], depth: 0.4, gain: [[0, 0], [length * 0.4, 0.3 * size], [length * 0.55 - 0.012, 0.52 * size], [length * 0.55, 0]] },
];

export const smash = (at, size = 1) => [
  { kind: 'clip', at, clip: 'thunder-crack', speed: 1.85, from: 0.2, length: 0.5, fadeIn: 0.002, fadeOut: 0.4, high: 900, bus: 'close', gain: 1.5 * size, drive: 2, send: 0.35 },
  { kind: 'made', at, bus: 'close', send: 0.3, recipe: { gain: size, drive: 2.2, noises: [{ filter: 'highpass', from: 2600, attack: 0.001, decay: 0.11, peak: 1.5 }, { filter: 'bandpass', from: 1700, to: 320, q: 0.6, attack: 0.002, decay: 0.34, peak: 1.5 }, { filter: 'lowpass', from: 900, to: 70, q: 0.7, attack: 0.003, decay: 0.6, peak: 0.9 }] } },
  { kind: 'noise', at, length: 0.7, wide: 0.9, filter: 'highpass', pitch: [[0, 2200], [0.7, 5200]], gain: [[0, 0], [0.004, 0.55 * size], [0.12, 0.2 * size], [0.7, 0]], bus: 'close', send: 0.35 },
  { kind: 'tone', at, length: 2.2, bus: 'close', pitch: [[0, 58], [0.8, 42], [2.2, 33]], voices: [1, [2, 0.3, 5]], drive: 2, gain: [[0, 0], [0.032, 0.78 * size], [0.3, 0.42 * size], [2.2, 0]] },
  { kind: 'clip', at: at + 0.012, clip: 'rockslide', from: 0.4, speed: 0.72, length: 1.5, fadeIn: 0.004, fadeOut: 1.1, bus: 'close', gain: 1.25 * size, drive: 1.6, pan: -0.2, send: 0.35 },
  { kind: 'clip', at: at + 0.03, clip: 'rockslide', from: 3.1, speed: 1.05, length: 1.2, fadeIn: 0.01, fadeOut: 0.9, bus: 'close', gain: 0.9 * size, drive: 1.4, pan: 0.4, send: 0.35 },
];

export const aftermath = (at, size = 1) => [
  { kind: 'clip', at: at + 0.05, clip: 'rocket-roar', wide: 0.8, from: 0.8, speed: 0.7, length: 1.9, fadeIn: 0.03, fadeOut: 1.6, low: [[0, 2600], [1.9, 260]], gain: 0.5 * size, send: 0.3 },
  { kind: 'grains', at: at + 0.06, length: 1.2, clip: 'rockslide', count: 26, lean: 1.4, grain: [0.12, 0.4], speeds: [0.55, 1.1], levels: [0.3 * size, size], reach: 7.4, send: 0.3 },
  { kind: 'grains', at: at + 0.3, length: 2.5, clip: 'rockslide', count: 60, lean: 1.5, grain: [0.05, 0.16], speeds: [1.4, 3], levels: [0.16 * size, 0.62 * size], reach: 7.6, high: 1100, send: 0.35 },
  { kind: 'noise', at: at + 0.04, length: 2.4, wide: 0.9, pitch: [[0, 2600], [0.5, 1500], [2.4, 420]], q: 0.5, gain: [[0, 0], [0.12, 0.26 * size], [0.7, 0.13 * size], [2.4, 0]], send: 0.3 },
  { kind: 'clip', at: at + 0.15, clip: 'fire-crackle', wide: 0.95, speed: 0.95, from: 0.2, length: 3.6, fadeIn: 0.1, fadeOut: 2.4, gain: [[0, 0.55 * size], [1, 0.28 * size], [3.6, 0.05 * size]], drive: 3, send: 0.2 },
  { kind: 'clip', at: at + 0.08, clip: 'thunder-roll', speed: 0.75, from: 1, length: 3.2, fadeIn: 0.05, fadeOut: 2.6, gain: 0.5 * size, pan: [[0, 0.4], [3.2, -0.4]], send: 0.45 },
];

export const smallImpact = (at, pan, size) => [
  { kind: 'noise', at: at - 0.2, length: 0.2, pitch: [[0, 3200], [0.2, 1100]], q: 2.2, pan, bus: 'close', gain: [[0, 0], [0.17, 0.13 * size], [0.2, 0]] },
  { kind: 'clip', at, clip: 'thunder-crack', speed: 2.1, from: 0.2, length: 0.4, fadeIn: 0.003, fadeOut: 0.32, high: 260, bus: 'close', gain: 0.42 * size, pan, send: 0.35 },
  { kind: 'made', at, bus: 'close', pan, send: 0.25, recipe: { gain: size, drive: 1.5, noises: [{ filter: 'lowpass', from: 760, to: 90, q: 0.7, attack: 0.004, decay: 0.4, peak: 0.55 }] } },
];

export const ringing = (at) => [
  { kind: 'tone', at: at + 0.05, length: 3, bus: 'close', pitch: 3340, voices: [1, [1.503, 0.45]], gain: [[0, 0], [0.16, 0.03], [0.9, 0.02], [3, 0]] },
];
