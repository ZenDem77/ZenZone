const BELL = 0.5676;
const RING = 3512.6;
const NOTE = { G1: 49, A1: 55, BB1: 58.27, C2: 65.41, CS2: 69.3, D2: 73.42, E2: 82.41, FS2: 92.5, A2: 110, D3: 146.83, FS3: 185, A3: 220, CS4: 277.18, E4: 329.63, FS4: 369.99, D5: 587.33, A5: 880, D6: 1174.66, FS6: 1479.98, A6: 1760, CS7: 2217.46, D7: 2349.32, E7: 2637.02, FS7: 2959.96, A7: 3520 };
const STEEL = { ratio: 1.414, index: 0.5, attack: 0.001 };
const GLASS = { ratio: 2.76, index: 0.55, attack: 0.003 };

const SIDES = [-0.5, 0.55, -0.7, 0.35, -0.3, 0.75, -0.6, 0.5];
const PULSES = [NOTE.G1, NOTE.A1, NOTE.BB1, NOTE.C2, NOTE.CS2, NOTE.D2, NOTE.E2, NOTE.FS2];
const LINES = [NOTE.D6, NOTE.A6, NOTE.FS6, NOTE.CS7, NOTE.D7, NOTE.A5, NOTE.E7, NOTE.FS7];
const CHORD = [[0, NOTE.D2, 0.34], [0.1, NOTE.A2, 0.25], [0.26, NOTE.D3, 0.2], [0.46, NOTE.FS3, 0.16], [0.7, NOTE.A3, 0.13], [0.95, NOTE.CS4, 0.09], [1.2, NOTE.E4, 0.06]];
const BLADES = [[-0.9, 0.72], [0.8, 1.05], [-0.5, 0.62], [0.95, 0.9], [0.3, 0.8], [-0.75, 1.15], [0.6, 0.68], [-0.2, 0.55]];

const vowel = { ooh: [{ frequency: 300, q: 5, level: 1 }, { frequency: 780, q: 8, level: 0.35 }, { frequency: 2200, q: 10, level: 0.06 }] };

export const temple = (at, { size, low, pan, length, send = 0.8, strike = size }) => [
  { kind: 'clip', at, clip: 'bell', speed: BELL, length, fadeIn: 0.006, fadeOut: 0.3, low: [[0, low], [0.3, low * 0.5], [length, low * 0.3]], gain: [[0, size], [0.22, size * 0.62], [length * 0.45, size * 0.3], [length, 0]], pan, send },
  { kind: 'made', at, pan, send, recipe: { noises: [{ filter: 'bandpass', from: 620, to: 260, q: 1.1, attack: 0.004, decay: 0.09, peak: 0.34 * strike }], bells: [{ from: NOTE.A3, ...GLASS, index: 0.8, decay: 0.6, peak: 0.17 * strike }, { from: NOTE.CS4 * 2, ...GLASS, decay: 0.3, peak: 0.07 * strike }] } },
  { kind: 'tone', at, length, pitch: NOTE.A1, voices: [1, [2, 0.5, 3]], gain: [[0, 0], [0.07, 0.24 * size], [length * 0.4, 0.09 * size], [length, 0]], pan },
];

export const nightWind = ({ at, length, from, gain, low, speed = 0.84 }) => ({ kind: 'clip', at, clip: 'wind', wide: 0.85, shift: 4.3, from, speed, length, fadeIn: length * 0.25, fadeOut: length * 0.2, high: 150, low, gain, send: 0.12 });

