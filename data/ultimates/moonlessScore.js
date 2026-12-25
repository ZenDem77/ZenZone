import { SCORE } from '../worldEnd/score.js';
import { heartbeat } from '../worldEnd/voices.js';
import { MOONLESS_TIMES } from './moonless.js';
import { boltAlong, guardOpens, hangingLine, homeClick, inkTick, moonChord, moonCut, moonDies, nightOpens, nightWind, sheathing, skySplits, steelRises, stonesFall, thunderBreaks, temple, underCuts, waterReturns } from './moonlessVoices.js';

const { cuts, draw, push, dark, still, click, land, rise } = MOONLESS_TIMES;
const RONIN = 'assets/audio/ronin';
const OWN = 'assets/audio/moonless';
const WORLD = 'assets/audio/worldEnd';
const COMBAT = 'assets/audio/combat';

const several = (name, count, folder) => Object.fromEntries(Array.from({ length: count }, (_, index) => [`${name}-${index + 1}`, `${folder}/${name}-${index + 1}.wav`]));

const files = {
  ...Object.fromEntries(['bell', 'water', 'cloth-1', 'cloth-2', 'drop', 'strike', 'bolt', 'thunder'].map((name) => [name, `${OWN}/${name}.wav`])),
  ...Object.fromEntries(['ice-cracks', 'ice-break', 'ice-howl', 'ice-groan', 'lake-song', 'rockslide', 'thunder-crack'].map((name) => [name, `${WORLD}/${name}.wav`])),
  ...several('swing', 8, RONIN), ...several('slice', 2, `${COMBAT}/blade`), ...several('sweep', 2, `${COMBAT}/blade`), ...several('shatter', 2, `${COMBAT}/ice`),
  'clash-1': `${RONIN}/clash-1.wav`, 'clash-4': `${RONIN}/clash-4.wav`,
  wind: 'assets/audio/ending/wind.wav', thumb: `${RONIN}/thumb-2.wav`, draw: `${RONIN}/draw-3.wav`, sheathe: `${RONIN}/draw-slow.wav`, click: `${RONIN}/click-3.wav`, home: `${RONIN}/home-1.wav`, ring: `${COMBAT}/blade/ring.wav`,
};

const CLICKING = 0.072;
const HUSH = 0.1;
const wake = click + CLICKING + HUSH;
const inks = [5.17, 5.24, 5.31, 5.39];

const theMoon = [
  { kind: 'game', name: 'solidDive', at: 0, gain: 0.5, send: 0.3 },
  { kind: 'noise', at: 0, length: 0.7, wide: 0.75, pitch: [[0, 2800], [0.3, 900], [0.7, 260]], q: 0.8, gain: [[0, 0], [0.06, 0.26], [0.3, 0.1], [0.7, 0]], send: 0.2 },
  { kind: 'tone', at: 0, length: 0.6, pitch: [[0, 78], [0.6, 41]], voices: [1, [2, 0.25, 5]], drive: 1.5, gain: [[0, 0], [0.06, 0.34], [0.28, 0.16], [0.6, 0]] },
  nightWind({ at: 0.12, length: 1.95, from: 1.1, low: [[0, 1400], [0.9, 3800], [1.35, 3200], [1.95, 260]], gain: [[0, 0.25], [0.85, 0.5], [1.3, 0.42], [1.95, 0]] }),
  ...temple(0.36, { size: 0.62, low: 2400, pan: -0.3, length: 1.7, send: 0.55 }),
  { kind: 'clip', at: 0.32, clip: 'drop', speed: 0.8, gain: 0.14, pan: -0.15, send: 0.8 },
  { kind: 'clip', at: 0.98, clip: 'drop', speed: 0.92, gain: 0.06, pan: 0.1, send: 0.8 },
  { kind: 'clip', at: 0.48, clip: 'cloth-1', bus: 'close', speed: 0.92, gain: 0.3, pan: 0.2, send: 0.1 },
  { kind: 'clip', at: 0.88, clip: 'cloth-2', bus: 'close', gain: 0.22, pan: -0.1, send: 0.1 },
  { kind: 'tone', at: 0.3, length: 1.75, type: 'triangle', pitch: [[0, 73.42], [1.12, 73.42], [1.66, 55]], voices: [1, [1.498, 0.5, 4], [2, 0.3, -5]], low: 420, gain: [[0, 0], [0.8, 0.1], [1.15, 0.12], [1.7, 0]], throb: 0.9, depth: 0.3, send: 0.2 },
];

