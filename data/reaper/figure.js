import { REAPER_SCYTHES } from './scythe.js';

const INK = '#17100f';
const HAND = '#cbbfb2';

const strip = (settings) => ({ ink: INK, line: 2, end: 'torn', ...settings });

export const REAPER_CLASS_COLOR = '#6f696b';

export const REAPER_FIGURES = {
  base: {
    scythe: REAPER_SCYTHES.base,
    body: { shade: '#4f4a4d', light: '#8f8889', wrap: '#b8ab98' },
    sleeve: { color: '#5d575a', shade: '#454044', wrap: '#b8ab98' },
    hand: HAND,
    foot: { color: '#2a2325', wrap: '#a5988a' },
    hood: { radius: 17, color: '#4a4548', shade: '#322e31', light: '#77706f', point: 20 },
    face: { eyes: '#efe6d8', bandage: '#c4b7a4' },
    cloth: [
      strip({ at: [-14, 5], length: 58, segments: 9, width: [7, 9], belly: 3, color: '#b8ab98', shade: '#8f8374', light: '#ddd2bf', hang: 0.3, seed: 3 }),
      strip({ at: [-13, -6], length: 40, segments: 7, width: [6, 7], belly: 2, color: '#a89b88', shade: '#80745f', light: '#cfc3ae', hang: -0.4, stiff: 58, seed: 8 }),
    ],
  },
  laughing: {
    scythe: REAPER_SCYTHES.laughing,
    body: { shade: '#241f22', light: '#5a5053', wrap: '#c4b7a4' },
    sleeve: { color: '#c4b7a4', shade: '#958973', wrap: '#5a1118' },
    hand: HAND,
    foot: { color: '#1c1618', wrap: '#a5988a' },
    hood: { radius: 17, color: '#2f292c', shade: '#1d181b', light: '#5f5558', point: 23 },
    face: { eyes: '#f4ead8', bandage: '#c4b7a4' },
    cloth: [
      strip({ at: [-9, 11], length: 66, segments: 9, width: [20, 27], belly: 4, color: '#35292d', shade: '#221a1d', light: '#5b4a4e', hang: 0.2, sway: 0.8, stiff: 56, drag: 7, seed: 12 }),
      strip({ at: [-9, -11], length: 60, segments: 9, width: [19, 25], belly: 4, color: '#3c2f33', shade: '#271e21', light: '#64525a', hang: -0.2, sway: 0.8, stiff: 56, drag: 7, seed: 17 }),
      strip({ at: [-15, 2], length: 70, segments: 11, width: [5, 6], belly: 3, color: '#b8ab98', shade: '#8f8374', light: '#ddd2bf', hang: 0.08, seed: 21 }),
    ],
  },
  psycho: {
    scythe: REAPER_SCYTHES.psycho,
    body: { shade: '#171214', light: '#4c4144', wrap: '#6d1820' },
    sleeve: { color: '#2e2528', shade: '#1d1719', wrap: '#c4b7a4' },
    hand: HAND,
    foot: { color: '#120d0f', wrap: '#6d1820' },
    chains: { color: '#8d8587', links: [[-16, 13, 7], [-19, -9, 6]] },
    hood: { radius: 17.5, color: '#1f191c', shade: '#110d0f', light: '#4f4448', point: 27 },
    face: { eyes: '#f4ead8', bandage: '#c4b7a4', one: '#e8f0ef', glow: '#cfe4e6' },
    cloth: [
      strip({ at: [-9, 12], length: 82, segments: 11, width: [22, 30], belly: 5, color: '#241c1f', shade: '#150f12', light: '#4a3d41', hang: 0.24, sway: 0.9, stiff: 50, drag: 7, seed: 31 }),
      strip({ at: [-9, -12], length: 74, segments: 10, width: [20, 27], belly: 5, color: '#2a2125', shade: '#181215', light: '#514448', hang: -0.24, sway: 0.9, stiff: 50, drag: 7, seed: 36 }),
      strip({ at: [-15, 0], length: 66, segments: 10, width: [12, 15], belly: 3, color: '#5a1118', shade: '#3a0a10', light: '#8a2430', hang: 0, seed: 40 }),
    ],
  },
  death: {
    scythe: REAPER_SCYTHES.death,
    body: { shade: '#a79c8d', light: '#f6efe3', wrap: '#4a0d14' },
    sleeve: { color: '#cfc4b3', shade: '#a19684', wrap: '#4a0d14' },
    hand: '#e6dccd',
    foot: { color: '#120d0f', wrap: '#cfc4b3' },
    halo: { radius: 40, back: 12, blades: 7, gap: [2, 5], color: '#e9e0d2', edge: '#17100f', length: 21, spin: 0.09 },
    hood: { radius: 17.5, color: '#191315', shade: '#0b0809', light: '#4a3f43', point: 29 },
    face: { eyes: '#f7efe0', bandage: '#d8cdbd', one: '#f4fbfb', glow: '#dfeff0' },
    cloth: [
      strip({ at: [-12, 10], length: 100, segments: 14, width: [8, 6], belly: 6, color: '#d8cdbd', shade: '#a89d8c', light: '#fbf5ea', hang: 0.34, sway: 1.7, stiff: 28, seed: 51 }),
      strip({ at: [-12, -10], length: 100, segments: 14, width: [8, 6], belly: 6, color: '#cfc4b3', shade: '#9e9382', light: '#f3ecdf', hang: -0.34, sway: 1.7, stiff: 28, seed: 57 }),
      strip({ at: [-13, 0], length: 84, segments: 12, width: [24, 31], belly: 5, color: '#1d1618', shade: '#0e090b', light: '#4a3c40', hang: 0, sway: 1.1, stiff: 42, drag: 6, seed: 62 }),
    ],
  },
};

export const REAPER_BODY = {
  ink: INK,
  dark: '#0c0809',
  streak: { along: 1.3, across: 0.8 },
  eye: { x: 14.5, y: -5.2 },
  jolt: { lean: 4.5, turn: 0.05, pole: 0.07 },
  guard: { line: 2, offset: 8, opacity: 0.75, color: '#efe6d8' },
  wild: { eyes: '#ff4a55', trail: '#c2313c', drip: '#7d101c', outline: { color: '#4a0710', width: 4.2, rate: 31, size: 1.3 }, last: 2, flicker: 9 },
};
