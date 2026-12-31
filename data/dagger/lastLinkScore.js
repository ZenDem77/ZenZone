import { SCORE } from '../worldEnd/score.js';
import { LAST_LINK_SCRIPT } from './solid.js';

const { loose, stand, tight, volley, land, again, pull, shatter, end } = LAST_LINK_SCRIPT.beats;
const OWN = 'assets/audio/dagger';
const STORM = 'assets/audio/moonless';
const COMBAT = 'assets/audio/combat';
const COUNT = 12;
const TAIL = 1.6;
const seconds = end + TAIL;
const quiet = volley.at(-1) + 0.1;

const files = {
  ...Object.fromEntries(['slam-1', 'slam-2', 'slam-3', 'rattle-1', 'rattle-2', 'rattle-3', 'clink-1', 'clink-3', 'tight', 'arc-1', 'arc-2', 'arc-3', 'arc-long'].map((name) => [name, `${OWN}/${name}.wav`])),
  ...Object.fromEntries(['cloth-1', 'cloth-2', 'strike', 'bolt', 'thunder'].map((name) => [name, `${STORM}/${name}.wav`])),
  crack: 'assets/audio/worldEnd/thunder-crack.wav',
  wind: 'assets/audio/ending/wind.wav',
  slice: `${COMBAT}/blade/slice-1.wav`,
  ring: `${COMBAT}/blade/ring.wav`,
  boom: `${COMBAT}/blast/boom.wav`,
  torn: `${COMBAT}/metal/break-1.wav`,
  'glass-1': `${COMBAT}/ice/shatter-1.wav`,
  'glass-2': `${COMBAT}/ice/shatter-2.wav`,
  'glass-3': `${COMBAT}/ice/shatter-3.wav`,
  'tinkle-1': `${COMBAT}/ice/tinkle-1.wav`,
  'tinkle-2': `${COMBAT}/ice/tinkle-2.wav`,
};

const side = (index) => Math.sin(index * 2.4) * 0.75;
const pick = (names, index) => names[index % names.length];

const theDomain = [
  { kind: 'tone', at: 0, length: quiet, pitch: [[0, 41.2], [stand[1], 41.2], [quiet, 46.2]], voices: [1, [1.5, 0.28, 5], [2, 0.24, -6]], gain: [[0, 0], [0.35, 0.2], [stand[1], 0.26], [quiet - 0.05, 0.3], [quiet, 0]], throb: 0.8, depth: 0.35, send: 0.2 },
  { kind: 'clip', at: 0, clip: 'wind', wide: 0.8, shift: 3.1, from: 2.4, speed: 0.6, length: 2.3, fadeIn: 0.25, fadeOut: 0.7, low: 900, gain: 0.32, send: 0.35 },
  { kind: 'clip', at: 0.02, clip: 'cloth-1', bus: 'close', speed: 0.7, gain: 0.3, send: 0.2 },
];

const chainFalls = Array.from({ length: COUNT / 2 }, (_, index) => {
  const at = loose[0] + ((loose[1] - loose[0]) * index) / (COUNT / 2);
  const level = 1 - index * 0.07;
  return [
    { kind: 'clip', at, clip: pick(['slam-1', 'slam-2', 'slam-3'], index), speed: 0.72 + (index % 3) * 0.07, length: 0.5, fadeOut: 0.2, gain: 0.62 * level, pan: side(index), send: 0.45 },
    { kind: 'clip', at: at + 0.1, clip: pick(['rattle-2', 'rattle-3', 'rattle-1'], index), speed: 0.62 + (index % 2) * 0.1, length: 0.72, fadeIn: 0.05, fadeOut: 0.35, low: 3600, gain: 0.46 * level, pan: side(index), send: 0.6 },
  ];
}).flat();

