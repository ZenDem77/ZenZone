import { DAGGER_LOOKS } from './dagger/looks.js';
import { KATANA_LOOKS } from './katana/looks.js';
import { MAGE_LOOKS } from './mage/looks.js';
import { REAPER_LOOKS } from './reaper/looks.js';
import { SUMMON_LOOKS } from './summonLooks.js';

const DARK = '#1f2a3a';

const wing = (scale, fill, trim) => [
  { shape: 'blob', at: [-0.35, 0.7], mirror: true, flap: { rate: 0.5, angle: 0.09 }, fill, points: [[0.2, -0.1], [0.1, 0.55 * scale], [-0.35, 1.25 * scale], [-0.75, 1.5 * scale], [-0.62, 0.95 * scale], [-0.85, 0.85 * scale], [-0.6, 0.45 * scale], [-0.65, 0.25 * scale], [-0.25, -0.05]] },
  { shape: 'line', at: [-0.35, 0.7], mirror: true, flap: { rate: 0.5, angle: 0.09 }, stroke: trim, width: 2, points: [[0, 0.1], [-0.25, 0.75 * scale], [-0.6, 1.2 * scale]] },
];

const horn = (length, fill) => ({ shape: 'blob', stance: 'horn', size: length, mirror: true, fill, points: [[0.18, 0.5], [-0.12, 0.62], [0, 0.95], [0.3, 0.6 + length * 0.55], [0.3 + length, 0.5 + length * 0.5], [0.4 + length * 0.4, 0.42 + length * 0.4], [0.3, 0.7]] });

const helm = (fill) => ({ shape: 'symmetric', fill, points: [[0.72, 0], [0.62, 0.42], [0.2, 0.66], [-0.4, 0.6], [-0.76, 0.3], [-0.8, 0]] });

const hood = (fill, tip = -1.15) => ({ shape: 'symmetric', stance: 'hood', size: -tip - 1, fill, points: [[0.34, 0], [0.62, 0.36], [0.4, 0.82], [-0.2, 0.86], [-0.72, 0.48], [tip, 0.06], [tip - 0.1, 0]] });

const quiver = (fill, feather, y = 0.55) => [
  { shape: 'line', at: [-0.55, y], points: [[-0.1, 0], [-1, 0.42]], stroke: DARK, width: 13, edge: true },
  { shape: 'line', stance: 'quiver', at: [-0.55, y], points: [[-0.1, 0], [-1, 0.42]], stroke: fill, width: 8 },
  { shape: 'poly', stance: 'quiver', at: [-0.55, y], fill: feather, points: [[-0.95, 0.4], [-1.25, 0.28], [-1.41, 0.5], [-1.31, 0.74], [-1.05, 0.64]] },
];

