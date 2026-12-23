import { SOLID } from './solid.js';
import { VOWELS, goldRing, heartbeat, inkHit, worldBreak, worldHum } from '../../../data/worldEnd/voices.js';

const { sky, pull, gap, hush, decide, touch, boom, land, end } = SOLID.beats;
const after = (time) => time - decide;

const inkHits = () => {
  let at = 0;
  return SOLID.ink.flatMap(({ hold, hit }, index) => {
    const start = at;
    at += hold;
    return inkHit(start, index, Boolean(hit));
  });
};

const before = [
  { kind: 'hush', points: [[0, 1], [hush - 0.08, 1], [hush, 0], [decide, 0]] },
  { kind: 'game', name: 'ultimateFreeze', at: 0, gain: 0.9, send: 0.4 },
  { kind: 'clip', at: 0.1, clip: 'ice-groan', speed: 0.8, from: 1.5, length: 3.2, fadeIn: 0.9, fadeOut: 1.2, gain: [[0, 0.5], [1.9, 1.15], [3.2, 0.4]], drive: 2.4, send: 0.35 },
  { kind: 'tone', at: 0.1, length: 3, pitch: [[0, 62], [1.7, 41], [3, 47]], voices: [1, [2, 0.45, 6], [3, 0.25, -5]], drive: 2, gain: [[0, 0], [1.2, 0.6], [3, 0]] },
  { kind: 'noise', at: 0.3, length: 2.6, pitch: [[0, 260], [1.5, 1300], [2.6, 340]], q: 0.7, pan: [[0, -0.5], [2.6, 0.4]], gain: [[0, 0], [1.4, 0.3], [2.6, 0]], send: 0.35 },
  { kind: 'noise', at: 0.9, length: 1.9, filter: 'highpass', pitch: 4200, throb: [[0, 11], [1.9, 19]], depth: 0.7, gain: [[0, 0], [0.7, 0.07], [1.9, 0]], send: 0.2 },
  { kind: 'made', at: 0.7, send: 0.8, recipe: { choirs: [{ notes: [73.4, 110, 146.8], glide: 1.0, vowel: VOWELS.ooh, attack: 0.9, hold: 0.7, decay: 1.4, peak: 0.42 }] } },

  { kind: 'grains', at: sky + 0.1, length: 1.05, clip: 'ice-cracks', count: 44, lean: 0.6, grain: [0.05, 0.18], speeds: [1.8, 4.8], levels: [0.4, 1], high: 260, send: 0.3, drive: 1.5 },
  { kind: 'noise', at: sky + 0.05, length: 1.2, pitch: [[0, 1200], [1.1, 4600]], q: 0.7, throb: [[0, 15], [1.2, 64]], depth: 0.95, gain: [[0, 0.02], [0.7, 0.22], [1.12, 0.6], [1.2, 0]], send: 0.35 },
  { kind: 'clip', at: sky + 0.9, clip: 'thunder-crack', speed: 0.95, from: 0.2, length: 2.8, fadeIn: 0.004, fadeOut: 2.2, gain: 0.95, send: 0.55 },
  { kind: 'tone', at: sky + 0.9, length: 3.4, pitch: [[0, 52], [3.4, 39]], voices: [1, [2, 0.4, 5], [3, 0.2, -5]], drive: 2.4, gain: [[0, 0], [0.06, 0.9], [1, 0.55], [3.4, 0]], send: 0.15 },
  { kind: 'made', at: sky + 1.1, send: 0.9, recipe: { choirs: [{ notes: [73.4, 146.8, 220, 293.7, 349.2], glide: 1.015, vowel: VOWELS.aah, attack: 0.7, hold: 1.4, decay: 1.8, peak: 0.55 }] } },
  worldHum({ at: sky + 1.2, length: hush - sky - 1.2, from: 49, to: 61.7, pan: -0.55, throb: [[0, 0.5], [0.45, 1.3], [0.8, 4], [1, 12]], peak: 0.62, low: [260, 1300] }),
  worldHum({ at: sky + 1.5, length: hush - sky - 1.5, from: 51.9, to: 69.3, pan: 0.55, throb: [[0, 0.4], [0.45, 1.1], [0.8, 3.4], [1, 10.5]], peak: 0.62, low: [260, 1300] }),
  ...[1.5, 2.1, 2.8, 3.5, 4.4, 5.6, 7, 8.6, 10.2].map((late, index) => ({ kind: 'game', name: index % 3 === 2 ? 'birdStartle' : 'bird', at: sky + late, gain: 1.5 - index * 0.06, pan: -0.8 + (index % 4) * 0.12, pitch: [1, 1.05, 0.97, 1.02, 0.96, 0.9, 0.78, 0.6, 0.42][index], send: 0.45 })),
  ...[1.6, 4].map((late) => ({ kind: 'game', name: 'leafGust', at: sky + late, gain: 2.1, pan: 0.65 })),
  { kind: 'noise', at: sky + 1.6, length: 8.4, pitch: [[0, 900], [5, 760], [8.4, 200]], q: 1.4, pan: 0.7, gain: [[0, 0], [1, 0.11], [5.4, 0.09], [8.4, 0]], send: 0.2 },

  { kind: 'clip', at: pull - 0.1, clip: 'ice-break', speed: 0.8, length: 5, fadeIn: 0.05, fadeOut: 2.6, gain: 0.95, drive: 1.8, send: 0.25 },
  { kind: 'clip', at: pull, clip: 'sea-rumble', speed: 0.85, length: 7.5, fadeIn: 2, fadeOut: 0.06, gain: [[0, 0.5], [7.4, 1.05]], drive: 1.6 },
  { kind: 'grains', at: pull + 0.15, length: 3.4, clip: 'rockslide', count: 40, lean: 0.8, grain: [0.15, 0.55], speeds: [0.42, 1.15], levels: [0.2, 0.95], reach: 7.6, send: 0.3 },
  { kind: 'noise', at: pull + 0.3, length: 3.6, pitch: [[0, 180], [2.4, 900], [3.6, 640]], q: 0.7, gain: [[0, 0], [2.4, 0.42], [3.6, 0.25]], send: 0.3 },
  { kind: 'made', at: pull + 0.2, send: 0.7, recipe: { choirs: [{ notes: [73.4, 77.8, 110, 155.6], glide: 1.06, vowel: VOWELS.ooh, attack: 1.4, hold: 1.2, decay: 1.4, peak: 0.6 }] } },
  { kind: 'rise', at: pull + 0.5, length: hush - pull - 0.5, lowest: 27.5, voices: 8, every: 3.4, center: 3.8, width: 2.2, type: 'triangle', drive: 1.6, gain: [[0, 0], [3.5, 0.08], [hush - pull - 0.5, 0.28]], send: 0.25 },

  { kind: 'clip', at: gap - 0.2, clip: 'ice-cracks', speed: 0.9, from: 2, length: 4.2, fadeIn: 0.3, fadeOut: 0.06, gain: 1, drive: 1.6, send: 0.25 },
  { kind: 'clip', at: gap, clip: 'ice-howl', speed: 0.62, from: 0.8, length: 4, fadeIn: 1, fadeOut: 0.06, gain: [[0, 0.4], [4, 0.85]], pan: [[0, -0.4], [4, 0.4]], drive: 1.5, send: 0.5 },
  { kind: 'clip', at: gap + 1.6, clip: 'ice-groan', speed: 0.55, from: 3, length: 2.4, fadeIn: 0.8, fadeOut: 0.06, gain: 1, drive: 2.4, send: 0.3 },
  ...[[0.35, -0.5, 1.5, 0.6], [1.3, 0.5, 1.2, 0.7], [2.15, -0.35, 1.7, 0.8], [2.75, 0.4, 1.35, 0.9], [3.3, 0, 1.9, 1]].map(([late, pan, speed, gain], index) => ({ kind: 'clip', at: gap + late, clip: 'thunder-crack', speed, from: [0.2, 1.7][index % 2], length: 1.1, fadeIn: 0.004, fadeOut: 0.8, gain: gain * 0.85, pan, send: 0.4 })),
  { kind: 'grains', at: gap, length: 3.95, clip: 'rockslide', count: 46, lean: 0.7, grain: [0.1, 0.4], speeds: [0.5, 1.5], levels: [0.2, 0.8], reach: 7.6, send: 0.2 },
  { kind: 'noise', at: gap, length: 4, pitch: [[0, 260], [4, 3000]], q: 0.7, gain: [[0, 0.05], [3, 0.24], [4, 0.46]], send: 0.25 },
  { kind: 'noise', at: gap, length: 4, filter: 'lowpass', pitch: [[0, 90], [4, 190]], q: 0.8, drive: 2, throb: [[0, 3], [4, 12]], depth: 0.5, gain: [[0, 0.2], [4, 0.75]] },

  ...heartbeat(hush + 0.12),
  ...heartbeat(hush + 0.6, 0.85),
  ...goldRing(hush + 0.12, decide - hush - 0.13),
];