export const moonCut = (at, index) => {
  const share = index / (PULSES.length - 1);
  const pan = SIDES[index];
  const speed = 1 + share * 0.5;
  return [
    { kind: 'clip', at: at - 0.024 / speed, clip: `swing-${index + 1}`, speed, fadeIn: 0.003, fadeOut: 0.03, bus: 'close', gain: 0.95, pan: [[0, pan * 1.3], [0.18, -pan]], high: 220, send: 0.3 },
    { kind: 'clip', at: at - 0.004, clip: `slice-${1 + (index % 2)}`, speed: 1.2 + share * 0.4, length: 0.17, fadeIn: 0.002, fadeOut: 0.1, gain: 0.85, pan: -pan * 0.6, high: 700, send: 0.35 },
    { kind: 'made', at, pan, send: 0.6, recipe: { noises: [{ filter: 'highpass', from: 6800, attack: 0.001, decay: 0.05, peak: 0.55 }, { filter: 'bandpass', from: 7200, to: 1600, q: 0.8, attack: 0.003, decay: 0.15, peak: 0.42 }], bells: [{ from: LINES[index], ...STEEL, decay: 0.5, peak: 0.08 }] } },
  ];
};

export const boltAlong = (at, index, next) => {
  const share = index / (PULSES.length - 1);
  const pan = -SIDES[index] * 0.7;
  const length = Math.min(0.26, next - at + 0.04);
  return [
    { kind: 'clip', at, clip: 'strike', bus: 'close', speed: 1.5 + share * 0.2, from: 0.01, length: Math.min(0.13, length), fadeIn: 0.001, fadeOut: 0.07, high: 520, gain: 0.62 + share * 0.5, drive: 1.6, pan, send: 0.14 },
    { kind: 'clip', at: at + 0.004, clip: 'bolt', bus: 'close', speed: 1.35 + share * 0.35, from: (index * 0.29) % 0.95, length, fadeIn: 0.002, fadeOut: length * 0.6, high: 900, gain: 1 + share * 0.9, drive: 2, pan: [[0, pan], [length, -pan]], send: 0.12 },
  ];
};

export const thunderBreaks = (at) => [
  { kind: 'clip', at, clip: 'strike', bus: 'close', wide: 0.6, speed: 1, length: 1.3, fadeIn: 0.001, fadeOut: 0.95, gain: 0.95, drive: 1.3, send: 0.4 },
  { kind: 'clip', at: at + 0.02, clip: 'thunder', bus: 'close', wide: 0.8, speed: 0.82, length: 3.6, fadeIn: 0.004, fadeOut: 2.2, gain: [[0, 1], [0.6, 0.9], [1.8, 0.7], [3.6, 0]], drive: 1.6, pan: [[0, -0.2], [3.6, 0.3]], send: 0.35 },
  { kind: 'clip', at: at + 0.34, clip: 'strike', wide: 0.9, speed: 0.72, from: 0.05, length: 2.8, fadeIn: 0.02, fadeOut: 2.1, low: 2600, gain: [[0, 0.6], [2.8, 0]], pan: 0.3, send: 0.5 },
];

export const underCuts = (from, times, until) => {
  const beats = times.map((at, index) => ({ at: at - from, next: (times[index + 1] ?? until) - from, pitch: PULSES[index], power: 0.3 + index * 0.022 }));
  return {
    kind: 'tone', at: from, length: until - from, bus: 'close', drive: 1.8, voices: [1, [2, 0.4, 4], [3, 0.16]],
    pitch: beats.flatMap(({ at, next, pitch }) => [[at, pitch], [next - 0.012, pitch]]),
    gain: [[0, 0], ...beats.flatMap(({ at, next, power }) => [[at, power * 0.5], [at + 0.035, power], [next - 0.008, power * 0.5]]), [until - from, 0]],
  };
};

export const hangingLine = (at, index, until) => {
  const length = until - at;
  return { kind: 'tone', at, length, pitch: LINES[index], voices: [1, [2.003, 0.12]], throb: 0.35 + index * 0.13, depth: 0.5, pan: SIDES[index] * 1.2, gain: [[0, 0], [0.012, 0.045], [0.6, 0.012], [length - 0.45, 0.008], [length - 0.02, 0.02], [length, 0]], send: 0.45 };
};

