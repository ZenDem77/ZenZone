import { FLAT } from './flat.js';
import { endOfWorld, endOfWorldWarning } from './endOfWorld.js';
import { VOWELS, goldRing, heartbeat, inkHit, worldBreak, worldHum } from './voices.js';

const { away, card, rip, turn, close, hush, decide, light, boom, land, end } = FLAT.beats;
const after = (time) => time - decide;

const inkHits = () => {
  let at = 0;
  return FLAT.ink.flatMap(({ hold, hit }, index) => {
    const start = at;
    at += hold;
    return inkHit(start, index, Boolean(hit));
  });
};

const before = [
  { kind: 'hush', points: [[0, 1], [hush - 0.07, 1], [hush, 0], [decide, 0]] },
  { kind: 'game', name: 'ultimateFreeze', at: 0, gain: 0.9, send: 0.4 },
  endOfWorld(hush),
  { kind: 'tone', at: 0, length: away + 0.5, pitch: [[0, 44], [away, 52]], voices: [1, [2, 0.5, 6], [3, 0.3, -4]], drive: 2, gain: [[0, 0], [0.5, 0.5], [away + 0.5, 0]], send: 0.2 },
  { kind: 'made', at: 0.1, send: 0.6, recipe: { choirs: [{ notes: [73.4, 110, 155.6], glide: 0.97, vowel: VOWELS.ooh, attack: 0.5, hold: 0.8, decay: 1.4, peak: 0.55 }] } },
  { kind: 'clip', at: 0.05, clip: 'ice-swell', speed: 0.42, length: 2.6, fadeIn: 0.3, fadeOut: 1.4, gain: 0.55, send: 0.4 },
  { kind: 'noise', at: away - 0.1, length: 1.7, pitch: [[0, 2600], [0.5, 1200], [1.7, 160]], q: 0.8, gain: [[0, 0], [0.12, 0.55], [0.7, 0.32], [1.7, 0]], send: 0.45 },
  { kind: 'tone', at: away - 0.05, length: 1.8, pitch: [[0, 66], [1.8, 38]], voices: [1, [2, 0.35]], drive: 1.8, gain: [[0, 0], [0.4, 0.62], [1.8, 0]] },
  { kind: 'made', at: card - 0.25, send: 0.3, recipe: { noises: [{ filter: 'bandpass', from: 700, to: 2600, q: 0.9, attack: 0.2, decay: 0.22, peak: 0.4 }, { filter: 'highpass', from: 3600, start: 0.24, attack: 0.002, decay: 0.05, peak: 0.24 }] } },
  { kind: 'made', at: card + 0.05, send: 0.8, recipe: { bells: [{ from: 311, ratio: 1.41, index: 1.4, attack: 0.02, decay: 1.6, peak: 0.1 }, { from: 466, ratio: 1.41, index: 1, start: 0.35, attack: 0.02, decay: 1.4, peak: 0.07 }] } },
  { kind: 'clip', at: rip - 0.25, clip: 'ice-groan', speed: 1.35, from: 2, length: 2.1, fadeIn: 0.4, fadeOut: 0.6, gain: [[0, 0.5], [1.4, 1], [2.1, 0.6]], drive: 2, send: 0.3 },
  { kind: 'grains', at: rip, length: 1.35, clip: 'ice-cracks', count: 46, lean: 0.62, grain: [0.04, 0.15], speeds: [2.2, 5.5], levels: [0.4, 1], high: 300, send: 0.16, drive: 1.5 },
  { kind: 'noise', at: rip, length: 1.45, pitch: [[0, 1500], [1.35, 4200]], q: 0.7, throb: [[0, 17], [1, 38], [1.45, 70]], depth: 0.95, gain: [[0, 0.02], [0.8, 0.24], [1.36, 0.62], [1.45, 0]], pan: [[0, -0.15], [1.4, 0.15]], send: 0.2 },
  { kind: 'clip', at: turn - 0.06, clip: 'thunder-crack', speed: 1.1, from: 0.2, length: 1.8, fadeIn: 0.004, fadeOut: 1.4, gain: 0.8, send: 0.5 },
  { kind: 'tone', at: turn - 0.05, length: 2, pitch: [[0, 58], [2, 44]], voices: [1, [2, 0.4]], drive: 2.2, gain: [[0, 0], [0.05, 0.75], [2, 0]] },
  { kind: 'noise', at: turn + 0.05, length: 1.2, pitch: [[0, 400], [0.5, 1700], [1.2, 500]], q: 0.8, pan: [[0, -0.2], [1.2, -0.8]], gain: [[0, 0], [0.4, 0.34], [1.2, 0]], send: 0.3 },
  { kind: 'noise', at: turn + 0.2, length: 1.2, pitch: [[0, 340], [0.5, 1500], [1.2, 420]], q: 0.8, pan: [[0, 0.2], [1.2, 0.8]], gain: [[0, 0], [0.4, 0.34], [1.2, 0]], send: 0.3 },
  { kind: 'made', at: turn + 0.35, send: 0.8, recipe: { choirs: [{ notes: [146.8, 220, 293.7, 440], glide: 1.02, vowel: VOWELS.aah, attack: 0.5, hold: 0.7, decay: 1.1, peak: 0.34 }] } },
  worldHum({ at: turn + 0.3, length: hush - turn - 0.3, from: 55, to: 62, pan: -0.5, throb: [[0, 0.7], [0.5, 2], [1, 11]], peak: 0.62 }),
  worldHum({ at: turn + 0.4, length: hush - turn - 0.4, from: 58.4, to: 69.5, pan: 0.5, throb: [[0, 0.6], [0.5, 1.7], [1, 9.4]], peak: 0.62 }),
  ...[0.7, 1.15, 1.7, 2.3, 2.95].map((late, index) => ({ kind: 'game', name: 'bird', at: turn + late, gain: 1.6, pan: -0.7 + index * 0.08, pitch: [1, 1.04, 0.94, 0.76, 0.52][index], send: 0.3 })),
  { kind: 'game', name: 'leafGust', at: turn + 0.6, gain: 2.2, pan: 0.6 },
  { kind: 'noise', at: turn + 0.6, length: 3, filter: 'bandpass', pitch: [[0, 900], [1.6, 760], [3, 260]], q: 1.4, pan: 0.65, gain: [[0, 0], [0.7, 0.12], [1.8, 0.1], [3, 0]] },
  { kind: 'rise', at: close, length: hush - close, lowest: 27.5, voices: 7, every: 2.6, center: 3.6, width: 2.1, type: 'triangle', drive: 1.6, gain: [[0, 0], [1.2, 0.09], [hush - close, 0.26]], send: 0.2 },
  { kind: 'clip', at: close, clip: 'sea-rumble', speed: 1.1, length: 2.6, fadeIn: 1, fadeOut: 0.05, gain: 0.85, drive: 1.5 },
  { kind: 'clip', at: close + 0.4, clip: 'ice-howl', speed: 0.7, from: 1.2, length: 2.1, fadeIn: 1.2, fadeOut: 0.05, gain: 0.5, send: 0.4 },
  { kind: 'clip', at: close + 0.75, clip: 'thunder-crack', speed: 1.4, from: 0.2, length: 1.2, fadeIn: 0.004, fadeOut: 0.8, gain: 0.55, pan: -0.4, send: 0.4 },
  { kind: 'clip', at: close + 1.55, clip: 'thunder-crack', speed: 1.7, from: 1.7, length: 0.9, fadeIn: 0.004, fadeOut: 0.6, gain: 0.7, pan: 0.45, send: 0.4 },
  { kind: 'grains', at: close + 0.5, length: 2, clip: 'rockslide', count: 24, lean: 0.55, grain: [0.12, 0.4], speeds: [0.5, 1.2], levels: [0.2, 0.9], reach: 7.6, send: 0.2 },
  { kind: 'noise', at: close + 0.6, length: 1.9, pitch: [[0, 300], [1.9, 2600]], q: 0.7, gain: [[0, 0], [1.9, 0.4]], send: 0.2 },
  ...heartbeat(hush + 0.1),
  ...heartbeat(hush + 0.45, 0.8),
  ...goldRing(hush + 0.02, decide - hush - 0.03),
];