const itGoesOut = [
  { kind: 'clip', at: draw + 0.04, clip: 'cloth-2', bus: 'close', speed: 1.25, gain: 0.12, pan: 0.05 },
  ...guardOpens(push),
  ...moonDies(push + 0.05, 0.56),
];

const theCuts = [
  ...cuts.flatMap(moonCut),
  ...cuts.flatMap((at, index) => boltAlong(at, index, cuts[index + 1] ?? still - 0.045)),
  underCuts(dark, cuts, still - 0.02),
  ...cuts.map((at, index) => hangingLine(at, index, click - 0.02)),
  { kind: 'noise', at: dark, length: still - dark, wide: 0.7, pitch: [[0, 380], [0.9, 3600], [1, 2600]], q: 0.7, gain: [[0, 0], [0.55, 0.08], [0.9, 0.22], [1, 0]], send: 0.3 },
  { kind: 'clip', at: cuts.at(-1) + 0.05, clip: 'swing-8', speed: 0.5, fadeIn: 0.03, fadeOut: 0.2, gain: 0.55, pan: [[0, 0.6], [0.4, -0.4]], high: 120, send: 0.7 },
];

const theSilence = [
  { kind: 'clip', at: still + 0.07, clip: 'cloth-1', bus: 'close', speed: 0.85, gain: 0.17, pan: -0.15, send: 0.15 },
  ...sheathing(3.36),
  ...heartbeat(4.42, 0.75),
  { kind: 'noise', at: still, length: click - still - 0.02, filter: 'lowpass', pitch: 170, q: 0.7, gain: [[0, 0], [0.5, 0.05], [1.6, 0.05], [1.88, 0]] },
];

const theClick = [
  ...homeClick(click, CLICKING),
  ...steelRises(wake, land - wake),
  ...inks.flatMap(inkTick),
];

const theMoonReturns = [
  ...nightOpens(land),
  ...thunderBreaks(land),
  ...skySplits(land),
  ...stonesFall(land),
  waterReturns(5.9, 3.6),
  nightWind({ at: 6.05, length: 3.9, from: 6, low: [[0, 700], [1.3, 3600], [3.9, 900]], gain: [[0, 0.1], [1.2, 0.36], [2.1, 0.3], [3.9, 0]] }),
  ...moonChord(rise - 0.1, 4),
  ...temple(6.95, { size: 1.15, strike: 2.2, low: 4200, pan: 0.05, length: 2.8, send: 0.7 }),
];

export const MOONLESS_SCORE = {
  settings: { ...SCORE, seed: 6707, reverb: { ...SCORE.reverb, seconds: 4.2, level: 0.42 } },
  files,
  release: { at: 6.9, up: 1.1, broken: 0.05 },
  scene: {
    seconds: 9.8,
    level: [[0, 0.5], [push, 0.5], [1.97, 0.5], [2.035, 0.07], [2.075, 0.07], [2.085, 0.42], [still, 0.42], [3.5, 0.6], [click - 0.04, 0.6], [click - 0.014, 0.05], [click - 0.01, 1.1], [click + CLICKING - 0.002, 1.1], [click + CLICKING, 0], [wake - 0.001, 0], [wake, 0.5], [land - 0.012, 0.5], [land - 0.006, 0.02], [land - 0.001, 0.02], [land, 0.42], [5.75, 0.44], [6.3, 0.4], [7.7, 0.4], [9.8, 0]],
    layers: [...theMoon, ...itGoesOut, ...theCuts, ...theSilence, ...theClick, ...theMoonReturns],
  },
};