const farAway = [
  { kind: 'tone', at: after(touch), length: 2.5, bus: 'close', pitch: [[0, 47], [2.5, 41]], voices: [1, [1.5, 0.3], [3, 0.1]], throb: [[0, 1.2], [2.5, 0.8]], depth: 0.5, gain: [[0, 0], [0.9, 0.17], [2.35, 0.12], [2.5, 0]] },
  { kind: 'clip', at: after(touch) + 0.1, clip: 'ice-break', bus: 'close', speed: 0.5, length: 2.35, fadeIn: 0.5, fadeOut: 0.3, low: 150, gain: 0.26 },
  { kind: 'tone', at: after(touch), length: 2.4, bus: 'close', pitch: 3340, voices: [1, [1.52, 0.5]], gain: [[0, 0], [0.03, 0.026], [1, 0.02], [2.4, 0]] },
  { kind: 'made', at: after(touch) + 0.25, bus: 'close', send: 0.9, recipe: { choirs: [{ notes: [293.7, 440, 587.3], glide: 0.99, vowel: VOWELS.ooh, attack: 0.9, hold: 0.4, decay: 0.8, peak: 0.1 }] } },
  { kind: 'made', at: after(boom) - 0.42, bus: 'close', recipe: { noises: [{ filter: 'bandpass', from: 180, to: 3800, q: 0.7, attack: 0.38, decay: 0.03, peak: 0.42 }] } },
];

