import { FALL_SHOT } from './fallShot.js';
import { GAP_SHOT } from './gapShot.js';
import { LAND_SHOT } from './landShot.js';
import { SOLID } from './solid.js';
import { aftermath, boom as worldBoom, meteorRide, pass, ringing, smallImpact, smash, strike, swallow } from './solidVoices.js';
import { endOfWorld, endOfWorldWarning } from './endOfWorld.js';
import { VOWELS, goldRing, heartbeat, inkHit, worldHum } from './voices.js';

const { sky, pull, gap, hush, decide, touch, boom, land, end } = SOLID.beats;
const hit = FALL_SHOT.impact.from;
const after = (time) => time - decide;

const strikes = Array.from({ length: 11 }, (_, index) => gap + (index + 1) / GAP_SHOT.strikes);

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
  endOfWorld(hush),
  { kind: 'clip', at: 0.1, clip: 'ice-groan', speed: 0.8, from: 1.5, length: 3.2, fadeIn: 0.9, fadeOut: 1.2, gain: [[0, 0.5], [1.9, 1.15], [3.2, 0.4]], drive: 2.4, send: 0.35 },
  { kind: 'tone', at: 0.1, length: 3, pitch: [[0, 62], [1.7, 41], [3, 47]], voices: [1, [2, 0.45, 6], [3, 0.25, -5]], drive: 2, gain: [[0, 0], [1.2, 0.6], [3, 0]] },
  { kind: 'noise', at: 0.3, length: 2.6, pitch: [[0, 260], [1.5, 1300], [2.6, 340]], q: 0.7, pan: [[0, -0.5], [2.6, 0.4]], gain: [[0, 0], [1.4, 0.3], [2.6, 0]], send: 0.35 },
  { kind: 'noise', at: 0.9, length: 1.9, filter: 'highpass', pitch: 4200, throb: [[0, 11], [1.9, 19]], depth: 0.7, gain: [[0, 0], [0.7, 0.07], [1.9, 0]], send: 0.2 },
  { kind: 'clip', at: 0.35, clip: 'lake-song', wide: 0.8, shift: 1.7, speed: 0.72, from: 0.2, length: 3.4, fadeIn: 1.3, fadeOut: 1.4, high: 200, gain: 0.62, send: 0.6 },
  { kind: 'noise', at: 0.2, length: 3.2, wide: 0.9, pitch: [[0, 900], [1.6, 3200], [3.2, 1200]], q: 0.4, gain: [[0, 0], [1.5, 0.3], [3.2, 0]], send: 0.2 },
  { kind: 'made', at: 0.7, send: 0.8, recipe: { choirs: [{ notes: [73.4, 110, 146.8], glide: 1.0, vowel: VOWELS.ooh, attack: 0.9, hold: 0.7, decay: 1.4, peak: 0.42 }] } },

  { kind: 'grains', at: sky + 0.1, length: 1.05, clip: 'ice-cracks', count: 44, lean: 0.6, grain: [0.05, 0.18], speeds: [1.8, 4.8], levels: [0.4, 1], high: 260, send: 0.3, drive: 1.5 },
  { kind: 'noise', at: sky + 0.05, length: 1.2, pitch: [[0, 1200], [1.1, 4600]], q: 0.7, throb: [[0, 15], [1.2, 64]], depth: 0.95, gain: [[0, 0.02], [0.7, 0.22], [1.12, 0.6], [1.2, 0]], send: 0.35 },
  { kind: 'clip', at: sky + 0.9, clip: 'thunder-crack', speed: 0.95, from: 0.2, length: 2.8, fadeIn: 0.004, fadeOut: 2.2, gain: 0.95, send: 0.55 },
  { kind: 'clip', at: sky + 0.9, clip: 'rocket-roar', wide: 0.85, speed: 1.1, length: 3, fadeIn: 0.01, fadeOut: 2.4, high: 260, low: [[0, 12000], [3, 1800]], gain: [[0, 1], [0.6, 0.5], [3, 0.08]], send: 0.4 },
  { kind: 'clip', at: sky + 1.6, clip: 'lake-song', wide: 0.9, shift: 1.1, speed: 0.55, length: 7.2, fadeIn: 1.6, fadeOut: 2.4, high: 160, gain: 0.8, send: 0.7 },
  { kind: 'noise', at: sky + 1.4, length: 5, wide: 0.95, pitch: [[0, 2400], [2.5, 3600], [5, 1500]], q: 0.4, throb: [[0, 0.7], [5, 2.4]], depth: 0.6, gain: [[0, 0], [1.4, 0.22], [5, 0.12]], send: 0.3 },
  { kind: 'tone', at: sky + 0.9, length: 3.4, pitch: [[0, 52], [3.4, 39]], voices: [1, [2, 0.4, 5], [3, 0.2, -5]], drive: 2.4, gain: [[0, 0], [0.06, 0.9], [1, 0.55], [3.4, 0]], send: 0.15 },
  { kind: 'made', at: sky + 1.1, send: 0.9, recipe: { choirs: [{ notes: [73.4, 146.8, 220, 293.7, 349.2], glide: 1.015, vowel: VOWELS.aah, attack: 0.7, hold: 1.4, decay: 1.8, peak: 0.55 }] } },
  worldHum({ at: sky + 1.2, length: hush - sky - 1.2, from: 49, to: 61.7, pan: -0.55, throb: [[0, 0.5], [0.45, 1.3], [0.8, 4], [1, 12]], peak: 0.62, low: [260, 1300] }),
  worldHum({ at: sky + 1.5, length: hush - sky - 1.5, from: 51.9, to: 69.3, pan: 0.55, throb: [[0, 0.4], [0.45, 1.1], [0.8, 3.4], [1, 10.5]], peak: 0.62, low: [260, 1300] }),
  ...[1.5, 2.1, 2.8, 3.5, 4.4, 5.6, 7, 8.6, 10.2].map((late, index) => ({ kind: 'game', name: index % 3 === 2 ? 'birdStartle' : 'bird', at: sky + late, gain: 1.5 - index * 0.06, pan: -0.8 + (index % 4) * 0.12, pitch: [1, 1.05, 0.97, 1.02, 0.96, 0.9, 0.78, 0.6, 0.42][index], send: 0.45 })),
  ...[1.6, 4].map((late) => ({ kind: 'game', name: 'leafGust', at: sky + late, gain: 2.1, pan: 0.65 })),
  { kind: 'noise', at: sky + 1.6, length: 8.4, pitch: [[0, 900], [5, 760], [8.4, 200]], q: 1.4, pan: 0.7, gain: [[0, 0], [1, 0.11], [5.4, 0.09], [8.4, 0]], send: 0.2 },

  { kind: 'clip', at: pull - 0.1, clip: 'ice-break', speed: 0.8, length: 5, fadeIn: 0.05, fadeOut: 2.6, gain: 0.95, drive: 1.8, send: 0.25 },
  { kind: 'clip', at: pull - 0.06, clip: 'thunder-crack', speed: 1.3, from: 1.7, length: 1.3, fadeIn: 0.003, fadeOut: 1, high: 300, gain: 0.8, pan: -0.2, send: 0.4 },
  { kind: 'clip', at: pull, clip: 'rocket-roar', wide: 0.7, speed: 0.62, length: 3.9, fadeIn: 0.4, fadeOut: 0.3, low: [[0, 900], [3.9, 3400]], gain: [[0, 0.3], [2.4, 0.42], [3.9, 0.55]], send: 0.2 },
  { kind: 'clip', at: pull + 0.8, clip: 'fire-crackle', wide: 0.95, speed: 0.85, length: 3.1, fadeIn: 1, fadeOut: 0.3, gain: [[0, 0.35], [3.1, 0.85]], drive: 4, send: 0.25 },
  { kind: 'grains', at: pull + 0.2, length: 3.2, clip: 'rockslide', count: 40, lean: 0.8, grain: [0.05, 0.2], speeds: [1.3, 2.8], levels: [0.25, 0.9], reach: 7.6, high: 900, send: 0.35 },
  { kind: 'clip', at: pull, clip: 'sea-rumble', speed: 0.85, length: 7.5, fadeIn: 2, fadeOut: 0.06, gain: [[0, 0.5], [7.4, 1.05]], drive: 1.6 },
  { kind: 'grains', at: pull + 0.15, length: 3.4, clip: 'rockslide', count: 40, lean: 0.8, grain: [0.15, 0.55], speeds: [0.42, 1.15], levels: [0.2, 0.95], reach: 7.6, send: 0.3 },
  { kind: 'noise', at: pull + 0.3, length: 3.6, pitch: [[0, 180], [2.4, 900], [3.6, 640]], q: 0.7, gain: [[0, 0], [2.4, 0.42], [3.6, 0.25]], send: 0.3 },
  { kind: 'made', at: pull + 0.2, send: 0.7, recipe: { choirs: [{ notes: [73.4, 77.8, 110, 155.6], glide: 1.06, vowel: VOWELS.ooh, attack: 1.4, hold: 1.2, decay: 1.4, peak: 0.6 }] } },
  { kind: 'rise', at: pull + 0.5, length: hush - pull - 0.5, lowest: 27.5, voices: 8, every: 3.4, center: 3.8, width: 2.2, type: 'triangle', drive: 1.6, gain: [[0, 0], [3.5, 0.08], [hush - pull - 0.5, 0.28]], send: 0.25 },

  { kind: 'clip', at: gap - 0.2, clip: 'ice-cracks', speed: 0.9, from: 2, length: 4.2, fadeIn: 0.3, fadeOut: 0.06, gain: 1, drive: 1.6, send: 0.25 },
  { kind: 'clip', at: gap, clip: 'ice-howl', speed: 0.62, from: 0.8, length: 4, fadeIn: 1, fadeOut: 0.06, gain: [[0, 0.4], [4, 0.85]], pan: [[0, -0.4], [4, 0.4]], drive: 1.5, send: 0.5 },
  { kind: 'clip', at: gap + 1.6, clip: 'ice-groan', speed: 0.55, from: 3, length: 2.4, fadeIn: 0.8, fadeOut: 0.06, gain: 1, drive: 2.4, send: 0.3 },
  ...strikes.flatMap((at, index) => strike(at, (index % 2 ? 0.45 : 0.8) * (0.45 + (0.65 * index) / strikes.length), [-0.55, 0.5, -0.2, 0.7][index % 4])),
  { kind: 'clip', at: gap, clip: 'steam-roar', wide: 0.85, speed: 0.8, length: 4, fadeIn: 1.4, fadeOut: 0.05, low: [[0, 700], [4, 5200]], gain: [[0, 0.08], [2.6, 0.24], [4, 0.6]], send: 0.2 },
  { kind: 'clip', at: gap + 0.4, clip: 'fire-crackle', wide: 0.95, speed: 1, length: 3.55, fadeIn: 1, fadeOut: 0.05, gain: [[0, 0.35], [3.55, 0.85]], drive: 4, send: 0.2 },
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
  { kind: 'clip', at: after(touch) + 0.2, clip: 'lake-song', bus: 'close', wide: 0.9, shift: 1.4, speed: 0.36, length: 2.1, fadeIn: 0.8, fadeOut: 0.6, high: 120, gain: 0.17, send: 0.7 },
  ...swallow(after(boom) - 0.075, 0.95, 0.6),
];

