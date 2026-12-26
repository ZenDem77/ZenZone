import { MoonlessNight } from '../../entities/ultimates/MoonlessNight.js';
import { MoonlessArt } from '../../cinematics/ultimates/MoonlessArt.js';
import { MoonRehearsal } from '../../cinematics/ultimates/solid/moonless/MoonRehearsal.js';
import { MoonSolid } from '../../cinematics/ultimates/solid/moonless/MoonSolid.js';
import { MoonlessPlay } from '../../cinematics/ultimates/solid/plays/MoonlessPlay.js';
import { MOONLESS_SCRIPT } from '../ultimates/moonless.js';
import { MOONLESS_SCORE } from '../ultimates/moonlessScore.js';
import { KATANA_GLYPHS } from './glyphs.js';

export const KATANA_FINAL = {
  id: 'kensei',
  name: 'Kensei',
  glyph: KATANA_GLYPHS.kensei,
  ultimate: {
    type: MoonlessNight,
    name: 'Moonless Night',
    kind: 'Offense',
    text: {
      standard: 'Draw once in the dark and cut everyone within {radius}px for x{multiplier} damage.',
      simple: 'One draw in the dark cuts everyone around you.',
    },
    chargeHits: 50,
    cooldown: 30,
    multiplier: 10,
    radius: 420,
    sound: 'moonlessNight',
    colors: { paper: '#efeaff', ink: '#1a1238', core: '#ffffff', mid: '#b9abf2', deep: '#5a45b8', dark: '#07050f' },
    art: {
      type: MoonlessArt,
      seed: 6707,
      cues: [
        { at: 0, name: 'solidDive' }, { at: 0.25, name: 'moonlessDark' }, { at: 0.92, name: 'moonPush3' },
        ...[2.07, 2.13, 2.19, 2.24, 2.29, 2.34, 2.39, 2.43, 2.47, 2.51, 2.54].map((at, index) => ({ at, name: 'moonlessCut', pitch: 0.9 + (index % 4) * 0.13, side: Math.sin(index * 2.4) * 0.7 })),
        { at: 2.555, name: 'moonlessSweep', pitch: 1.1 },
      ],
      strikes: { count: 11, first: 0.02, last: 0.58, reach: [230, 340], lean: 0.22, turn: 2.4, moves: ['cut1', 'cut2', 'cut3'], draw: 0.045, glow: 0.12, show: 0.05, place: 0.42, slide: 90 },
      sweep: { from: 0.59, to: 0.66, arc: 215 },
      sheathe: { from: 0.63, start: 0.3, until: 0.89 },
      night: { open: 0.12, stars: 110, sky: 90 },
      closeUp: { early: -0.25, moon: { x: 0.6, y: 0.4, radius: 285, tilt: 2.75, line: 5, drift: 26, from: 0.06, to: 0.8 } },
      clouds: { count: 9, high: [0.1, 0.75], wide: [0.2, 0.42], tall: [0.02, 0.06], speed: [0.04, 0.12] },
      mark: { turn: -0.62, gap: 0.07, slip: 0.16 },
      open: { thick: [22, 40], dust: 9, late: 0.008, grow: 0.05, close: 0.36, pace: 1.15 },
      flash: { opacity: 0.4, life: 0.16, grow: 0.3 },
      slits: { life: 0.17, width: 2.4, lines: [{ turn: -0.42, at: 0.05 }, { turn: 0.5, at: -0.16 }, { turn: -0.1, at: 0.24 }] },
      beams: [-0.62],
      burstLife: 0.6,
    },
    solid: { picture: MoonSolid, play: MoonlessPlay, script: MOONLESS_SCRIPT, score: MOONLESS_SCORE, trial: MoonRehearsal.trial },
  },
};