const fall = (size) => [
  { kind: 'noise', at: after(boom) + 0.5, length: land - boom - 0.45, filter: 'bandpass', pitch: [[0, 420], [1.4, 760], [2.55, 1900]], q: 0.5, throb: [[0, 14], [2.5, 31]], depth: 0.35, gain: [[0, 0], [0.8, 0.34 * size], [2.5, 0.72 * size], [2.55, 0]], send: 0.12 },
  { kind: 'noise', at: after(boom) + 0.6, length: land - boom - 0.55, filter: 'highpass', pitch: 3200, throb: [[0, 23], [2.4, 41]], depth: 0.8, gain: [[0, 0], [1, 0.05 * size], [2.4, 0.13 * size], [2.45, 0]] },
  ...[0.75, 1.2, 1.62, 2.05, 2.4].map((late, index) => ({ kind: 'noise', at: after(boom) + late, length: 0.5, pitch: [[0, 2100], [0.5, 420]], q: 1.2, pan: index % 2 ? [[0, 0.9], [0.5, 0.2]] : [[0, -0.9], [0.5, -0.2]], gain: [[0, 0], [0.12, 0.42 * size], [0.5, 0]] })),
];

const crash = (size) => [
  { kind: 'tone', at: after(land), length: 2.4, pitch: [[0, 54], [2.4, 39]], voices: [1, [2, 0.4]], drive: 2.6, gain: [[0, 0], [0.032, 1 * size], [2.4, 0]] },
  { kind: 'made', at: after(land), send: 0.45, recipe: { gain: size, drive: 2, noises: [{ filter: 'lowpass', from: 2200, to: 110, q: 0.6, attack: 0.003, decay: 1, peak: 1 }] } },
  { kind: 'clip', at: after(land) + 0.02, clip: 'thunder-roll', speed: 0.8, from: 1, length: 3, fadeIn: 0.05, fadeOut: 2.4, gain: 0.8 * size, send: 0.4 },
  { kind: 'grains', at: after(land), length: 2.3, clip: 'rockslide', count: 24, lean: 1.8, grain: [0.2, 0.6], speeds: [0.55, 1.3], levels: [0.3 * size, size], reach: 7.4, send: 0.35 },
];

const hushed = { kind: 'hush', points: [[0, 1], [after(touch) - 0.02, 1], [after(touch) + 0.03, 0], [after(boom) - 0.01, 0], [after(boom), 1]] };

export const SOLID_SCORE = {
  before: { seconds: decide, level: [[0, 0.42], [1.4, 0.34], [sky, 0.32], [sky + 1, 0.36], [pull, 0.36], [pull + 2, 0.36], [gap, 0.32], [gap + 2.4, 0.28], [hush - 0.1, 0.34], [hush, 0.8], [decide, 0.8]], layers: before },
  hit: { seconds: end - decide + 1.5, level: [[0, 0.44], [after(touch), 0.44], [after(touch) + 0.2, 0.9], [after(boom), 0.86], [after(land), 0.8], [after(end), 1]], layers: [...inkHits(), hushed, ...farAway, ...worldBreak(after(boom), 1.08), ...fall(1), ...crash(1)] },
  parry: {
    seconds: end - decide + 1.5,
    level: [[0, 0.44], [after(touch), 0.44], [after(boom), 0.8], [after(end), 0.95]],
    layers: [
      { kind: 'game', name: 'parry', at: 0, gain: 1 },
      ...inkHits(),
      hushed,
      ...farAway,
      { kind: 'made', at: 0.1, bus: 'close', send: 0.8, recipe: { choirs: [{ notes: [146.8, 220, 293.7, 370, 440, 587.3], glide: 1, vowel: VOWELS.aah, attack: 0.8, hold: 1.7, decay: 1.8, peak: 0.62 }] } },
      { kind: 'tone', at: 0.2, length: 3.6, bus: 'close', pitch: 73.4, voices: [1, [2, 0.5, 4], [3, 0.3, -4]], drive: 2, throb: [[0, 9], [3.6, 3]], gain: [[0, 0], [0.8, 0.45], [2.9, 0.4], [3.6, 0]] },
      ...worldBreak(after(boom), 0.66),
      { kind: 'made', at: after(boom), bus: 'close', send: 0.9, recipe: { bells: [{ from: 587.3, ratio: 2, index: 1.2, attack: 0.01, decay: 2.2, peak: 0.13 }, { from: 880, ratio: 2, index: 1, start: 0.08, attack: 0.01, decay: 2, peak: 0.1 }, { from: 1174.7, ratio: 2, index: 0.8, start: 0.16, attack: 0.01, decay: 2.4, peak: 0.09 }] } },
      ...fall(0.5),
      ...crash(0.5),
    ],
  },
};