const fall = (size, heat) => [
  ...pass(after(18.86), -1, 0.9 * size),
  ...pass(after(19.35), 1, 0.45 * size),
  ...pass(after(19.8), -1, 0.4 * size),
  ...meteorRide({ from: after(boom) + 0.7, length: hit - boom - 0.72, size, heat }),
  ...pass(after(20.42), 1, 0.8 * size),
  ...pass(after(20.86), -1, size),
  { kind: 'made', at: after(20.84), send: 0.3, recipe: { gain: 0.6 * size, noises: [{ filter: 'lowpass', from: 420, to: 110, q: 0.6, attack: 0.05, decay: 0.4, peak: 0.9 }] } },
];

const meteors = LAND_SHOT.meteors.list.flatMap(([x, , late, size]) => smallImpact(after(land) + late, Math.max(-0.85, Math.min(0.85, x / 21)), size * 1.6));

const breath = { kind: 'hush', points: [[0, 1], [after(touch) - 0.02, 1], [after(touch) + 0.03, 0], [after(boom) - 0.01, 0], [after(boom), 1], [after(hit) - 0.02, 1], [after(hit), 0], [after(land) - 0.004, 0], [after(land), 1]] };

export const SOLID_SCORE = {
  warning: endOfWorldWarning(hush, 0.5),
  before: { seconds: decide, level: [[0, 0.5], [1.4, 0.42], [sky, 0.36], [sky + 0.85, 0.36], [sky + 0.95, 0.52], [sky + 2, 0.36], [pull - 0.1, 0.36], [pull, 0.48], [pull + 1.4, 0.36], [gap, 0.34], [gap + 2.4, 0.3], [hush - 0.1, 0.35], [hush, 0.8], [decide, 0.8]], layers: before },
  hit: {
    seconds: end - decide + 1.5,
    level: [[0, 0.44], [after(touch), 0.44], [after(touch) + 0.2, 0.85], [after(boom) - 0.01, 0.85], [after(boom), 0.8], [after(boom) + 0.7, 0.5], [after(20.2), 0.5], [after(hit), 0.72], [after(land) - 0.01, 0.85], [after(land) + 0.3, 0.85], [after(land) + 0.8, 0.62], [after(end), 0.8]],
    layers: [
      { kind: 'veil', points: [[0, 20000], [after(land), 20000], [after(land) + 0.05, 1500], [after(land) + 0.9, 1900], [after(land) + 2.4, 18000]] },
      ...inkHits(), breath, ...farAway, ...worldBoom(after(boom)), ...fall(1, 1),
      { kind: 'made', at: after(hit) + 0.012, bus: 'close', send: 0.25, recipe: { noises: [{ filter: 'highpass', from: 4800, attack: 0.001, decay: 0.03, peak: 0.3 }, { filter: 'bandpass', from: 2400, to: 900, q: 1.2, attack: 0.001, decay: 0.04, peak: 0.26 }] } },
      ...smash(after(land)), ...aftermath(after(land)), ...meteors, ...ringing(after(land)),
    ],
  },
  parry: {
    seconds: end - decide + 1.5,
    level: [[0, 0.44], [after(touch), 0.44], [after(boom) - 0.01, 0.6], [after(boom), 0.74], [after(boom) + 0.7, 0.5], [after(hit), 0.6], [after(land) - 0.01, 0.8], [after(land) + 0.8, 0.62], [after(end), 0.8]],
    layers: [
      { kind: 'game', name: 'parry', at: 0, gain: 1 },
      ...inkHits(),
      breath,
      ...farAway,
      { kind: 'made', at: 0.1, bus: 'close', send: 0.8, recipe: { choirs: [{ notes: [146.8, 220, 293.7, 370, 440, 587.3], glide: 1, vowel: VOWELS.aah, attack: 0.8, hold: 1.7, decay: 1.8, peak: 0.62 }] } },
      { kind: 'tone', at: 0.2, length: 3.6, bus: 'close', pitch: 73.4, voices: [1, [2, 0.5, 4], [3, 0.3, -4]], drive: 2, throb: [[0, 9], [3.6, 3]], gain: [[0, 0], [0.8, 0.45], [2.9, 0.4], [3.6, 0]] },
      ...worldBoom(after(boom), 0.62),
      { kind: 'made', at: after(boom), bus: 'close', send: 0.9, recipe: { bells: [{ from: 587.3, ratio: 2, index: 1.2, attack: 0.01, decay: 2.2, peak: 0.13 }, { from: 880, ratio: 2, index: 1, start: 0.08, attack: 0.01, decay: 2, peak: 0.1 }, { from: 1174.7, ratio: 2, index: 0.8, start: 0.16, attack: 0.01, decay: 2.4, peak: 0.09 }] } },
      ...fall(0.6, 0.25),
      ...smash(after(land), 0.5),
      ...aftermath(after(land), 0.5),
      { kind: 'made', at: after(land) + 0.02, bus: 'close', send: 0.9, recipe: { bells: [{ from: 293.7, ratio: 2, index: 1.1, attack: 0.012, decay: 1.8, peak: 0.12 }, { from: 440, ratio: 2, index: 0.9, start: 0.07, attack: 0.012, decay: 1.8, peak: 0.09 }, { from: 880, ratio: 2, index: 0.7, start: 0.14, attack: 0.012, decay: 2, peak: 0.07 }] } },
    ],
  },
};
