const INK = '#17122b';
const HAND = '#ded6ee';

const blade = (colors = {}, sheath = {}) => ({
  length: 86,
  width: [6.2, 5],
  point: 0.9,
  curve: 8.5,
  outline: 1.7,
  handle: { length: 27, width: 6.4, wraps: 5 },
  guard: { width: 4.2, length: 15 },
  sheath: { length: 82, width: 7.4, bands: [{ at: 0.03, size: 4, color: '#8a83b2' }, { at: 0.2, size: 3, color: '#8a83b2' }], ...sheath },
  colors: { outline: INK, steel: '#cfd0e6', edge: '#ffffff', spine: '#8580a6', handle: '#28213f', wrap: '#cbc3e8', metal: '#b9b4d6', guard: '#3d3560', sheath: '#3a3259', sheathLight: '#6a5f97', glow: '#c7b8ff', ...colors },
});

const strip = (settings) => ({ ink: INK, line: 2, ...settings });

export const KATANA_FIGURES = {
  base: {
    blade: blade(),
    body: { shade: '#544996', light: '#8478cc', collar: '#d8d0ee', sash: '#2c2446' },
    sleeve: { color: '#5e52a3', shade: '#4a4087', cuff: '#d8d0ee' },
    hand: HAND,
    foot: { color: '#2c2446', sole: '#b9aecf' },
    cloth: [
      strip({ at: [-13, 4], length: 60, segments: 9, width: [8, 10], belly: 3, end: 'torn', color: '#cfc7e6', shade: '#a79dcb', light: '#eeeaf9', hang: 0.28, seed: 3 }),
      strip({ at: [-12, -3], length: 42, segments: 7, width: [7, 9], belly: 2, end: 'torn', color: '#bfb5dc', shade: '#988dc0', light: '#e4def4', hang: -0.42, stiff: 60, seed: 8 }),
    ],
    head: 'hat',
    hat: { radius: 18.5, color: '#d2c8bd', shade: '#a99d96', light: '#efe8de', rim: '#7d7276', lines: 22, seed: 5 },
  },
  duelist: {
    blade: blade({ sheath: '#1d1733', sheathLight: '#564b80', wrap: '#e6e0f8', guard: '#4a3f75' }, { bands: [{ at: 0.03, size: 5, color: '#cfc8ea' }, { at: 0.18, size: 2.5, color: '#cfc8ea' }, { at: 0.24, size: 2.5, color: '#cfc8ea' }] }),
    body: { shade: '#8a7ec9', light: '#c9c0f2', collar: '#2c2446', sash: '#2c2446' },
    sleeve: { color: '#9a8fd4', shade: '#7f73ba', cuff: '#2c2446' },
    hand: HAND,
    foot: { color: '#2c2446', sole: '#cfc6e4' },
    cloth: [
      strip({ at: [-13, 6], length: 74, segments: 11, width: [9, 11], belly: 4, end: 'swallow', color: '#4b3f86', shade: '#352b66', light: '#8175c4', hang: 0.22, seed: 4 }),
      strip({ at: [-13, -4], length: 60, segments: 9, width: [8, 10], belly: 3, end: 'swallow', color: '#5b4e9b', shade: '#42377a', light: '#9489d3', hang: -0.24, stiff: 50, seed: 9 }),
    ],
    head: 'hair',
    hair: { radius: 15.5, color: '#2a2245', shade: '#1b1530', light: '#5d5190', tie: '#dcd4f6', tail: strip({ at: [-14, 0], length: 47, segments: 8, width: [8, 4], belly: 8, end: 'round', color: '#2a2245', shade: '#1b1530', light: '#6a5e9f', hang: 0.1, stiff: 58, seed: 6 }) },
  },
  blademaster: {
    blade: blade({ steel: '#dadcf0', sheath: '#e6e1f5', sheathLight: '#ffffff', handle: '#1d1733', wrap: '#b9a8ff', metal: '#e6e1f5', guard: '#6d5fae' }, { bands: [{ at: 0.03, size: 6, color: '#6d5fae' }, { at: 0.5, size: 2, color: '#6d5fae' }, { at: 0.55, size: 2, color: '#6d5fae' }, { at: 0.97, size: 6, color: '#6d5fae' }] }),
    body: { shade: '#241d44', light: '#5a4f8f', collar: '#d9d2f2', sash: '#8f82cc' },
    sleeve: { color: '#3b3368', shade: '#2a234d', cuff: '#d9d2f2' },
    hand: HAND,
    foot: { color: '#1d1733', sole: '#cfc6e4' },
    cloth: [
      strip({ at: [-9, -15], length: 54, segments: 8, width: [23, 32], belly: 4, end: 'cut', color: '#d6cff0', shade: '#a99ed6', light: '#ffffff', hang: -0.1, sway: 0.7, stiff: 60, drag: 7, seed: 12 }),
    ],
    plate: { at: [2, -17], radius: 9.5, color: '#dcd8ee', shade: '#9d96c2', light: '#ffffff' },
    head: 'hair',
    hair: { radius: 15.5, color: '#1f1937', shade: '#120e24', light: '#554a88', tie: '#efeaff', pin: '#f4f0ff', tail: strip({ at: [-14, 1], length: 58, segments: 9, width: [8, 4], belly: 10, end: 'round', color: '#1f1937', shade: '#120e24', light: '#6156a0', hang: 0.16, stiff: 52, seed: 7 }) },
  },
  kensei: {
    blade: blade({ steel: '#efeaff', edge: '#ffffff', spine: '#b9a8ff', sheath: '#f1edff', sheathLight: '#ffffff', handle: '#3a2f6a', wrap: '#ffffff', metal: '#ffffff', guard: '#8f7ff0' }, { bands: [{ at: 0.03, size: 6, color: '#8f7ff0' }, { at: 0.33, size: 2, color: '#8f7ff0' }, { at: 0.66, size: 2, color: '#8f7ff0' }, { at: 0.97, size: 6, color: '#8f7ff0' }] }),
    glow: 0.55,
    body: { shade: '#a998e8', light: '#f6f2ff', collar: '#3a2f6a', sash: '#3a2f6a' },
    sleeve: { color: '#cbb9fb', shade: '#a998e8', cuff: '#3a2f6a' },
    hand: '#f3eefc',
    foot: { color: '#3a2f6a', sole: '#efe9ff' },
    halo: { radius: 37, back: 13, color: '#f4f0ff', edge: '#a894ff', line: 4.5, gaps: [[0.32, 0.2], [2.7, 0.12], [4.35, 0.3]], spin: 0.12 },
    cloth: [
      strip({ at: [-13, 9], length: 96, segments: 13, width: [7, 5], belly: 7, end: 'swallow', color: '#efeaff', shade: '#bfb0f5', light: '#ffffff', hang: 0.3, sway: 1.5, stiff: 34, seed: 21 }),
      strip({ at: [-13, -9], length: 96, segments: 13, width: [7, 5], belly: 7, end: 'swallow', color: '#e2daff', shade: '#ad9cf0', light: '#ffffff', hang: -0.3, sway: 1.5, stiff: 34, seed: 25 }),
    ],
    plate: { at: [2, -17], radius: 9, color: '#ffffff', shade: '#bfb0f5', light: '#ffffff' },
    head: 'hair',
    hair: { radius: 15.5, color: '#f3efff', shade: '#c3b5f2', light: '#ffffff', tie: '#5a49b8', pin: '#7a68e0', tail: strip({ at: [-14, 0], length: 70, segments: 10, width: [8, 4], belly: 11, end: 'round', color: '#f3efff', shade: '#c3b5f2', light: '#ffffff', hang: 0.08, stiff: 46, seed: 30 }) },
  },
};

export const KATANA_BODY = { ink: INK, calm: 2, glint: 0.3, shine: 0.4, streak: { along: 1.26, across: 0.84 } };

export const KATANA_CLASS_COLOR = '#6b5fb0';
