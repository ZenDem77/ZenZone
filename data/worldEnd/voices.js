export const VOWELS = {
  aah: [{ frequency: 640, q: 6, level: 1 }, { frequency: 1080, q: 8, level: 0.55 }, { frequency: 2500, q: 10, level: 0.2 }],
  ooh: [{ frequency: 300, q: 5, level: 1 }, { frequency: 780, q: 8, level: 0.35 }, { frequency: 2200, q: 10, level: 0.06 }],
};

export const worldHum = ({ at, length, from, to, pan, throb, peak, gain, low = [320, 1100] }) => ({
  kind: 'tone', at, length, type: 'triangle', pan, send: 0.22, drive: 1.8, depth: 0.75,
  pitch: [[0, from], [length, to]],
  voices: [1, [2, 0.55, 5], [3, 0.36, -6], [4, 0.2, 7], [6, 0.12, -4]],
  low: [[0, low[0]], [length, low[1]]],
  throb: throb.map(([time, rate]) => [time * length, rate]),
  gain: gain ?? [[0, 0], [length * 0.25, peak * 0.4], [length, peak]],
});

export const heartbeat = (at, level = 1) => [
  { kind: 'made', bus: 'close', at, level, recipe: { tones: [{ from: 58, to: 47, attack: 0.012, decay: 0.2, peak: 0.95 }, { from: 52, to: 43, start: 0.19, attack: 0.012, decay: 0.24, peak: 0.7 }, { type: 'triangle', from: 116, to: 92, attack: 0.012, decay: 0.12, peak: 0.24 }, { type: 'triangle', from: 104, to: 84, start: 0.19, attack: 0.012, decay: 0.13, peak: 0.17 }] } },
];

export const goldRing = (at, length) => [
  { kind: 'tone', bus: 'close', at, length: length + 0.05, send: 0.5, pitch: [[0, 880], [length, 1174.7]], voices: [1, [1.5, 0.5, 4], [2, 0.35, -5], [3, 0.16, 3]], throb: [[0, 6], [length, 22]], depth: 0.6, gain: [[0, 0], [length * 0.85, 0.11], [length, 0]] },
  { kind: 'made', bus: 'close', at: at + 0.02, send: 0.6, recipe: { bells: [{ from: 1760, ratio: 1.41, index: 1.1, attack: 0.004, decay: 0.7, peak: 0.09 }] } },
];

export const inkHit = (at, index, heavy) => [
  { kind: 'made', at, send: 0.16, pan: (index % 3 - 1) * 0.35, recipe: { drive: 1.6, noises: [{ filter: 'bandpass', from: 3600 - index * 90, to: 700, q: 0.6, attack: 0.001, decay: heavy ? 0.13 : 0.08, peak: heavy ? 1.1 : 0.7 }, { filter: 'highpass', from: 5200, attack: 0.001, decay: 0.03, peak: 0.5 }], bells: [{ from: 370 * 1.06 ** index, ratio: 2.76, index: 2.4, attack: 0.001, decay: 0.16, peak: heavy ? 0.17 : 0.08 }] } },
  ...(heavy ? [{ kind: 'tone', at, length: 0.3, pitch: [[0, 74], [0.3, 66]], voices: [1, [2, 0.4]], drive: 2.4, gain: [[0, 0], [0.032, 0.62], [0.3, 0]] }] : []),
];

export const worldBreak = (at, size = 1) => [
  { kind: 'clip', at, clip: 'thunder-crack', speed: 1.25, from: 0.1, length: 1.4, fadeIn: 0.004, fadeOut: 1.1, high: 500, gain: 1.7 * size, drive: 2, send: 0.4 },
  { kind: 'made', at, send: 0.35, recipe: { gain: size, drive: 2, noises: [{ filter: 'highpass', from: 1500, attack: 0.002, decay: 0.34, peak: 0.6 }, { filter: 'bandpass', from: 900, to: 160, q: 0.5, attack: 0.004, decay: 1.2, peak: 0.75 }], crackles: [{ filter: 'bandpass', from: 2600, to: 900, q: 0.5, speed: 0.6, attack: 0.02, decay: 2.8, peak: 0.95 }] } },
  { kind: 'noise', at, length: 4.2, pitch: [[0, 2400], [0.8, 1300], [4.2, 420]], q: 0.45, throb: [[0, 23], [4.2, 5]], depth: 0.7, gain: [[0, 0], [0.03, 0.5 * size], [0.9, 0.24 * size], [4.2, 0]], send: 0.3 },
  { kind: 'grains', at: at + 0.08, length: 3, clip: 'rockslide', count: 34, lean: 1.5, grain: [0.08, 0.3], speeds: [1, 2.3], levels: [0.3, 1], reach: 7.6, high: 300, send: 0.3, drive: 1.6 },
  { kind: 'tone', at, length: 5.6, type: 'sine', pitch: [[0, 50], [1.6, 46], [5.6, 36]], voices: [1, [1.5, 0.35, 6], [2, 0.3, -8]], drive: 1.5, throb: [[0, 4.6], [2.5, 2.4], [5.6, 1.2]], depth: 0.34, gain: [[0, 0], [0.045, 1.05 * size], [0.7, 0.92 * size], [2.4, 0.5 * size], [5.6, 0]] },
  { kind: 'tone', at, length: 4, type: 'sawtooth', pitch: [[0, 100], [4, 74]], voices: [1, [1.02, 0.8], [1.5, 0.45]], drive: 5, low: [[0, 560], [1.2, 260], [4, 110]], throb: [[0, 9], [4, 2.6]], depth: 0.5, gain: [[0, 0], [0.04, 0.4 * size], [1, 0.27 * size], [4, 0]], send: 0.25 },
  { kind: 'noise', at, length: 5.5, filter: 'lowpass', pitch: [[0, 520], [0.5, 210], [5.5, 58]], q: 0.8, drive: 2, throb: [[0, 7], [5.5, 1.6]], depth: 0.45, gain: [[0, 0], [0.035, 1 * size], [0.9, 0.66 * size], [5.5, 0]], send: 0.3 },
  { kind: 'clip', at, clip: 'ice-break', speed: 0.62, length: 7, fadeIn: 0.03, fadeOut: 4, gain: 1.05 * size, drive: 1.8, send: 0.35 },
  { kind: 'clip', at: at + 0.12, clip: 'thunder-roll', speed: 0.6, from: 0.6, length: 6, fadeIn: 0.3, fadeOut: 3.5, gain: 0.9 * size, pan: [[0, -0.5], [6, 0.4]], send: 0.3 },
  { kind: 'clip', at: at + 0.05, clip: 'ice-howl', speed: 0.3, from: 1.4, length: 4.5, fadeIn: 0.2, fadeOut: 3, gain: 0.45 * size, drive: 2, send: 0.6 },
  { kind: 'grains', at: at + 0.1, length: 3.6, clip: 'rockslide', count: 26, lean: 1.4, grain: [0.25, 0.7], speeds: [0.32, 0.8], levels: [0.25, 1], reach: 7.4, send: 0.35, drive: 1.4 },
];