export const sheathing = (at) => [
  { kind: 'clip', at, clip: 'sheathe', bus: 'close', from: 0.42, speed: 1.12, length: 0.76, fadeIn: 0.09, fadeOut: 0.16, high: 380, pan: [[0, 0.25], [0.76, 0.05]], gain: [[0, 2], [0.4, 3.6], [0.76, 2]], send: 0.2 },
  { kind: 'clip', at: at + 1, clip: 'sheathe', bus: 'close', from: 0.72, speed: 0.95, length: 0.5, fadeIn: 0.12, fadeOut: 0.14, high: 380, pan: [[0, 0.05], [0.5, -0.05]], gain: [[0, 2], [0.36, 3.8], [0.5, 2.4]], send: 0.2 },
  { kind: 'noise', at, length: 1.5, bus: 'close', pitch: [[0, 2300], [0.75, 3300], [1, 3100], [1.5, 4800]], q: 3.2, gain: [[0, 0], [0.15, 0.05], [0.6, 0.08], [0.78, 0.006], [1, 0.006], [1.3, 0.075], [1.5, 0]], send: 0.3 },
];

export const guardOpens = (at) => [
  { kind: 'clip', at, clip: 'thumb', bus: 'close', gain: 0.9, pan: -0.05, high: 220, send: 0.2 },
  { kind: 'clip', at: at + 0.014, clip: 'draw', bus: 'close', speed: 1.1, gain: 0.34, pan: 0.08, high: 900, send: 0.3 },
  { kind: 'clip', at: at + 0.012, clip: 'ring', bus: 'close', speed: NOTE.D7 / RING, fadeIn: 0.004, fadeOut: 0.3, gain: 0.13, pan: 0.05, send: 0.8 },
];

export const moonDies = (at, length) => [
  { kind: 'tone', at, length, pitch: [[0, NOTE.A6], [length, NOTE.A6 * 1.06]], voices: [1, [2.003, 0.3], [3.01, 0.12]], gain: [[0, 0], [0.1, 0.05], [length * 0.6, 0.03], [length, 0]], high: [[0, 300], [length, 1700]], throb: [[0, 5], [length, 11]], depth: 0.35, send: 0.4 },
  { kind: 'tone', at: at + 0.22, length: length - 0.1, pitch: [[0, 52], [length - 0.1, 34]], voices: [1, [2, 0.35, 4]], drive: 1.7, gain: [[0, 0], [0.2, 0.55], [length - 0.1, 0]] },
  { kind: 'noise', at, length, wide: 0.6, pitch: [[0, 1500], [length, 120]], q: 0.9, gain: [[0, 0], [0.08, 0.09], [length, 0]] },
];

export const homeClick = (at, length) => [
  { kind: 'clip', at: at - 0.01, clip: 'click', bus: 'close', length: length + 0.01, fadeIn: 0.0005, fadeOut: length * 0.5, gain: 1.05, high: 180 },
  { kind: 'clip', at: at - 0.01, clip: 'home', bus: 'close', from: 0.162, length: length + 0.01, fadeIn: 0.002, fadeOut: length * 0.5, gain: 0.55, high: 160 },
  { kind: 'made', at, bus: 'close', recipe: { tones: [{ type: 'triangle', from: 640, to: 470, attack: 0.001, decay: 0.035, peak: 0.26 }, { type: 'triangle', from: 1890, to: 1700, attack: 0.001, decay: 0.02, peak: 0.1 }] } },
];

export const steelRises = (at, length) => [
  { kind: 'clip', at, clip: 'ring', bus: 'close', wide: 0.5, shift: 0.02, from: 0.03, speed: 1.002, length, fadeIn: length * 0.8, fadeOut: 0.01, gain: 0.62, send: 0.25 },
  { kind: 'noise', at, length, wide: 0.8, pitch: [[0, 2600], [length, 8800]], q: 1.3, throb: [[0, 24], [length, 70]], depth: 0.6, gain: [[0, 0], [length * 0.6, 0.14], [length - 0.012, 0.5], [length, 0]], bus: 'close' },
  { kind: 'tone', at, length, bus: 'close', pitch: [[0, 38], [length, 66]], voices: [1, [2, 0.3, 4]], drive: 1.6, gain: [[0, 0], [length * 0.7, 0.18], [length - 0.02, 0.4], [length, 0]] },
];

