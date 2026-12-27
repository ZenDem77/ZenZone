import { SCORE } from '../worldEnd/score.js';
import { heartbeat } from '../worldEnd/voices.js';
import { AGONY_TIMES } from './agony.js';

const VOICE = 'assets/audio/reaper';
const OWN = 'assets/audio/moonless';
const COMBAT = 'assets/audio/combat';

const files = {
  ...Object.fromEntries(['scream-1', 'scream-2', 'wild-1', 'wild-2', 'laugh-1', 'laugh-2', 'gasp', 'growl-1'].map((name) => [name, `${VOICE}/${name}.wav`])),
  ...Object.fromEntries(['fall-1', 'fall-2', 'fall-3', 'drop', 'cloth-1', 'cloth-2', 'strike', 'thunder'].map((name) => [name, `${OWN}/${name}.wav`])),
  wind: 'assets/audio/ending/wind.wav',
  slash: `${COMBAT}/blade/slash-1.wav`,
  sweep: `${COMBAT}/blade/sweep-1.wav`,
  ring: `${COMBAT}/blade/ring.wav`,
  grind: `${COMBAT}/stone/grind.wav`,
  rise: `${COMBAT}/air/rise.wav`,
  boom: `${COMBAT}/blast/boom.wav`,
};

const breath = (at, length, level, open) => ({ kind: 'noise', bus: 'close', at, length, pitch: open ? [[0, 900], [length, 2100]] : [[0, 1900], [length, 700]], q: 1.4, gain: [[0, 0], [length * 0.45, level], [length, 0]], send: 0.08 });

const theDark = ({ snap }) => [
  { kind: 'tone', at: 0, length: snap, pitch: [[0, 41], [snap, 46]], voices: [1, [1.5, 0.3, 5], [2, 0.2, -6]], gain: [[0, 0], [snap * 0.3, 0.2], [snap * 0.92, 0.3], [snap, 0]], throb: 1.7, depth: 0.4 },
  { kind: 'clip', at: 0, clip: 'cloth-1', bus: 'close', speed: 0.8, gain: 0.3, send: 0.15 },
  ...(snap > 0.6 ? [...heartbeat(0.34, 0.95), breath(0.52, 0.42, 0.16, true)] : heartbeat(0.05, 0.8)),
];

const itOpens = ({ snap, red }) => [
  { kind: 'made', bus: 'close', at: snap, send: 0.3, recipe: { noises: [{ filter: 'lowpass', from: 2400, to: 260, q: 2, attack: 0.002, decay: 0.09, peak: 0.6 }, { filter: 'highpass', from: 5200, attack: 0.001, decay: 0.03, peak: 0.3 }] } },
  { kind: 'clip', at: snap, clip: 'fall-2', bus: 'close', speed: 1.7, length: 0.2, fadeOut: 0.1, gain: 0.6, send: 0.2 },
  { kind: 'tone', at: snap, length: 0.4, pitch: [[0, 62], [0.4, 44]], voices: [1, [2, 0.3]], drive: 1.6, gain: [[0, 0], [0.03, 0.5], [0.4, 0]] },
  { kind: 'clip', at: snap + 0.06, clip: 'grind', speed: 0.9, length: red - snap - 0.1, fadeIn: (red - snap) * 0.6, fadeOut: 0.03, high: 260, gain: 0.55, pan: [[0, 0.7], [red - snap, 0.05]], send: 0.3 },
  { kind: 'tone', at: snap + 0.05, length: red - snap - 0.07, type: 'triangle', pitch: [[0, 392], [red - snap - 0.07, 1108]], voices: [1, [1.06, 0.7, 6]], gain: [[0, 0], [(red - snap) * 0.85, 0.09], [red - snap - 0.07, 0]], send: 0.4 },
];

