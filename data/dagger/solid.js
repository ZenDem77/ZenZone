import { DAGGER_SLIP } from './slip.js';
import { jumps, volley } from './volley.js';

const DAY = { key: [2.6, 2.4, 2.2], ambient: [0.5, 0.52, 0.6], bounce: [0.22, 0.19, 0.17], face: [0.2, 0.2, 0.24], haze: [0.5, 0.54, 0.6] };
const GRAY = { key: [1.7, 1.75, 1.9], ambient: [0.34, 0.36, 0.42], bounce: [0.14, 0.14, 0.16], face: [0.26, 0.28, 0.36], haze: [0.3, 0.32, 0.36] };
const NIGHT = { key: [0.7, 0.86, 1.32], ambient: [0.18, 0.23, 0.38], bounce: [0.09, 0.13, 0.25], face: [0.36, 0.42, 0.6], haze: [0.014, 0.024, 0.056] };
const track = (name, steps) => steps.map(([at, look, kind]) => [at, look[name], kind]);
const lit = (steps, toward) => ({
  key: { toward, color: track('key', steps) },
  ambient: track('ambient', steps),
  bounce: track('bounce', steps),
  face: track('face', steps),
  haze: track('haze', steps),
  rim: [0.75, 1.25, 2.7],
});

const RICH = { blades: 1, rich: true, mirror: true, shades: true };

export const DAGGER_SOLID = {
  levels: [
    { ...RICH, size: 1.5, shade: 2048, limit: 0.0125 },
    { ...RICH, size: 1.25, shade: 2048, limit: 0.0135 },
    { ...RICH, size: 1, shade: 1024, limit: 0.0145 },
    { size: 1, shade: 1024, blades: 0.5, rich: false, mirror: false, shades: true, limit: 0.018 },
    { size: 0.667, shade: 1024, blades: 0.35, rich: false, mirror: false, shades: false, limit: 0.02 },
  ],
  units: { domain: 12, mirror: 14 },
  floor: { size: 1024, share: 1.1, tint: [1.15, 0.82, 0.42] },
  mirror: { share: 0.5, lift: 0.5, strength: 0.82 },
  over: 11,
  iron: { color: [0.05, 0.075, 0.15], shine: 0.35 },
  hot: { color: [0.62, 0.84, 1], shine: 2.3 },
  link: { spacing: 1.52, roll: 0.2 },
  standing: { count: 12, first: 15, high: 10.5, size: 0.3, lean: 1.1, sway: 0.16, foot: 0.2, pull: 17, pile: 1.5, out: 1.3 },
  flames: { count: 30, ratio: 0.17, high: [1.3, 2.7], group: [[0, 1, 0], [-0.42, 0.62, -0.25], [0.45, 0.54, 0.28]], wave: 0.3, colors: ['#0f2a78', '#2f6cd0', '#7fbcff', '#d6efff'], light: 1.25, seed: 77 },
  wings: {
    chains: [{ long: 3.7, links: 20, out: 0.5, up: 0.95 }, { long: 3.3, links: 18, out: 0.98, up: 0.3 }, { long: 2.6, links: 14, out: 0.9, up: -0.42 }],
    from: [0.34, 1.2, 0.86], size: 0.115, back: 0.62, bend: 1.15, breathe: 0.05, blade: 1.25,
  },
  bolt: { jag: 0.13, steps: 5, white: [3.6, 4, 4.4], edge: [0.34, 0.72, 1.9], core: 0.62 },
  shade: { ink: [0.006, 0.011, 0.034], rim: [0.17, 0.36, 0.98], steel: 0.7, eyes: 2.6 },
  statues: { strikes: ['rush', 'left', 'right', 'behind', 'backstab', 'reel'], detail: 3, wind: 0.4, blown: 0.75, least: 0.12 },
  drained: { tint: [0.95, 0.98, 1.06], shade: [0.039, 0.063, 0.141] },
};

const COLORS = { hot: [0.62, 0.86, 1], glow: [0.1, 0.25, 0.72], deep: [0.014, 0.028, 0.08], high: [0.005, 0.01, 0.028], low: [0.022, 0.042, 0.1], stone: [0.014, 0.022, 0.06], dust: [0.05, 0.08, 0.2], smoke: [0.03, 0.05, 0.14] };
const EMPTY_RUIN = { bowls: [], cuts: [], melt: [[0, 0]], fling: [0, 0, 0, 0], soil: [0.03, 0.05, 0.12], chunks: [], fall: { drag: 5, pull: 20 }, passing: { count: 0, late: 0, size: [0, 0] }, surge: { count: 0 }, jolts: [] };
const NO_SLOW = { veil: 0, rate: [[0, 1], [0.001, 1]], tint: [1, 1, 1], bright: [[0, 1]], blur: [0, 0], stones: { count: 0, reach: [1, 2], size: [0.01, 0.02], high: [0, 1], from: [0, 1], rise: 1, life: 0.3, out: [1, 2], spin: 0 } };