export const inkTick = (at, index) => [
  { kind: 'clip', at, clip: `swing-${index + 2}`, bus: 'close', speed: 1.7, length: 0.09, fadeIn: 0.002, fadeOut: 0.05, gain: 0.34 + index * 0.08, pan: SIDES[index], high: 400 },
  { kind: 'made', at, bus: 'close', pan: SIDES[index], recipe: { noises: [{ filter: 'highpass', from: 5200, attack: 0.001, decay: 0.03, peak: 0.3 }], bells: [{ from: LINES[index], ...GLASS, decay: 0.12, peak: 0.06 }] } },
];

export const nightOpens = (at) => [
  { kind: 'clip', at, clip: 'thunder-crack', bus: 'close', speed: 1.65, from: 0.15, length: 0.8, fadeIn: 0.002, fadeOut: 0.62, high: 620, gain: 1.05, drive: 1.6, send: 0.45 },
  { kind: 'made', at, bus: 'close', send: 0.35, recipe: { drive: 1.8, noises: [{ filter: 'highpass', from: 3400, attack: 0.001, decay: 0.2, peak: 1.7 }, { filter: 'bandpass', from: 1700, to: 300, q: 0.5, attack: 0.002, decay: 0.36, peak: 0.7 }, { filter: 'lowpass', from: 1300, to: 80, q: 0.6, attack: 0.004, decay: 0.7, peak: 0.6 }] } },
  ...BLADES.map(([pan, speed], index) => ({ kind: 'clip', at: at + index * 0.011, clip: `swing-${index + 1}`, bus: 'close', speed, fadeIn: 0.002, fadeOut: 0.08, gain: 0.75, pan, high: 240, send: 0.4 })),
  { kind: 'clip', at: at + 0.006, clip: 'sweep-1', bus: 'close', speed: 0.8, gain: 0.6, pan: -0.55, high: 900, send: 0.5 },
  { kind: 'clip', at: at + 0.045, clip: 'sweep-2', bus: 'close', speed: 0.62, gain: 0.5, pan: 0.6, high: 900, send: 0.5 },
  { kind: 'clip', at: at + 0.004, clip: 'clash-1', bus: 'close', speed: 0.5, gain: 0.5, pan: -0.3, high: 300, send: 0.7 },
  { kind: 'clip', at: at + 0.02, clip: 'clash-4', bus: 'close', speed: 0.6, gain: 0.45, pan: 0.35, high: 300, send: 0.7 },
  ...[[NOTE.D5, 0.4, -0.2], [NOTE.A5, 0.3, 0.3], [NOTE.D6, 0.2, -0.45]].map(([pitch, gain, pan]) => ({ kind: 'clip', at: at + 0.01, clip: 'ring', speed: pitch / RING, fadeIn: 0.006, fadeOut: 1, gain, pan, send: 0.8 })),
  { kind: 'tone', at, length: 2.4, bus: 'close', pitch: [[0, 58], [0.9, 41], [2.4, 33]], voices: [1, [1.5, 0.25, 5], [2, 0.3, -6]], drive: 1.7, gain: [[0, 0], [0.034, 0.85], [0.4, 0.5], [1.1, 0.16], [2.4, 0]] },
  { kind: 'noise', at, length: 1.2, wide: 0.95, filter: 'highpass', pitch: [[0, 2000], [1.2, 5200]], gain: [[0, 0], [0.005, 0.6], [0.18, 0.2], [1.2, 0]], bus: 'close', send: 0.35 },
  { kind: 'clip', at: at + 0.02, clip: 'ice-break', speed: 0.72, length: 2.4, fadeIn: 0.02, fadeOut: 1.9, gain: [[0, 0.85], [0.5, 0.45], [2.4, 0]], drive: 1.6, pan: -0.25, send: 0.35 },
  { kind: 'clip', at: at + 0.01, clip: 'shatter-1', speed: 0.7, gain: 0.4, pan: 0.5, send: 0.5 },
  { kind: 'clip', at: at + 0.05, clip: 'shatter-2', speed: 0.6, gain: 0.32, pan: -0.55, send: 0.5 },
  { kind: 'clip', at: at + 0.015, clip: 'rockslide', from: 0.02, speed: 0.78, length: 1.2, fadeIn: 0.004, fadeOut: 0.95, bus: 'close', gain: 0.95, drive: 1.5, pan: 0.2, send: 0.3 },
  { kind: 'clip', at: at + 0.05, clip: 'rockslide', from: 4.1, speed: 1.1, length: 0.9, fadeIn: 0.01, fadeOut: 0.75, bus: 'close', gain: 0.6, pan: -0.5, send: 0.3 },
];