const itGoesIn = ({ red }, end) => [
  { kind: 'clip', at: red, clip: 'slash', bus: 'close', speed: 0.62, gain: 1, drive: 1.5, send: 0.2 },
  { kind: 'clip', at: red + 0.01, clip: 'fall-1', bus: 'close', speed: 0.72, gain: 1.1, drive: 1.3, send: 0.25 },
  { kind: 'clip', at: red + 0.13, clip: 'fall-3', bus: 'close', speed: 0.95, gain: 0.6, pan: 0.3, send: 0.2 },
  { kind: 'clip', at: red, clip: 'boom', speed: 0.7, gain: 0.9, send: 0.3 },
  { kind: 'tone', at: red, length: 1.1, bus: 'close', pitch: [[0, 58], [1.1, 36]], voices: [1, [1.5, 0.4, 6], [2, 0.3, -5]], drive: 2, gain: [[0, 0], [0.032, 0.85], [0.35, 0.45], [1.1, 0]] },
  { kind: 'clip', at: red + 0.05, clip: 'scream-1', bus: 'close', speed: 0.97, length: Math.min(1.1, end - red + 0.1), fadeOut: 0.3, high: 140, gain: [[0, 1], [0.4, 0.85], [1.1, 0.2]], drive: 1.3, send: 0.35 },
];

const heLaughs = (at, size, speed = 1.08) => [
  { kind: 'clip', at, clip: 'wild-1', bus: 'close', speed, length: 3, fadeIn: 0.12, fadeOut: 1.1, high: 150, gain: [[0, 0.75 * size], [0.7, 0.95 * size], [1.5, 0.5 * size], [3, 0]], pan: [[0, 0], [1.4, -0.15]], drive: 1.2, send: 0.3 },
  { kind: 'clip', at: at + 0.04, clip: 'wild-1', speed: speed * 0.94, length: 3, fadeIn: 0.12, fadeOut: 1.4, high: 220, low: [[0, 5200], [1.4, 900]], gain: [[0, 0], [0.8, 0.4 * size], [2, 0.32 * size], [3, 0]], pan: 0.4, send: 0.9 },
];

const theInk = [2.6, 2.69, 2.77].flatMap((at, index) => [
  { kind: 'made', at, send: 0.15, pan: [0, -0.4, 0.4][index], recipe: { drive: 1.6, noises: [{ filter: 'bandpass', from: 3400 - index * 500, to: 600, q: 0.6, attack: 0.001, decay: 0.09, peak: 0.95 }], bells: [{ from: 233 * 1.12 ** index, ratio: 1.73, index: 2.4, attack: 0.001, decay: 0.2, peak: 0.13 }] } },
  { kind: 'clip', at, clip: 'strike', speed: 1.5 + index * 0.2, from: 0.01, length: 0.09, fadeOut: 0.05, gain: 0.5, high: 500 },
]);

const theFlight = ({ flight, world }) => {
  const length = world - flight + 0.5;
  const passes = [0.32, 0.56, 0.79].map((share) => flight + (world - flight) * share);
  return [
    { kind: 'clip', at: flight - 0.12, clip: 'wind', wide: 0.9, shift: 4.3, from: 2, speed: 1.35, length, fadeIn: 0.3, fadeOut: 0.6, high: 170, low: [[0, 900], [length * 0.4, 6200], [length, 500]], gain: [[0, 0.3], [length * 0.45, 1.05], [length * 0.8, 0.7], [length, 0]], send: 0.2 },
    { kind: 'clip', at: flight - 0.05, clip: 'rise', speed: 0.75, gain: 0.8, send: 0.35 },
    { kind: 'noise', at: flight, length, wide: 0.8, pitch: [[0, 500], [length * 0.5, 2600], [length, 180]], q: 0.7, gain: [[0, 0], [length * 0.4, 0.3], [length, 0]] },
    { kind: 'tone', at: flight, length, pitch: [[0, 38], [length * 0.6, 88], [length, 49]], voices: [1, [1.5, 0.4, 7], [2, 0.35, -6]], drive: 1.7, gain: [[0, 0], [length * 0.4, 0.5], [length, 0]] },
    ...passes.flatMap((at, index) => [
      { kind: 'noise', at: at - 0.1, length: 0.42, wide: 0.95, pitch: [[0, 700], [0.12, 4200], [0.42, 300]], q: 0.5, gain: [[0, 0], [0.12, 0.62 - index * 0.13], [0.42, 0]], send: 0.25 },
      { kind: 'tone', at: at - 0.04, length: 0.5, pitch: [[0, 64], [0.5, 40]], gain: [[0, 0], [0.05, 0.4], [0.5, 0]] },
    ]),
  ];
};