const CLAP = 0.52;
const SPREAD = [0.94, 1.6];
const CLOSED = 1.62;
const OPENED = 1.7;
const FACE = 1.83;

export const NOWHERE_SCRIPT = {
  kind: 'umbra',
  colors: COLORS,
  beats: { closeUp: 0, ink: Infinity, strikes: OPENED, clap: CLAP, drain: [0.56, 0.96], spread: SPREAD, chains: [1.02, CLOSED], land: OPENED, face: FACE, eyes: [1.88, 2.12], end: 2.4 },
  flat: [[0, 0, 'line'], [CLAP, 0.1, 'line'], [0.96, 0.44, 'line'], [SPREAD[1], 0.88, 'line'], [OPENED, 0.97, 'line'], [1.88, 1.06, 'line'], [2.12, 1.34, 'line'], [2.4, 1.6]],
  view: { fadeIn: [0.03, 0.08], dive: [0.04, 0.36], leave: [2.1, 2.29], plainIn: [0.06, 0.24], plainOut: [2.2, 2.3], fadeOut: [2.3, 2.39] },
  rehearsal: { times: [0.7, 1.45, 2], inks: [] },
  sights: [0.4, 0.6, 0.85, 1, 1.3, 1.6, 1.85, 2.05],
  cloudHigh: 40,
  shots: [
    { start: 0, turned: true, at: [[0.1, [1.5, 1.25, 4.6], 'smooth'], [CLAP, [0.55, 0.82, 3.05], 'line'], [0.6, [0.6, 0.86, 3.3], 'smooth'], [0.94, [6.2, 2.2, 5]]], look: [[0.1, [0, 1, 0]], [CLAP, [0, 1.02, 0]], [0.6, [0, 0.98, 0], 'smooth'], [0.94, [0, 0.7, 0]]], fov: [[0.1, 48, 'smooth'], [CLAP, 39], [0.6, 40, 'smooth'], [0.94, 52]], roll: [[0.1, 5], [CLAP, -2], [0.94, -3]], veil: 1.5 },
    { start: SPREAD[0], turned: true, at: [[SPREAD[0], [2.4, 1.5, -6], 'out'], [1.3, [3.1, 2.3, -9.4], 'smooth'], [FACE, [3.3, 2.7, -11.4]]], look: [[SPREAD[0], [0, 0.6, 3], 'out'], [1.3, [0, 3.2, 3], 'smooth'], [FACE, [0, 4.6, 2]]], fov: [[SPREAD[0], 58], [1.3, 72], [FACE, 74]], roll: [[SPREAD[0], -5], [1.4, 2], [FACE, 0]], veil: 1 },
    { start: FACE, turned: true, at: [[FACE, [0.12, 1.44, 2.5], 'out'], [2.12, [-0.1, 1.4, 2.2]]], look: [[FACE, [0, 1.27, 0]]], fov: [[FACE, 33], [2.12, 29]], roll: [[FACE, 2], [2.12, -1]], veil: 1.5 },
  ],
  hero: {
    lean: [[0.1, 0], [0.4, 0.12], [CLAP, -0.16], [0.9, -0.1], [1.3, 0.04], [FACE, -0.08]],
    squat: [[0.1, 1], [0.38, 1.03], [CLAP, 0.95], [0.9, 0.97], [1.5, 1.04], [FACE, 0.98]],
    wind: [[0, 0.3], [0.4, 0.6], [CLAP, 1.6, 'out'], [0.94, 0.5], [1.1, 2.4], [1.7, 1.2], [FACE, 0.25]],
    grips: [[0, 'rest'], [0.2, 'rest', 'smooth'], [0.42, 'apart', 'in'], [CLAP, 'clap', 'hold'], [0.92, 'clap', 'out'], [1.16, 'open', 'line'], [FACE - 0.001, 'open', 'line'], [FACE, 'hang'], [2.4, 'hang']],
    look: [[1.88, -0.27, 'smooth'], [2.12, 0.27]],
    wings: [[1.5, 0, 'out'], [1.74, 1]],
  },
  light: lit([[0.1, DAY], [CLAP, DAY], [0.92, GRAY], [1.1, NIGHT], [2.4, NIGHT]], [[0, [-0.4, 0.75, 0.5]], [SPREAD[0] - 0.001, [-0.4, 0.75, 0.5]], [SPREAD[0], [0.35, 0.8, 0.45]]]),
  hazed: [[0.5, 0.006], [1.2, 0.011]],
  lens: {
    exposure: [[0.1, 1], [CLAP - 0.001, 1.02], [CLAP, 1.35, 'out'], [0.7, 1.02], [0.92, 0.95], [1.2, 1.35], [OPENED - 0.001, 1.35], [OPENED, 2.1, 'out'], [1.82, 1.4], [FACE, 1.45], [2.3, 1.2]],
    rush: [[0.05, 0], [0.16, 0.12, 'out'], [0.36, 0], [0.94, 0], [1, 0.14, 'out'], [1.4, 0]],
    focus: [[0.3, [3, 0, 0]], [CLAP, [3, 9, 4]], [SPREAD[0] - 0.001, [2.6, 9, 4]], [SPREAD[0], [8, 0, 0]], [FACE - 0.001, [8, 0, 0]], [FACE, [2.1, 12, 6]]],
  },
  drain: { share: [[0.5, 0], [0.62, 1]], reach: [[0.54, 42, 'soft'], [0.92, 1.4], [0.96, 0]], soft: 3.5, dark: [[0.6, 0], [1.5, 0.3]] },
  pool: [[0.36, 0.3], [CLAP, 0.55, 'out'], [0.94, 1.7]],
  heat: [[0.9, 0], [1, 1.5], [1.5, 1.2], [1.75, 0.4]],
  night: [[0.9, 0], [1.25, 1]],
  crown: { count: 8, high: 11.2, out: 2.6, size: 0.36, top: 0.9 },
  bolt: { from: [0.5, 11.4, -0.4], width: 0.13, forks: 6, life: 0.34, power: [[OPENED, 1.5], [OPENED + 0.06, 1], [OPENED + 0.34, 0]] },
  sparks: { count: 34, from: CLAP, speed: [4, 13], life: 0.34, size: 0.018, color: [3.6, 3.9, 4.6] },
  streaks: { count: 54, from: 0.56, to: 1.02, reach: [2.4, 13], high: [0.05, 1.9], long: 0.2, wide: [0.02, 0.055], power: 2.3, seed: 88, colors: ['#ffb84d', '#7fdc6f', '#d48cf0', '#f58a62', '#9fd8f5'] },
  lamp: { clap: [[CLAP - 0.001, 0], [CLAP, 16, 'out'], [0.7, 0]], front: [[1, 0], [1.3, 13], [1.8, 7]], bolt: [[OPENED - 0.001, 0], [OPENED, 60, 'out'], [FACE, 10], [2.3, 5]], color: [0.34, 0.6, 1] },
  eyes: { trail: 0.09, steps: 7, wide: 0.05, color: [0.9, 1.6, 2.6], star: 0.24, power: [[FACE, 0], [1.88, 1], [2.14, 1], [2.24, 0.3]] },
  mist: [[0.9, 0], [1.3, 0.8], [2.2, 0.5]],
  shake: [[0, 0], [CLAP - 0.001, 0], [CLAP, 0.03, 'out'], [0.62, 0], [0.98, 0], [1.05, 0.03], [1.5, 0.012], [OPENED - 0.001, 0.01], [OPENED, 0.13, 'out'], [1.95, 0]],
  gust: [[0.1, 0.4], [CLAP, 0.3], [0.9, 0.1], [1, 2.4, 'out'], [1.7, 0.5]],
  wave: { from: OPENED, life: 0.4, reach: 15, power: 0.9 },
  ruin: EMPTY_RUIN,
  slow: { ...NO_SLOW, snap: OPENED },
  ink: [],
};