const silence = { kind: 'made', at: after(light) - 0.12, bus: 'close', recipe: { noises: [{ filter: 'bandpass', from: 500, to: 5200, q: 0.8, attack: 0.11, decay: 0.015, peak: 0.4 }] } };
const ringing = { kind: 'tone', at: after(light), length: 1.6, bus: 'close', pitch: 3340, voices: [1, [1.52, 0.5]], gain: [[0, 0], [0.03, 0.035], [0.5, 0.028], [1.6, 0]] };

const crash = (size) => [
  { kind: 'tone', at: after(land), length: 1.8, pitch: [[0, 56], [1.8, 42]], voices: [1, [2, 0.4]], drive: 2.4, gain: [[0, 0], [0.032, 0.9 * size], [1.8, 0]] },
  { kind: 'made', at: after(land), send: 0.4, recipe: { gain: size, drive: 2, noises: [{ filter: 'lowpass', from: 1800, to: 120, q: 0.6, attack: 0.003, decay: 0.8, peak: 0.9 }] } },
  { kind: 'grains', at: after(land), length: 1.9, clip: 'rockslide', count: 18, lean: 1.7, grain: [0.2, 0.6], speeds: [0.6, 1.3], levels: [0.3 * size, size], reach: 7.4, send: 0.3 },
];