const theWorld = ({ spread, blink, shut, open }) => [
  { kind: 'tone', at: spread - 0.05, length: blink - spread + 0.5, pitch: [[0, 34.6], [1.4, 36.7]], voices: [1, [2, 0.5, 4], [3, 0.2, -5]], gain: [[0, 0], [0.8, 0.42], [1.3, 0.5], [blink - spread + 0.5, 0]], throb: 0.8, depth: 0.5 },
  { kind: 'clip', at: spread, clip: 'grind', wide: 0.8, shift: 0.2, speed: 0.34, length: blink - spread, fadeIn: 0.5, fadeOut: 0.3, low: 900, gain: 0.5, send: 0.7 },
  ...heartbeat(spread + 0.12, 0.6),
  ...heartbeat(blink - 0.36, 1),
  { kind: 'clip', at: spread + 0.42, clip: 'laugh-2', speed: 0.86, length: 1.1, fadeIn: 0.1, fadeOut: 0.5, low: 1500, high: 260, gain: 0.4, send: 1 },
  { kind: 'clip', at: blink + 0.3, clip: 'thunder', wide: 0.9, speed: 0.6, length: 1.3, fadeIn: 0.08, fadeOut: 0.9, gain: 1, drive: 1.4, send: 0.4 },
  { kind: 'noise', at: blink, length: shut - blink + 0.3, wide: 0.9, filter: 'lowpass', pitch: [[0, 200], [0.6, 1400], [shut - blink + 0.3, 120]], q: 0.8, gain: [[0, 0], [0.55, 0.7], [shut - blink + 0.3, 0]], send: 0.3 },
  { kind: 'clip', at: open - 0.02, clip: 'gasp', bus: 'close', speed: 1.05, length: 0.4, fadeOut: 0.15, gain: 0.5 },
];

const heIsBack = ({ land, seconds }, voice) => [
  { kind: 'clip', at: land, clip: 'fall-1', bus: 'close', speed: 0.62, gain: 1.1, drive: 1.3, send: 0.2 },
  { kind: 'clip', at: land, clip: 'boom', speed: 0.66, gain: 1, send: 0.3 },
  { kind: 'tone', at: land, length: 1.2, bus: 'close', pitch: [[0, 55], [1.2, 34]], voices: [1, [2, 0.3]], drive: 1.9, gain: [[0, 0], [0.032, 0.8], [0.4, 0.35], [1.2, 0]] },
  { kind: 'clip', at: land + 0.12, clip: voice, bus: 'close', speed: 1.14, length: seconds - land + 1.1, fadeIn: 0.04, fadeOut: 0.6, high: 150, gain: 0.95, drive: 1.2, send: 0.2 },
];

const { full, quick } = AGONY_TIMES;

export const AGONY_SCORE = {
  settings: { ...SCORE, seed: 7331, reverb: { ...SCORE.reverb, seconds: 3.6, level: 0.4 } },
  files,
  release: { at: full.open, up: 0.7, broken: 0.05 },
  scene: {
    seconds: full.seconds + 1.6,
    level: [[0, 0.55], [full.snap - 0.05, 0.5], [full.snap - 0.02, 0.12], [full.snap, 0.6], [full.red - 0.05, 0.6], [full.red - 0.03, 0.04], [full.red - 0.002, 0.04], [full.red, 0.62], [full.flight, 0.6], [full.world, 0.55], [full.spread, 0.5], [full.blink, 0.6], [full.land - 0.02, 0.5], [full.land - 0.004, 0.06], [full.land, 0.62], [full.seconds, 0.55], [full.seconds + 1.6, 0]],
    layers: [...theDark(full), ...itOpens(full), ...itGoesIn(full, full.ink), ...heLaughs(full.red + 0.52, 1), ...theInk, ...theFlight(full), ...theWorld(full), ...heIsBack(full, 'laugh-1')],
  },
};

export const AGONY_SHORT_SCORE = {
  settings: { ...SCORE, seed: 7332, reverb: { ...SCORE.reverb, seconds: 2.6, level: 0.34 } },
  files,
  release: { at: quick.open, up: 0.6, broken: 0.05 },
  scene: {
    seconds: quick.seconds + 1.4,
    level: [[0, 0.55], [quick.red - 0.03, 0.55], [quick.red - 0.015, 0.05], [quick.red - 0.002, 0.05], [quick.red, 0.6], [quick.land - 0.004, 0.45], [quick.land, 0.6], [quick.seconds + 1.4, 0]],
    layers: [...theDark(quick), ...itOpens(quick), ...itGoesIn(quick, quick.flight), ...heLaughs(quick.red + 0.32, 0.9, 1.2), ...theFlight(quick), ...heIsBack(quick, 'laugh-1')],
  },
};