const shadowsRise = Array.from({ length: COUNT / 2 }, (_, index) => {
  const at = stand[0] + ((stand[1] - stand[0] - 0.2) * index) / (COUNT / 2);
  return [
    { kind: 'clip', at, clip: pick(['cloth-2', 'cloth-1'], index), speed: 0.5 + index * 0.03, length: 0.42, fadeIn: 0.06, fadeOut: 0.16, low: 2200, gain: 0.42 + index * 0.05, pan: side(index + 2), send: 0.55 },
    { kind: 'noise', at, length: 0.36, filter: 'bandpass', pitch: [[0, 240], [0.36, 900 + index * 130]], q: 1.6, gain: [[0, 0], [0.2, 0.1 + index * 0.02], [0.36, 0]], pan: side(index + 2), send: 0.4 },
  ];
}).flat();

const itTightens = [
  { kind: 'clip', at: tight[0], clip: 'rattle-1', bus: 'close', speed: 1.35, length: 0.22, fadeOut: 0.05, gain: 0.7, pan: -0.3, send: 0.2 },
  { kind: 'clip', at: tight[0] + 0.05, clip: 'rattle-3', bus: 'close', speed: 1.2, length: 0.2, fadeOut: 0.05, gain: 0.6, pan: 0.35, send: 0.2 },
  { kind: 'clip', at: tight[1] - 0.03, clip: 'slam-2', bus: 'close', speed: 0.76, length: 0.5, fadeOut: 0.3, gain: 1, drive: 1.2, send: 0.25 },
  { kind: 'clip', at: tight[1], clip: 'tight', bus: 'close', speed: 0.72, length: quiet - tight[1], fadeIn: 0.05, fadeOut: 0.03, gain: [[0, 0.5], [0.4, 0.55], [quiet - tight[1], 0.9]], send: 0.2 },
];

const risen = tight[1] + 0.04;
const long = quiet - risen;
const itCrawls = [
  { kind: 'clip', at: risen, clip: 'arc-long', wide: 0.6, speed: 0.92, length: long, fadeIn: 0.25, fadeOut: 0.02, high: 500, gain: [[0, 0.1], [long * 0.6, 0.4], [long, 0.8]], send: 0.2 },
  { kind: 'tone', at: risen, length: long, type: 'triangle', pitch: [[0, 329.6], [long, 1318.5]], voices: [1, [1.5, 0.4, 7], [2.01, 0.3, -6]], gain: [[0, 0], [long * 0.85, 0.12], [long - 0.015, 0.16], [long, 0]], throb: [[0, 9], [long, 34]], depth: 0.6, send: 0.45 },
  { kind: 'tone', at: risen, length: long, type: 'sawtooth', pitch: [[0, 82.4], [long, 164.8]], voices: [1, [1.01, 0.8]], low: [[0, 260], [long, 1900]], gain: [[0, 0], [long * 0.5, 0.1], [long * 0.95, 0.26], [long, 0]], throb: [[0, 12], [long, 41]], depth: 0.75, drive: 1.6 },
  ...[0.12, 0.3, 0.44, 0.56, 0.66, 0.74, 0.81].map((at, index) => ({ kind: 'clip', at: risen + at * long, clip: pick(['arc-1', 'arc-2', 'arc-3'], index), bus: 'close', speed: 1.1 + index * 0.06, length: 0.07, fadeOut: 0.03, gain: 0.3 + index * 0.08, pan: side(index), send: 0.3 })),
];