const FELL = [0.36, 0.94];
const STAND = [0.76, 1.34];
const TIGHT = [1.4, 1.56];
const BLOWS = volley(1.76, 2.94);
const [FIRST, LAST] = [BLOWS[0], BLOWS.at(-1)];
const FACE_ON = LAST + 0.1;
const HIT = 3.42;
const AGAIN = 3.7;
const PULL = 3.98;
const BROKEN = 4.32;

export const LAST_LINK_SCRIPT = {
  kind: 'umbra',
  colors: COLORS,
  beats: { closeUp: 0, ink: Infinity, strikes: HIT, loose: FELL, stand: STAND, tight: TIGHT, volley: BLOWS, face: FACE_ON, land: HIT, again: AGAIN, pull: [PULL, BROKEN], shatter: BROKEN, end: 4.95 },
  jumps: jumps(BLOWS, 0.1),
  flat: [[0, 0, 'line'], [FELL[0], 0.06, 'line'], [STAND[0], 0.36, 'line'], [STAND[1], 0.86, 'line'], [TIGHT[0], 0.92, 'line'], [TIGHT[1], 1.06, 'line'], [FIRST, 1.16, 'line'], [LAST, 2.06, 'line'], [HIT, 2.38, 'line'], [AGAIN, 2.56, 'line'], [PULL, 2.62, 'line'], [BROKEN, 2.86, 'line'], [4.95, 3.45]],
  view: { fadeIn: [0.03, 0.08], dive: [0.04, 0.4], leave: [8, 9], plainIn: [0.06, 0.26], plainOut: [8, 9] },
  rehearsal: { times: [0.9, 2.2, HIT + 0.05], inks: [] },
  sights: [0.4, 0.7, 1, 1.3, 1.5, 1.9, 2.3, 2.7, 3.1, HIT, 3.8, 4.2],
  cloudHigh: 40,
  shots: [
    { start: 0, turned: true, from: 'heart', at: [[0.2, [4.6, 1.9, -6.4], 'smooth'], [STAND[0], [5.2, 1.25, -5]]], look: [[0.2, [-1.4, 3, 4], 'smooth'], [STAND[0], [-2, 3.9, 6]]], fov: [[0.2, 66], [STAND[0], 72]], roll: [[0.2, 4], [STAND[0], -2]], veil: 1.4 },
    { start: STAND[0], from: 'heart', spun: true, orbit: { angle: [[STAND[0], 58, 'smooth'], [TIGHT[0], -6]], far: [[STAND[0], 4.1, 'smooth'], [TIGHT[0], 5.4]], high: [[STAND[0], 0.95, 'smooth'], [TIGHT[0], 1.7]] }, look: [[STAND[0], [0, 1.25, 0]]], fov: [[STAND[0], 58], [TIGHT[0], 66]], roll: [[STAND[0], -4], [TIGHT[0], 1]], veil: 1.2 },
    { start: TIGHT[0], from: 'heart', spun: true, orbit: { angle: [[TIGHT[0], 204, 'line'], [FIRST, 208]], far: [[TIGHT[0], 9.6, 'out'], [FIRST, 8.8]], high: [[TIGHT[0], 13, 'out'], [FIRST, 11.6]] }, look: [[TIGHT[0], [0, 0.3, 0]]], fov: [[TIGHT[0], 50, 'line'], [FIRST, 48]], roll: [[TIGHT[0], 0], [FIRST, -2]], veil: 1.2 },
    { start: FIRST - 0.03, from: 'heart', spun: true, orbit: { angle: [[FIRST - 0.03, 214, 'in'], [FACE_ON, 388]], far: [[FIRST - 0.03, 11.4, 'line'], [FACE_ON, 7.8]], high: [[FIRST - 0.03, 7, 'line'], [2.62, 5.6, 'smooth'], [FACE_ON, 2]] }, look: [[0, [0, 0.9, 0]]], fov: [[FIRST - 0.03, 44, 'line'], [FACE_ON, 56]], roll: [[FIRST - 0.03, 3], [FACE_ON, -7]], veil: 1.2 },
    { start: FACE_ON, turned: true, at: [[FACE_ON, [1.3, 1.4, 4.6], 'out'], [HIT, [0.9, 1.35, 4]]], look: [[FACE_ON, [0, 1.38, 0.3]]], fov: [[FACE_ON, 33], [HIT, 24]], roll: [[FACE_ON, -5], [HIT, -8]], veil: 2.6 },
    { start: HIT, from: 'heart', spun: true, orbit: { angle: [[HIT, 84], [PULL, 94]], far: [[HIT, 9.6, 'out'], [HIT + 0.26, 12.4, 'rest'], [PULL, 12.8]], high: [[HIT, 1.7, 'out'], [HIT + 0.3, 2.6, 'rest'], [PULL, 2.7]] }, look: [[HIT, [0, 1.5, 0], 'out'], [HIT + 0.3, [0, 2.2, 0]]], fov: [[HIT, 54, 'out'], [HIT + 0.25, 60]], roll: [[HIT, 5, 'out'], [HIT + 0.4, 0]], veil: 1.4 },
    { start: PULL, from: 'back', lined: true, at: [[PULL, [3.4, 1.3, 3], 'out'], [BROKEN, [3.05, 1.2, 2.5]]], look: [[PULL, [0, 1.2, -1.6]]], fov: [[PULL, 47], [BROKEN, 44]], roll: [[PULL, 3], [BROKEN, 5]], veil: 1 },
  ],
  hero: {
    lean: [[0.2, 0], [TIGHT[0], 0.05], [TIGHT[1], 0.3], [LAST, 0.3, 'smooth'], [HIT - 0.12, 0.24], [HIT, 0.5, 'out'], [HIT + 0.3, 0.06], [PULL, 0, 'in'], [BROKEN - 0.06, 0.34]],
    squat: [[0.2, 1], [TIGHT[0], 1], [TIGHT[1], 0.92], [LAST, 0.9], [HIT - 0.1, 0.84], [HIT, 0.88, 'out'], [HIT + 0.3, 1], [PULL, 1, 'in'], [BROKEN - 0.06, 0.93]],
    wind: [[0, 0.4], [1, 0.2], [TIGHT[0], 0.3], [TIGHT[1], 1.2, 'out'], [FACE_ON, 0.3], [HIT - 0.001, 0.2], [HIT, 3, 'out'], [PULL, 0.8], [BROKEN - 0.06, 1.6]],
    grips: [[0, 'rest'], [0.4, 'rest', 'smooth'], [0.8, 'open', 'line'], [1.3, 'open', 'smooth'], [TIGHT[1], 'pull', 'line'], [FACE_ON, 'pull', 'smooth'], [HIT - 0.12, 'apart', 'in'], [HIT - 0.001, 'apart', 'hold'], [HIT, 'rush', 'line'], [HIT + 0.14, 'rush', 'smooth'], [HIT + 0.42, 'hang', 'line'], [PULL, 'hang', 'in'], [BROKEN - 0.06, 'pull']],
    look: [[0, 0]],
    wings: [[0, 1], [HIT, 1], [BROKEN, 0.85]],
  },
  light: lit([[0, NIGHT], [HIT - 0.001, NIGHT], [HIT, { ...NIGHT, key: [1.5, 2, 3.2], ambient: [0.26, 0.36, 0.7] }, 'out'], [3.9, NIGHT]], [[0, [0.3, 0.85, 0.42]]]),
  hazed: [[0, 0.011]],
  lens: {
    exposure: [[0.1, 1.15], [0.6, 1.4], [TIGHT[0], 1.4], [LAST, 1.3], [HIT - 0.001, 1.2], [HIT, 1.75, 'out'], [HIT + 0.12, 1.3], [BROKEN, 1.4]],
    rush: [[0.05, 0], [0.18, 0.1, 'out'], [0.4, 0], [FIRST, 0], [LAST, 0.09], [FACE_ON, 0], [HIT - 0.001, 0], [HIT, 0.16, 'out'], [HIT + 0.24, 0]],
    focus: [[STAND[0], [8, 0, 0]], [FACE_ON - 0.001, [9, 0, 0]], [FACE_ON, [4, 10, 5]], [HIT - 0.001, [3.4, 10, 5]], [HIT, [9, 0, 0]], [PULL - 0.001, [9, 0, 0]], [PULL, [4.4, 2, 2]]],
  },
  drain: { share: [[0, 1]], reach: [[0, 0]], soft: 0.6, dark: [[0, 0.3]] },
  heat: [[0, 0.35], [HIT - 0.001, 0.2], [HIT, 1.4, 'out'], [BROKEN, 0.6]],
  night: [[0, 1]],
  fall: { each: 0.24 },
  circle: { lean: -0.16, rise: 0.26, deep: 2.3, size: 1, tremble: 0.035, dust: 5 },
  strike: { time: 0.1, past: 7, fade: [0.05, 0.22], width: 0.07, life: 0.15, beyond: 5, high: 1, rock: 0.2, calm: 16, shake: 0.05, lamp: 16 },
  binds: { size: 0.125, sag: 1.5, hand: [0.95, 0.95], into: 0.7, hum: 0.05, glow: 0.26, spark: { size: 0.15, color: [2.6, 3.4, 4.4] }, arcs: { every: 0.05, long: 0.3, width: 0.016 } },
  own: { cross: 0.05, high: 1.05, before: 2.4, past: 9, width: 0.5, jag: 0.075, forks: 8, long: [1.6, 4.5], life: 0.27, power: [[HIT, 1.5], [HIT + 0.1, 1.2], [HIT + 0.27, 0]] },
  bolt: { from: [1.5, 19, -1.1], back: 0.85, width: 0.62, jag: 0.1, forks: 9, life: 0.27, power: [[AGAIN, 1.5], [AGAIN + 0.1, 1.2], [AGAIN + 0.27, 0]] },
  more: { exposure: 0.4, shake: 0.32, lamp: 40, crack: 2.2, calm: 9, first: 0.7 },
  yank: { hand: [0.36, 0.98], fly: 0.1, sag: 0.9, size: 0.1 },
  gaze: { size: 0.24, color: [0.9, 1.6, 2.6], power: [[FACE_ON, 0], [FACE_ON + 0.1, 0.9, 'out'], [HIT - 0.12, 0.9], [HIT - 0.04, 1.6], [HIT, 0]] },
  ground: { count: 11, long: [4, 9], width: 0.055, life: 0.5 },
  others: { width: 0.04, life: 0.3 },
  crack: { reach: 13, wide: 0.12, from: HIT, grow: 0.12, power: [[HIT, 3.4, 'out'], [HIT + 0.3, 1.7], [BROKEN, 1.2]] },
  shards: { count: 60, speed: [6, 22], life: 0.6, size: 0.024, color: [1.9, 2.6, 4.4] },
  puff: { from: HIT, life: 0.55, reach: 8, high: 2, size: 1.2, strength: 0.4, shell: 0.5, fade: 1 },
  lamp: { middle: [[TIGHT[1], 0], [LAST, 8], [FACE_ON, 4], [HIT - 0.001, 4], [HIT, 58, 'out'], [HIT + 0.3, 20], [BROKEN, 12]], rim: [[0, 11], [HIT, 11]], color: [0.4, 0.68, 1] },
  crown: [[HIT - 0.001, 0], [HIT, 0.35, 'out'], [HIT + 0.3, 0]],
  mist: [[0.1, 0.5], [1.4, 0.9], [HIT, 0.5]],
  shake: [[0, 0], [FELL[0], 0], [0.5, 0.012], [STAND[0], 0.008], [TIGHT[0], 0], [TIGHT[1], 0.05, 'out'], [FIRST, 0.006], [LAST, 0.014], [FACE_ON, 0], [HIT - 0.001, 0], [HIT, 0.3, 'out'], [HIT + 0.4, 0]],
  gust: [[0, 0.1], [HIT, 0.1]],
  wave: { from: HIT, life: 0.5, reach: 17, power: 1.2 },
  ruin: { ...EMPTY_RUIN, chunks: [{ count: 46, reach: [0.6, 5], size: [0.04, 0.2], up: [9, 26], out: [7, 24], spin: 20 }] },
  slow: { ...NO_SLOW, snap: HIT },
  ink: [],
};