export const skySplits = (at) => [
  { kind: 'grains', at: at + 0.12, length: 1.2, clip: 'ice-cracks', count: 34, lean: 0.9, grain: [0.05, 0.2], speeds: [2.2, 5.5], levels: [0.2, 0.75], high: 320, send: 0.5, drive: 1.5 },
  { kind: 'clip', at: at + 0.3, clip: 'ice-groan', speed: 0.85, from: 2.4, length: 2, fadeIn: 0.5, fadeOut: 1.2, gain: 0.24, drive: 2.2, pan: [[0, -0.4], [2.2, 0.4]], send: 0.35 },
  { kind: 'clip', at: at + 0.25, clip: 'ice-howl', speed: 0.36, from: 1.6, length: 2.6, fadeIn: 0.5, fadeOut: 1.5, gain: 0.26, pan: [[0, 0.5], [2.6, -0.3]], send: 0.9 },
  { kind: 'clip', at: at + 0.7, clip: 'lake-song', wide: 0.9, shift: 1.1, speed: 0.52, from: 0.3, length: 3.2, fadeIn: 1, fadeOut: 1.7, high: 170, gain: 0.34, send: 0.9 },
];

export const stonesFall = (at) => [
  { kind: 'grains', at: at + 0.25, length: 1.9, clip: 'rockslide', count: 44, lean: 1.3, grain: [0.06, 0.24], speeds: [1, 2.6], levels: [0.07, 0.3], reach: 7.6, high: 600, send: 0.4 },
  { kind: 'grains', at: at + 0.3, length: 1.7, clip: 'rockslide', count: 14, lean: 1.2, grain: [0.2, 0.5], speeds: [0.45, 0.9], levels: [0.08, 0.24], reach: 7.4, send: 0.35 },
];

export const waterReturns = (at, length) => ({ kind: 'clip', at, clip: 'water', wide: 0.9, shift: 0.3, speed: 0.8, length, fadeIn: length * 0.25, fadeOut: length * 0.5, low: [[0, 900], [length * 0.4, 4600], [length, 1300]], gain: 0.16, send: 0.25 });

export const moonChord = (at, length) => [
  ...CHORD.map(([late, pitch, level], index) => ({ kind: 'tone', at: at + late, length: length - late, type: 'triangle', pitch, voices: [[1, 1, -6], [1, 1, 6], [2, 0.16, 3]], low: [[0, 420], [1.2, 1500], [length - late, 500]], pan: (index % 2 ? 1 : -1) * 0.12 * index, gain: [[0, 0], [0.8, level * 0.5], [1.7, level * 0.42], [length - late, 0]], send: 0.45 })),
  { kind: 'made', at: at + 0.1, send: 0.9, recipe: { choirs: [{ notes: [NOTE.D3, NOTE.A3, NOTE.CS4, NOTE.FS4], vowel: vowel.ooh, attack: 1.1, hold: 0.4, decay: length - 1.7, peak: 0.3 }] } },
  { kind: 'made', at: at + 0.3, send: 1, recipe: { runs: [{ notes: [NOTE.A6, NOTE.D7, NOTE.FS7, NOTE.CS7, NOTE.A7, NOTE.FS7, NOTE.D7], gap: 0.17, jitter: 0.5, voice: { ...GLASS, kind: 'bell', decay: 0.8, peak: 0.016 } }] } },
];