const shadowsStrike = volley.map((at, index) => {
  const share = index / (volley.length - 1);
  return [
    { kind: 'clip', at, clip: 'slice', bus: 'close', speed: 0.85 + share * 0.75, length: 0.2, fadeOut: 0.1, gain: 0.62 + share * 0.4, pan: side(index) * 0.8, send: 0.25 },
    { kind: 'clip', at, clip: pick(['arc-1', 'arc-2', 'arc-3'], index), bus: 'close', speed: 0.9 + share * 0.5, length: 0.15, fadeOut: 0.07, gain: 0.55 + share * 0.4, pan: side(index) * 0.8, send: 0.3 },
    { kind: 'clip', at: Math.max(0, at - 0.03), clip: pick(['cloth-2', 'cloth-1'], index), speed: 1.2 + share * 0.5, length: 0.14, fadeOut: 0.06, gain: 0.4, pan: side(index), send: 0.3 },
    { kind: 'clip', at: at + 0.006, clip: 'ring', speed: 0.95 + share * 0.85, length: 0.26, fadeOut: 0.18, gain: 0.16 + share * 0.2, pan: -side(index) * 0.6, send: 0.5 },
  ];
}).flat();

const itFallsAgain = [
  { kind: 'clip', at: again, clip: 'strike', bus: 'close', speed: 0.6, length: 1, fadeOut: 0.8, gain: 0.9, drive: 1.4, send: 0.2 },
  { kind: 'clip', at: again, clip: 'crack', from: 0.1, wide: 0.9, speed: 0.74, length: 2, fadeIn: 0.003, fadeOut: 1.7, high: 110, gain: [[0, 0.8], [0.2, 0.55], [0.6, 0.28], [2, 0.1]], drive: 1.4, send: 0.3 },
  { kind: 'clip', at: again + 0.008, clip: 'boom', speed: 0.48, length: 1, fadeOut: 0.85, gain: 0.55, send: 0.2 },
  { kind: 'made', at: again, send: 0.3, recipe: { drive: 1.6, noises: [{ filter: 'highpass', from: 2800, attack: 0.001, decay: 0.1, peak: 0.7 }, { filter: 'bandpass', from: 2400, to: 180, q: 0.5, attack: 0.001, decay: 0.34, peak: 0.8 }] } },
  { kind: 'tone', at: again, length: 1.8, bus: 'close', pitch: [[0, 55], [0.5, 38], [1.8, 28]], voices: [1, [1.5, 0.35, 6]], drive: 1.6, gain: [[0, 0], [0.035, 0.55], [0.4, 0.24], [1.8, 0]] },
];

const itStrikes = [
  { kind: 'clip', at: land, clip: 'strike', bus: 'close', speed: 0.72, length: 0.9, fadeOut: 0.7, gain: 1, drive: 1.4, send: 0.2 },
  { kind: 'clip', at: land + 0.004, clip: 'bolt', wide: 0.8, speed: 0.8, length: 1, fadeOut: 0.8, gain: 0.62, drive: 1.2, send: 0.25 },
  { kind: 'clip', at: land, clip: 'crack', from: 0.1, wide: 0.7, speed: 0.92, length: 2, fadeIn: 0.003, fadeOut: 1.7, high: 150, gain: [[0, 0.95], [0.18, 0.6], [0.6, 0.26], [2, 0.1]], drive: 1.4, send: 0.25 },
  { kind: 'clip', at: land + 0.01, clip: 'boom', speed: 0.6, length: 0.9, fadeOut: 0.75, gain: 0.55, send: 0.2 },
  { kind: 'clip', at: land, clip: 'slice', bus: 'close', speed: 0.62, gain: 0.7, send: 0.2 },
  { kind: 'clip', at: land + 0.012, clip: 'torn', bus: 'close', speed: 0.72, gain: 0.55, send: 0.25 },
  { kind: 'made', at: land, send: 0.3, recipe: { drive: 1.8, noises: [{ filter: 'highpass', from: 3200, attack: 0.001, decay: 0.09, peak: 0.9 }, { filter: 'bandpass', from: 3400, to: 260, q: 0.5, attack: 0.001, decay: 0.28, peak: 0.9 }], bells: [{ from: 164.8, ratio: 1.41, index: 2.6, attack: 0.002, decay: 1.2, peak: 0.2 }, { from: 247, ratio: 2.76, index: 1.8, attack: 0.002, decay: 0.9, peak: 0.12 }] } },
  { kind: 'tone', at: land, length: 2, bus: 'close', pitch: [[0, 62], [0.5, 44], [2, 32]], voices: [1, [1.5, 0.35, 6], [2, 0.3, -5]], drive: 1.6, gain: [[0, 0], [0.035, 0.6], [0.35, 0.24], [1, 0.1], [2, 0]] },
  { kind: 'clip', at: land + 0.16, clip: 'thunder', wide: 0.9, speed: 0.7, length: 2.6, fadeIn: 0.15, fadeOut: 2, gain: 0.3, send: 0.3 },
  ...[0.07, 0.15, 0.26, 0.4].map((at, index) => ({ kind: 'clip', at: land + at, clip: pick(['arc-2', 'arc-3', 'arc-1'], index), speed: 0.95 + index * 0.08, length: 0.16, fadeOut: 0.06, gain: 0.5 - index * 0.09, pan: side(index + 1), send: 0.4 })),
];