const { beats: SLIP } = DAGGER_SLIP;
const DUSK = { key: [0.62, 0.74, 1.1], ambient: [0.16, 0.2, 0.33], bounce: [0.08, 0.11, 0.2], face: [0.34, 0.4, 0.58], haze: [0.012, 0.02, 0.05] };

export const SLIP_SCRIPT = {
  kind: 'umbra',
  colors: COLORS,
  beats: { closeUp: 0, ink: Infinity, strikes: SLIP.land, ...SLIP },
  flat: [[0, 0, 'line'], [SLIP.end, SLIP.end]],
  view: { fadeIn: [0, 0.05], dive: [0.01, 0.16], leave: [SLIP.back + 0.02, SLIP.end - 0.08], plainIn: [0.02, 0.12], plainOut: [SLIP.back + 0.1, SLIP.end - 0.08], fadeOut: [SLIP.end - 0.08, SLIP.end - 0.01] },
  rehearsal: { times: [0.28, 0.6, SLIP.land + 0.03], inks: [] },
  sights: [0.2, 0.36, 0.45, 0.7, 0.8, 1.1, SLIP.land + 0.05],
  cloudHigh: 40,
  shots: [
    { start: 0, at: [[0, [1.7, 1.5, -3.6], 'out'], [SLIP.cut[1], [1.25, 1.2, -2.9]]], look: [[0, [0, 0.95, 1.4], 'smooth'], [SLIP.cut[1], [-0.15, 0.95, 1]]], fov: [[0, 52], [SLIP.cut[1], 46]], roll: [[0, 5], [SLIP.cut[1], -3]], veil: 0.6 },
    { start: SLIP.chain[0] - 0.02, from: 'heart', lined: true, at: [[SLIP.chain[0], [1.9, 0.75, -3.9], 'out'], [SLIP.chain[1], [1.3, 1.05, -3.2]]], look: [[SLIP.chain[0], [0, 1.1, 0.6], 'smooth'], [SLIP.chain[1], [0, 0.95, 0]]], fov: [[SLIP.chain[0], 54], [SLIP.chain[1], 46]], roll: [[SLIP.chain[0], -6, 'smooth'], [SLIP.chain[1], 2]], veil: 0.6 },
    { start: SLIP.appear, from: 'heart', lined: true, at: [[SLIP.appear, [4.7, 1.5, -2.7], 'out'], [SLIP.crawl[1], [4, 1.35, -2.5], 'line'], [SLIP.land - 0.001, [3.8, 1.32, -2.45], 'line'], [SLIP.land, [4.1, 1.4, -2.6], 'out'], [SLIP.land + 0.2, [5.6, 2.2, -3.4]]], look: [[SLIP.appear, [0, 1.1, 1.1], 'out'], [SLIP.land, [0, 1.05, 0.9]]], fov: [[SLIP.appear, 44], [SLIP.land, 40, 'out'], [SLIP.land + 0.1, 48]], roll: [[SLIP.appear, 2], [SLIP.land, -2]], veil: 0.8 },
  ],
  hero: {
    lean: [[0, 0], [0.16, 0.18], [SLIP.appear, 0.3], [SLIP.crawl[1], 0.16], [SLIP.land - 0.001, 0.12, 'line'], [SLIP.land + 0.05, -0.3, 'out'], [SLIP.end, -0.05]],
    squat: [[0, 1], [0.16, 0.86], [SLIP.appear, 0.86], [SLIP.crawl[1], 0.92], [SLIP.land + 0.05, 0.96]],
    wind: [[0, 0.4], [0.2, 1.8, 'out'], [SLIP.appear, 1.8], [SLIP.crawl[1], 0.4], [SLIP.land - 0.001, 0.2], [SLIP.land, 2.4, 'out'], [SLIP.end, 0.6]],
    grips: [[0, 'rest', 'smooth'], [0.18, 'apart', 'hold'], [SLIP.appear, 'reel', 'smooth'], [SLIP.crawl[1], 'open', 'line'], [SLIP.land - 0.03, 'open', 'line'], [SLIP.land + 0.03, 'pull']],
    look: [[0, 0]],
    wings: [[0, 0]],
  },
  light: lit([[0, DAY], [0.16, DUSK], [SLIP.land - 0.001, DUSK], [SLIP.land, { ...DUSK, key: [1.5, 2, 3], ambient: [0.28, 0.38, 0.68] }, 'out'], [SLIP.land + 0.16, DUSK], [SLIP.end - 0.08, DAY]], [[0, [-0.4, 0.75, 0.5]]]),
  hazed: [[0, 0.006], [0.2, 0.012], [SLIP.end - 0.08, 0.006]],
  lens: {
    exposure: [[0, 1], [0.16, 1.2], [SLIP.land - 0.001, 1.2], [SLIP.land, 1.75, 'out'], [SLIP.land + 0.14, 1.2], [SLIP.end - 0.08, 1]],
    rush: [[0, 0.1, 'out'], [0.16, 0], [SLIP.chain[0] - 0.001, 0], [SLIP.chain[0], 0.1, 'out'], [SLIP.chain[1], 0], [SLIP.land - 0.001, 0], [SLIP.land, 0.12, 'out'], [SLIP.land + 0.2, 0]],
    focus: [[0, [3, 0, 0]], [SLIP.appear - 0.001, [3, 0, 0]], [SLIP.appear, [4.4, 5, 3]], [SLIP.land, [4, 5, 3]], [SLIP.land + 0.06, [4, 0, 0]]],
  },
  drain: { share: [[0.02, 0], [0.12, 0.85], [SLIP.land, 0.85], [SLIP.land + 0.2, 0]], reach: [[0, 2.6]], soft: 5, dark: [[0, 0.35]] },
  heat: [[0, 0]],
  night: [[0.02, 0], [0.16, 1], [SLIP.land + 0.05, 1], [SLIP.end - 0.08, 0]],
  arc: { power: 2.6, span: 1.9, wide: 0.42, high: 1.05, lean: 0.7, steps: 26, fade: 0.16 },
  wrap: { size: 0.125, turns: 2.4, lead: 0.3, slack: 1.45, tight: 1.02, dark: 4.5, hand: [0.75, 0.95], wave: 0.35, pulse: 0.42, glow: 0.16 },
  arcs: { every: 0.045, long: 0.16, width: 0.03, wild: 0.12 },
  burst: { count: 9, long: [1.6, 4.6], width: 0.075, life: 0.3 },
  spray: { count: 40, speed: [5, 18], life: 0.42, size: 0.022, color: [3, 3.7, 4.8] },
  spark: { size: 0.34, color: [2.6, 3.4, 4.4] },
  eyes: { size: 0.3, color: [0.9, 1.6, 2.6], power: [[SLIP.appear, 0], [SLIP.appear + 0.08, 1.3, 'out'], [SLIP.appear + 0.3, 0.6], [SLIP.land + 0.1, 0]] },
  smoke: { count: 30, from: 0.12, life: 0.5, reach: 1.7, high: 1.9, size: 0.75, strength: 0.75, shell: 0.1, fade: 1 },
  puff: { life: 0.4, reach: 5, high: 0.9, size: 0.8, strength: 0.3, shell: 0.4, fade: 1 },
  lamp: { chain: [[SLIP.chain[0], 0], [SLIP.chain[1], 5], [SLIP.crawl[0], 6], [SLIP.crawl[1], 11], [SLIP.land - 0.001, 5], [SLIP.land, 48, 'out'], [SLIP.land + 0.2, 10], [SLIP.end - 0.08, 0]], strike: [[0, 0], [0.14, 9], [0.3, 26], [0.5, 0]], color: [0.4, 0.68, 1] },
  mist: [[0.05, 0], [0.2, 0.55], [SLIP.land, 0.5], [SLIP.end - 0.1, 0]],
  shake: [[0, 0], [SLIP.cut[0], 0.02], [SLIP.cut[1], 0], [SLIP.chain[0], 0.02, 'out'], [SLIP.chain[1], 0], [SLIP.crawl[0], 0.004], [SLIP.crawl[1], 0.016], [SLIP.crawl[1] + 0.01, 0], [SLIP.land - 0.001, 0], [SLIP.land, 0.17, 'out'], [SLIP.land + 0.22, 0]],
  gust: [[0, 0.2], [SLIP.cut[0], 1.6, 'out'], [0.5, 0.2], [SLIP.land - 0.001, 0.1], [SLIP.land, 1.8, 'out'], [SLIP.end, 0.3]],
  wave: { from: SLIP.land, life: 0.34, reach: 9, power: 0.8 },
  ruin: EMPTY_RUIN,
  slow: { ...NO_SLOW, snap: SLIP.land },
  ink: [],
};