export const FLAT_SCORE = {
  warning: endOfWorldWarning(hush, 0.5),
  before: { seconds: decide, level: [[0, 0.5], [card, 0.46], [rip, 0.3], [turn, 0.32], [turn + 0.4, 0.4], [close, 0.42], [hush - 0.1, 0.5], [hush, 0.8], [decide, 0.8]], layers: before },
  hit: {
    seconds: end - decide + 1.5,
    level: [[0, 0.44], [after(light), 0.44], [after(boom) - 0.1, 0.86], [after(land), 0.8], [after(end), 0.95]],
    layers: [...inkHits(), { kind: 'hush', points: [[0, 1], [after(light) - 0.02, 1], [after(light) + 0.02, 0], [after(boom) - 0.01, 0], [after(boom), 1]] }, silence, ringing, ...worldBreak(after(boom)), ...crash(1)],
  },
  parry: {
    seconds: end - decide + 1.5,
    level: [[0, 0.44], [after(light), 0.5], [after(boom) - 0.1, 0.82], [after(end), 0.9]],
    layers: [
      { kind: 'game', name: 'parry', at: 0, gain: 1 },
      ...inkHits(),
      { kind: 'made', at: 0.1, bus: 'close', send: 0.8, recipe: { choirs: [{ notes: [146.8, 220, 293.7, 370, 440, 587.3], glide: 1, vowel: VOWELS.aah, attack: 0.5, hold: 1, decay: 1.6, peak: 0.6 }] } },
      { kind: 'tone', at: 0.2, length: 2.4, bus: 'close', pitch: [[0, 73.4], [2.4, 73.4]], voices: [1, [2, 0.5, 4], [3, 0.3, -4]], drive: 2, throb: [[0, 9], [2.4, 3]], gain: [[0, 0], [0.8, 0.5], [2.4, 0]] },
      ...worldBreak(after(boom), 0.62),
      { kind: 'made', at: after(boom), bus: 'close', send: 0.9, recipe: { bells: [{ from: 587.3, ratio: 2, index: 1.2, attack: 0.01, decay: 1.8, peak: 0.13 }, { from: 880, ratio: 2, index: 1, start: 0.08, attack: 0.01, decay: 1.6, peak: 0.1 }, { from: 1174.7, ratio: 2, index: 0.8, start: 0.16, attack: 0.01, decay: 2, peak: 0.09 }] } },
      ...crash(0.5),
    ],
  },
};