const itBreaks = [
  { kind: 'clip', at: pull[0], clip: 'rattle-1', bus: 'close', speed: 1.2, length: 0.2, fadeOut: 0.08, gain: 0.55, pan: -0.2, send: 0.25 },
  { kind: 'clip', at: shatter - 0.08, clip: 'slam-2', bus: 'close', speed: 0.95, length: 0.4, fadeOut: 0.2, gain: 0.7, drive: 1.2, send: 0.25 },
  { kind: 'clip', at: shatter, clip: 'glass-1', bus: 'close', speed: 0.8, gain: 0.95, send: 0.3 },
  { kind: 'clip', at: shatter + 0.012, clip: 'glass-2', wide: 0.7, speed: 0.68, gain: 0.7, send: 0.4 },
  { kind: 'clip', at: shatter + 0.09, clip: 'glass-3', speed: 1.02, gain: 0.55, pan: 0.5, send: 0.4 },
  { kind: 'clip', at: shatter + 0.2, clip: 'tinkle-1', speed: 0.92, gain: 0.5, pan: -0.45, send: 0.6 },
  { kind: 'clip', at: shatter + 0.36, clip: 'tinkle-2', speed: 1.05, gain: 0.36, pan: 0.35, send: 0.7 },
  { kind: 'clip', at: shatter + 0.1, clip: 'rattle-3', speed: 0.66, length: 0.8, fadeIn: 0.05, fadeOut: 0.4, gain: 0.3, pan: -0.2, send: 0.6 },
  { kind: 'noise', at: shatter + 0.04, length: 0.9, wide: 0.9, pitch: [[0, 420], [0.45, 2600], [0.9, 900]], q: 0.7, gain: [[0, 0], [0.35, 0.16], [0.9, 0]], send: 0.3 },
  { kind: 'clip', at: end - 0.12, clip: 'clink-3', speed: 0.72, gain: 0.3, pan: 0.1, send: 0.8 },
];

const PLAIN = {
  settings: { ...SCORE, seed: 6406, reverb: { ...SCORE.reverb, seconds: 3.4, level: 0.4 } },
  files,
  release: { at: shatter, up: 0.6, broken: 0.05 },
  scene: {
    seconds,
    level: [[0, 0.55], [tight[1], 0.62], [quiet, 1.15], [quiet + 0.02, 0.03], [land - 0.002, 0.03], [land, 0.85], [land + 0.3, 0.72], [shatter - 0.01, 0.6], [shatter, 0.95], [end, 0.85], [seconds, 0]],
    layers: [...theDomain, ...chainFalls, ...shadowsRise, ...itTightens, ...itCrawls, ...shadowsStrike, ...itStrikes, ...itBreaks],
  },
};

export const LAST_LINK_SCORES = [PLAIN, { ...PLAIN, scene: { ...PLAIN.scene, layers: [...PLAIN.scene.layers, ...itFallsAgain] } }];