export const CLASS_LOOKS = {
  ...SUMMON_LOOKS,
  ...MAGE_LOOKS,
  ...KATANA_LOOKS,
  ...REAPER_LOOKS,
  ...DAGGER_LOOKS,
  knight: {
    color: '#3f7fd8',
    accent: '#7ab8ff',
    cape: { width: 0.72, flare: 0.92, length: 1.75, color: '#2a56a6', trim: '#c9d8ea', trimWidth: 3 },
    under: [{ shape: 'circle', x: -0.1, y: 0.92, r: 0.42, mirror: true, fill: '#aebfd1' }],
    over: [
      helm('#c9d6e4'),
      { shape: 'line', points: [[0.5, -0.4], [0.64, 0], [0.5, 0.4]], stroke: DARK, width: 5 },
      { shape: 'line', points: [[0.42, 0], [-0.72, 0]], stroke: '#3f7fd8', width: 5 },
    ],
    weapon: {
      hand: { distance: 0.95, radius: 0.28, color: '#aebfd1' },
      pommel: { color: '#7d93ac' },
      guard: { color: '#7d93ac', width: 1.4 },
      grip: { color: '#24427c', wrapColor: '#5f86c9' },
      blade: { profile: [[0, 0.3], [0.78, 0.3], [1, 0]], upperColor: '#f4f8ff', lowerColor: '#b7c8dc', fuller: { color: '#5f86c9', width: 3 } },
      trail: { rim: '#ffffff', light: '#dcecff', mid: '#9cc6ff', deep: '#5a95ea', accent: '#2f62bd' },
    },
  },
  paladin: {
    color: '#eaf3ff',
    accent: '#9fd8ff',
    cape: { width: 0.78, flare: 1.15, length: 2.15, color: '#f4f8ff', trim: '#58b4f5', trimWidth: 5 },
    under: [
      { shape: 'circle', x: -0.1, y: 0.96, r: 0.5, mirror: true, fill: '#dbe8f6' },
      { shape: 'circle', x: -0.1, y: 0.98, r: 0.24, mirror: true, fill: '#58b4f5', stroke: null },
    ],
    over: [
      helm('#f7fbff'),
      { shape: 'blob', stance: 'crest', mirror: true, fill: '#ffffff', points: [[0.1, 0.5], [-0.3, 0.55], [-0.95, 1.05], [-1.2, 0.92], [-0.95, 0.75], [-1.05, 0.6], [-0.7, 0.5], [-0.4, 0.35]] },
      { shape: 'line', points: [[0.48, 0], [0.12, 0]], stroke: '#58b4f5', width: 6 },
      { shape: 'line', points: [[0.3, -0.2], [0.3, 0.2]], stroke: '#58b4f5', width: 5 },
    ],
    aura: { stance: 'halo', parts: [{ shape: 'arc', r: 1.62, start: 0, end: 5.4, stroke: '#9fd8ff', width: 2.5, spin: 0.5, opacity: 0.75 }] },
    weapon: {
      hand: { distance: 0.95, radius: 0.28, color: '#dbe8f6' },
      pommel: { color: '#58b4f5' },
      guard: { color: '#dbe8f6', width: 1.7 },
      grip: { color: '#2f6fa8', wrapColor: '#9fd8ff' },
      blade: { profile: [[0, 0.24], [0.12, 0.36], [0.72, 0.32], [0.84, 0.4], [1, 0]], upperColor: '#ffffff', lowerColor: '#d4e9fb', fuller: { color: '#58b4f5', width: 5 } },
      trail: { rim: '#ffffff', light: '#f1faff', mid: '#c4e9ff', deep: '#7fcbfa', accent: '#4aa5e4' },
    },
  },
  dawnbringer: {
    color: '#fff0f0',
    accent: '#ffc7ae',
    cape: { width: 0.8, flare: 1.25, length: 2.3, color: '#ffe3d6', trim: '#8fd0ff', trimWidth: 5 },
    under: [...wing(1.3, '#fffaf5', '#ffb79c'), { shape: 'circle', x: -0.1, y: 0.96, r: 0.48, mirror: true, fill: '#ffe9de' }],
    over: [
      helm('#ffffff'),
      { shape: 'rays', count: 8, from: 0.2, to: [0.52, 0.36], spread: 0.3, fill: '#ff9f86', stroke: null },
      { shape: 'circle', r: 0.2, fill: '#ffffff', stroke: '#ff9f86', width: 2.5 },
    ],
    aura: {
      stance: 'halo',
      parts: [
        { shape: 'rays', count: 12, from: 1.72, to: [2.25, 1.95], spread: 0.09, spin: 0.25, fill: '#ffd9c7', stroke: null, opacity: 0.8, glow: { radius: 2.8, color: '#ffd9c7', opacity: 0.45 } },
        { shape: 'circle', r: 1.68, stroke: '#ffffff', width: 2.5, opacity: 0.9 },
      ],
    },
    weapon: {
      hand: { distance: 0.95, radius: 0.28, color: '#ffe9de' },
      pommel: { color: '#ff9f86' },
      guard: { color: '#ffffff', width: 1.95 },
      grip: { color: '#b86a5a', wrapColor: '#ffd9c7' },
      blade: { profile: [[0, 0.22], [0.1, 0.42], [0.2, 0.3], [0.74, 0.34], [0.86, 0.46], [1, 0]], upperColor: '#ffffff', lowerColor: '#ffe6da', fuller: { color: '#ff9f86', width: 6 } },
      trail: { rim: '#ffffff', light: '#fff6f0', mid: '#ffdccb', deep: '#ffb79c', accent: '#8fd0ff' },
    },
  },
  barbarian: {
    color: '#dd9660',
    accent: '#ffb27a',
    under: [{ shape: 'rays', count: 15, from: 0.92, to: [1.42, 1.28, 1.36], spread: 0.24, fill: '#7a553f' }],
    over: [
      horn(0.55, '#f2e6cc'),
      { shape: 'symmetric', fill: '#8a6248', points: [[0.5, 0], [0.42, 0.44], [0, 0.62], [-0.5, 0.45], [-0.66, 0]] },
      { shape: 'line', points: [[0.4, -0.34], [0.5, 0], [0.4, 0.34]], stroke: '#c9b59a', width: 5 },
    ],
    weapon: {
      pommel: { color: '#8a8f98' },
      guard: { color: '#6d4a35', width: 0.42 },
      grip: { color: '#6d4a35', wrapColor: '#b98a62' },
      blade: { profile: [[0, 0.1], [0.5, 0.1], [0.56, 0.2, 0.62], [0.72, 0.24, 0.92], [0.92, 0.18, 0.84], [0.95, 0.12, 0.2], [1, 0]], upperColor: '#8d6a4e', lowerColor: '#c3ccd6', fuller: { color: '#5d3f2d', width: 2 } },
      trail: { rim: '#fff6ea', light: '#ffe3c6', mid: '#ffc08f', deep: '#e88f53', accent: '#a85c30' },
    },
  },
  berserker: {
    color: '#a65a3a',
    accent: '#ff9a5c',
    cape: { width: 0.74, flare: 1.05, length: 1.95, color: '#4a302b', trim: '#c96f42', trimWidth: 3, ragged: 0.42 },
    under: [{ shape: 'rays', count: 13, from: 0.92, to: [1.62, 1.3, 1.46], spread: 0.22, fill: '#4a302b' }],
    over: [
      { shape: 'line', mirror: true, points: [[-0.2, 0.85], [-0.42, 0.6], [-0.3, 0.42]], stroke: '#ffb072', width: 3.5 },
      horn(0.95, '#3c2d2c'),
      { shape: 'symmetric', fill: '#4b3734', points: [[0.62, 0], [0.4, 0.46], [0, 0.6], [-0.5, 0.45], [-0.66, 0]] },
      { shape: 'line', mirror: true, points: [[0.42, 0.1], [0.24, 0.34]], stroke: '#ffd2a3', width: 5 },
    ],
    aura: { motes: { count: 7, color: '#ffa869', size: 2.6, radius: 1.35, rate: 0.7, rise: 1.6 } },
    weapon: {
      pommel: { color: '#c96f42' },
      guard: { color: '#3c2d2c', width: 0.55 },
      grip: { color: '#3c2d2c', wrapColor: '#c96f42' },
      blade: { profile: [[0, 0.1], [0.42, 0.1], [0.5, 0.7], [0.7, 1], [0.88, 0.76], [0.92, 0.2], [1, 0]], upperColor: '#c9c3c4', lowerColor: '#8d8688', fuller: { color: '#ff9a5c', width: 5 } },
      trail: { rim: '#fff2e2', light: '#ffd4ab', mid: '#ffa76b', deep: '#e07238', accent: '#8c3f22' },
    },
  },
  warbringer: {
    color: '#4a3d43',
    accent: '#ffa45e',
    cape: { width: 0.82, flare: 1.3, length: 2.25, color: '#2f2529', trim: '#ff9250', trimWidth: 4, ragged: 0.55 },
    under: [
      { shape: 'rays', count: 11, from: 0.9, to: [1.75, 1.35], spread: 0.24, fill: '#2f2529' },
      { shape: 'poly', stance: 'plate', mirror: true, fill: '#594a50', points: [[0.35, 0.7], [0.25, 1.55], [-0.1, 1.2], [-0.45, 1.6], [-0.55, 0.75]] },
    ],
    over: [
      { shape: 'line', mirror: true, points: [[0.15, 0.88], [-0.2, 0.62], [-0.45, 0.72], [-0.72, 0.4]], stroke: '#ffa45e', width: 4 },
      horn(1.2, '#1f191c'),
      { shape: 'symmetric', fill: '#332a2e', points: [[0.76, 0], [0.4, 0.5], [0, 0.62], [-0.55, 0.45], [-0.95, 0]] },
      { shape: 'line', mirror: true, points: [[0.5, 0.08], [0.24, 0.38]], stroke: '#ffe0bd', width: 5.5 },
      { shape: 'line', points: [[0, 0], [-0.72, 0]], stroke: '#ffa45e', width: 4 },
    ],
    aura: {
      parts: [{ shape: 'circle', r: 0.1, stroke: null, glow: { radius: 2.6, color: '#ff9250', opacity: 0.4 }, pulse: { rate: 0.8, depth: 0.4 } }],
      motes: { count: 11, color: '#ffb072', size: 3.2, radius: 1.6, rate: 0.75, rise: 2.1 },
    },
    weapon: {
      hand: { distance: 0.95, radius: 0.3, color: '#594a50' },
      pommel: { color: '#ffa45e' },
      guard: { color: '#1f191c', width: 0.7 },
      grip: { color: '#1f191c', wrapColor: '#ffa45e' },
      blade: { profile: [[0, 0.12], [0.36, 0.12], [0.42, 0.95], [0.56, 0.62], [0.7, 1.12], [0.9, 0.9], [0.92, 0.26], [1, 0]], upperColor: '#6b5a61', lowerColor: '#4a3d43', fuller: { from: 0.05, to: 0.94, color: '#ffa45e', width: 7 } },
      trail: { rim: '#fff4e6', light: '#ffd9b3', mid: '#ff9f5e', deep: '#d8622c', accent: '#4a2a22' },
    },
  },
  marksman: {
    color: '#c6f04a',
    accent: '#d8ff9a',
    under: quiver('#8a6240', '#eef6d8'),
    over: [
      hood('#4f8f45'),
      { shape: 'line', points: [[0.36, -0.52], [0.16, 0], [0.36, 0.52]], stroke: '#cdeb9a', width: 3 },
    ],
    weapon: {
      thickness: 5,
      color: '#6f4a2c',
      core: { color: '#d8ff9a', width: 1.5 },
      tips: [{ shape: 'line', points: [[0, 0], [0.26, 0.2]], stroke: '#cfe39b', width: 4 }],
      grip: [{ shape: 'line', points: [[0, -0.22], [0, 0.22]], stroke: '#cfe39b', width: 7 }],
    },
  },
  deadeye: {
    color: '#13554d',
    accent: '#b6ff8f',
    cape: { width: 0.78, flare: 0.98, length: 1.9, color: '#1d4f40', trim: '#b6ff8f', trimWidth: 3, ragged: 0.22 },
    under: quiver('#24483d', '#b6ff8f', 0.62),
    over: [
      hood('#1d4f40', -1.3),
      { shape: 'circle', x: 0.5, y: 0.24, r: 0.24, fill: '#16302a', stroke: '#dfffcf', width: 2.5 },
      { shape: 'circle', x: 0.5, y: 0.24, r: 0.11, fill: '#d6ffbf', stroke: null, glow: { radius: 0.6, color: '#b6ff8f', opacity: 0.9 } },
      { shape: 'line', points: [[0.3, 0.24], [-0.6, 0.5]], stroke: '#dfffcf', width: 2 },
    ],
    weapon: {
      thickness: 5.5,
      color: '#17352c',
      stringColor: '#d6ffbf',
      core: { color: '#b6ff8f', width: 2 },
      tips: [{ shape: 'poly', fill: '#b6ff8f', points: [[-0.12, 0], [0.42, 0.1], [0.12, 0.42]] }],
      grip: [{ shape: 'circle', x: 0.18, r: 0.2, stroke: '#dfffcf', width: 2.5 }, { shape: 'circle', x: 0.18, r: 0.05, fill: '#ffffff', stroke: null }],
    },
  },
  astralHunter: {
    color: '#25557e',
    accent: '#c5f3ff',
    cape: { width: 0.82, flare: 1.25, length: 2.35, color: '#16324f', trim: '#c5f3ff', trimWidth: 3.5 },
    under: [{ shape: 'blob', stance: 'moon', at: [-0.5, 0], fill: '#e8fbff', points: [[0, 1.55], [-0.75, 1], [-1, 0], [-0.75, -1], [0, -1.55], [-0.35, -0.8], [-0.5, 0], [-0.35, 0.8]] }],
    over: [
      hood('#183a5a', -1.35),
      { shape: 'rays', at: [-0.12, 0], count: 4, from: 0.1, to: [0.5, 0.34], spread: 0.78, fill: '#ffffff', stroke: null, glow: { radius: 0.7, color: '#c5f3ff', opacity: 0.8 } },
      { shape: 'circle', x: 0.52, y: 0.24, r: 0.13, mirror: true, fill: '#eafcff', stroke: null },
    ],
    aura: {
      parts: [{ shape: 'arc', r: 1.75, start: 0.2, end: 2.6, stroke: '#c5f3ff', width: 1.8, spin: 0.35, opacity: 0.8 }, { shape: 'arc', r: 1.75, start: 3.34, end: 5.74, stroke: '#c5f3ff', width: 1.8, spin: 0.35, opacity: 0.8 }],
      motes: { count: 7, color: '#f2fdff', size: 2, radius: 1.75, rate: 0.18, star: true },
    },
    weapon: {
      thickness: 6,
      color: '#1b3f63',
      stringColor: '#eafcff',
      core: { color: '#c5f3ff', width: 2.5 },
      tips: [{ shape: 'rays', count: 4, from: 0.09, to: [0.42, 0.28], spread: 0.78, fill: '#eafcff', stroke: null, glow: { radius: 0.6, color: '#c5f3ff', opacity: 0.7 } }],
      grip: [{ shape: 'poly', fill: '#eafcff', points: [[0.42, 0], [0, 0.3], [-0.18, 0], [0, -0.3]] }],
    },
  },
  windrunner: {
    color: '#28cfe0',
    accent: '#8df5e4',
    cape: { tails: 2, width: 0.3, flare: 0.5, length: 2.4, color: '#f2fffb', trim: '#8df5e4', trimWidth: 2 },
    over: [
      { shape: 'symmetric', fill: '#e9fffa', points: [[0.3, 0], [0.42, 0.5], [0, 0.72], [-0.6, 0.5], [-0.78, 0]] },
      { shape: 'line', points: [[0.34, -0.46], [0.18, 0], [0.34, 0.46]], stroke: '#1f9c8c', width: 4 },
      { shape: 'blob', stance: 'plume', fill: '#8df5e4', points: [[-0.05, 0.4], [-0.5, 0.52], [-1.25, 0.95], [-1.05, 0.62], [-0.5, 0.3]] },
    ],
    weapon: {
      thickness: 4.5,
      color: '#d9fff6',
      stringColor: '#8df5e4',
      core: { color: '#45d6c2', width: 1.5 },
      tips: [{ shape: 'blob', fill: '#8df5e4', points: [[-0.08, -0.08], [0.2, 0.16], [0.1, 0.6], [-0.12, 0.24]] }],
      grip: [{ shape: 'line', points: [[0, -0.2], [0, 0.2]], stroke: '#1f9c8c', width: 6 }],
    },
  },
  tempest: {
    color: '#bdf0ff',
    accent: '#8df5e4',
    cape: { tails: 3, width: 0.32, flare: 0.85, length: 2.6, color: '#3fb7ab', trim: '#e9fffa', trimWidth: 2.5 },
    under: wing(0.9, '#f2fffb', '#45c9ba'),
    over: [
      { shape: 'symmetric', fill: '#2f9d92', points: [[0.36, 0], [0.5, 0.48], [0, 0.72], [-0.62, 0.5], [-0.92, 0]] },
      { shape: 'line', points: [[-0.35, -0.2], [0.1, -0.3], [0.2, 0], [-0.05, 0.18], [-0.24, 0.02]], stroke: '#e9fffa', width: 3.5 },
    ],
    aura: {
      stance: 'gust',
      parts: [0, 2.09, 4.19].map((start, index) => ({ shape: 'arc', r: 1.5 + index * 0.14, start, end: start + 1.25, stroke: '#d9fff6', width: 3, spin: 2.4, opacity: 0.75 })),
    },
    weapon: {
      thickness: 5,
      color: '#2f9d92',
      stringColor: '#e9fffa',
      core: { color: '#d9fff6', width: 2 },
      tips: [{ shape: 'blob', fill: '#f2fffb', points: [[-0.12, -0.1], [0.4, 0.1], [0.3, 0.8], [0.05, 0.5], [-0.14, 0.24]] }],
      grip: [{ shape: 'poly', fill: '#e9fffa', points: [[0.34, 0], [-0.05, 0.26], [-0.05, -0.26]] }],
    },
  },
  stormlord: {
    color: '#3d6f9c',
    accent: '#c9fbff',
    cape: { tails: 4, width: 0.36, flare: 1.15, length: 2.8, color: '#284a70', trim: '#c9fbff', trimWidth: 3 },
    under: wing(1.35, '#d9f6ff', '#5fb4d8'),
    over: [
      { shape: 'symmetric', fill: '#23405f', points: [[0.42, 0], [0.56, 0.5], [0, 0.74], [-0.62, 0.52], [-0.98, 0]] },
      { shape: 'poly', fill: '#e6fdff', stroke: null, points: [[0.36, 0.12], [-0.08, 0.26], [0.02, 0.04], [-0.5, 0.04], [-0.02, -0.26], [-0.1, -0.04]], glow: { radius: 0.9, color: '#c9fbff', opacity: 0.7 } },
      { shape: 'line', stance: 'bolt', mirror: true, points: [[0.42, 0.4], [0.75, 0.66], [0.6, 0.82], [1, 1.1]], stroke: '#e6fdff', width: 3.5 },
    ],
    aura: {
      stance: 'gust',
      parts: [
        ...[0, 1.57, 3.14, 4.71].map((start, index) => ({ shape: 'arc', r: 1.65 + (index % 2) * 0.2, start, end: start + 0.9, stroke: '#c9fbff', width: 3, spin: 2.8, opacity: 0.8 })),
        { shape: 'line', spin: -1.7, points: [[1.45, 0], [1.7, 0.2], [1.62, 0.36], [1.95, 0.62]], stroke: '#ffffff', width: 2.5, pulse: { rate: 2.3, depth: 1 } },
      ],
    },
    weapon: {
      thickness: 6,
      color: '#23405f',
      stringColor: '#e6fdff',
      core: { color: '#c9fbff', width: 2.5 },
      tips: [{ shape: 'poly', fill: '#e6fdff', points: [[-0.1, -0.06], [0.5, 0.16], [0.24, 0.32], [0.62, 0.86], [-0.02, 0.44]] }],
      grip: [{ shape: 'poly', fill: '#c9fbff', points: [[0.46, 0], [0, 0.32], [0.08, 0], [0, -0.32]] }],
    },
  },
};