export const DAGGER_GRIPS = {
  rest: { hand: [1.16, 0.86, -0.42], along: [0.5, 0.46, -0.74], facing: [0.28, 0.72, 0.64], left: { hand: [-1.16, 0.8, -0.36], along: [-0.52, -0.34, -0.78], facing: [-0.28, 0.72, 0.64] }, chain: [0, 0.02, -2.02] },
  apart: { hand: [1.5, 1.16, -0.55], along: [0.62, 0.74, -0.3], facing: [0, 0.3, 1], left: { hand: [-1.5, 1.16, -0.55], along: [-0.62, 0.74, -0.3], facing: [0, 0.3, 1] }, chain: [0, 0.3, -1.7] },
  clap: { hand: [0.42, 0.72, -1.3], along: [-0.5, 0.86, -0.12], facing: [0.1, 0.1, 1], left: { hand: [-0.42, 0.72, -1.36], along: [0.5, 0.86, -0.12], facing: [-0.1, 0.1, 1] }, chain: [0, -0.42, -1.86] },
  open: { hand: [1.42, 0.62, -0.3], along: [0.78, -0.5, -0.36], facing: [0.2, 0.6, 0.7], left: { hand: [-1.42, 0.62, -0.3], along: [-0.78, -0.5, -0.36], facing: [-0.2, 0.6, 0.7] }, chain: [0, 0.06, -1.7] },
  hang: { hand: [1.12, 0.5, -0.5], along: [0.36, -0.82, -0.42], facing: [0.7, 0.3, 0.6], left: { hand: [-1.12, 0.5, -0.5], along: [-0.36, -0.82, -0.42], facing: [-0.7, 0.3, 0.6] }, chain: [0, 0.04, -1.7] },
  pull: { hand: [0.92, 0.98, 0.2], along: [0.5, 0.72, 0.46], facing: [0.2, 0.5, 0.8], left: { hand: [-0.96, 0.78, -0.5], along: [-0.4, 0.66, 0.5], facing: [-0.2, 0.5, 0.8] }, chain: [0, 0.5, -1.7] },
  rush: { hand: [0.62, 0.98, -1.26], along: [0.1, 0.12, -1], facing: [0, 1, 0.1], left: { hand: [-0.62, 0.82, -1.18], along: [-0.1, 0.04, -1], facing: [0, 1, 0.1] }, chain: [0, 0.16, -1.7] },
  left: { hand: [-0.16, 1.22, -1.3], along: [-0.92, 0.34, -0.36], facing: [0.1, 0.9, 0.3], left: { hand: [-1.26, 0.84, 0.22], along: [-0.5, -0.3, 0.8], facing: [-0.3, 0.9, 0.1] }, chain: [-0.9, 0.1, -1.5] },
  right: { hand: [1.26, 0.84, 0.22], along: [0.5, -0.3, 0.8], facing: [0.3, 0.9, 0.1], left: { hand: [0.16, 1.22, -1.3], along: [0.92, 0.34, -0.36], facing: [-0.1, 0.9, 0.3] }, chain: [0.9, 0.1, -1.5] },
  behind: { hand: [0.72, 1.74, -0.82], along: [-0.06, -0.62, -0.8], facing: [0.1, 0.7, -0.6], left: { hand: [-0.98, 0.72, -0.72], along: [-0.2, 0.2, -0.95], facing: [-0.2, 0.9, 0.2] }, chain: [-0.1, 0.3, -1.75] },
  backstab: { hand: [0.46, 1.9, -0.7], along: [-0.14, -0.7, -0.72], facing: [0.1, 0.7, -0.6], left: { hand: [-0.46, 1.9, -0.7], along: [0.14, -0.7, -0.72], facing: [-0.1, 0.7, -0.6] }, chain: [0, 1.1, -1.6] },
  reel: { hand: [1.05, 1.02, 0.44], along: [0.5, 0.5, 0.6], facing: [0.3, 0.7, -0.5], left: { hand: [-0.4, 0.96, -1.3], along: [0, 0.16, -1], facing: [-0.1, 1, 0.1] }, chain: [0.4, 0.3, -1.5] },
};
