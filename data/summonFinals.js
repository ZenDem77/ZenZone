import { GreatHunt } from '../entities/ultimates/GreatHunt.js';
import { FallingMountain } from '../entities/ultimates/FallingMountain.js';
import { OneHeart } from '../entities/ultimates/OneHeart.js';
import { HuntArt } from '../cinematics/ultimates/HuntArt.js';
import { MountainArt } from '../cinematics/ultimates/MountainArt.js';
import { HeartArt } from '../cinematics/ultimates/HeartArt.js';
import { HUNT_SCRIPT } from './ultimates/hunt.js';
import { MOUNTAIN_SCRIPT } from './ultimates/mountain.js';
import { HEART_SCRIPT } from './ultimates/heart.js';
import { HuntPlay } from '../cinematics/ultimates/solid/plays/HuntPlay.js';
import { MountainPlay } from '../cinematics/ultimates/solid/plays/MountainPlay.js';
import { HeartPlay } from '../cinematics/ultimates/solid/plays/HeartPlay.js';

const ANTLERS = [
  { type: 'fill', points: [[-0.42, 0.1], [0, -0.1], [0.42, 0.1], [0.24, 0.5], [0, 0.95], [-0.24, 0.5]] },
  ...[-1, 1].flatMap((side) => [
    { type: 'line', points: [[side * 0.2, -0.05], [side * 0.48, -0.42], [side * 0.42, -0.92]] },
    { type: 'line', points: [[side * 0.48, -0.42], [side * 0.86, -0.7]] },
    { type: 'line', points: [[side * 0.36, -0.26], [side * 0.8, -0.2]] },
  ]),
];
const MOUNTAIN = [
  { type: 'fill', points: [[0, -0.12], [0.42, 0.1], [0.62, 0.5], [0.36, 0.84], [0, 0.72], [-0.36, 0.84], [-0.62, 0.5], [-0.42, 0.1]] },
  ...[[-0.72, -0.14], [-0.28, -0.56], [0.28, -0.56], [0.72, -0.14]].map(([cx, cy]) => ({ type: 'circle', cx, cy, r: 0.2, fill: true })),
  { type: 'line', points: [[-0.95, 0.95], [0.95, 0.95]] },
];
const HEART = [
  { type: 'fill', points: [[0, 0.88], [-0.78, 0.1], [-0.82, -0.36], [-0.5, -0.68], [-0.14, -0.56], [0, -0.3], [0.14, -0.56], [0.5, -0.68], [0.82, -0.36], [0.78, 0.1]] },
  { type: 'line', points: [[-0.95, -0.95], [-0.62, -0.78]] },
  { type: 'line', points: [[0.95, -0.95], [0.62, -0.78]] },
];

export const SUMMON_FINALS = {
  houndmaster: {
    id: 'wildSovereign',
    name: 'Wild Sovereign',
    glyph: ANTLERS,
    ultimate: {
      type: GreatHunt,
      name: 'The Great Hunt',
      kind: 'Offense, summon',
      text: {
        standard: 'A stampede of wolves runs {length}px toward your target for {multiplier%} damage. Your pack is then full and bites {hastePct}% faster for {duration}s.',
        simple: 'A huge pack of wolves runs over everyone. Then your beasts bite faster.',
      },
      aimed: true,
      chargeHits: 57,
      cooldown: 30,
      multiplier: 10,
      length: 900,
      width: 260,
      haste: 0.4,
      duration: 8,
      status: 'greatHunt',
      boost: { haste: 1.4 },
      sound: 'greatHunt',
      colors: { paper: '#fff4e6', ink: '#5c1730', core: '#fffaf2', mid: '#ffc3a8', deep: '#c2476b', dark: '#1d0814' },
      solid: { play: HuntPlay, script: HUNT_SCRIPT },
      art: {
        type: HuntArt,
        seed: 6505,
        strikes: { count: 0, last: 0.7, size: 280, life: 0.3, width: 24, span: 4 },
        beams: [0.12],
        rays: 0,
        burstLife: 0.6,
        herd: 26,
        run: 0.42,
        unit: 30,
        alpha: 118,
        dust: 30,
      },
    },
  },
  titanWarden: {
    id: 'titanWarden',
    name: 'Titan Warden',
    glyph: MOUNTAIN,
    ultimate: {
      type: FallingMountain,
      name: 'Falling Mountain',
      kind: 'Offense, summon',
      text: {
        standard: 'A giant paw hits your target for {multiplier%} damage within {radius}px. For {duration}s your bear deals {strongerPct}% more damage and reaches {widerPct}% farther.',
        simple: 'Your bear becomes huge and smashes the ground. It stays big for a while.',
      },
      chargeHits: 50,
      cooldown: 30,
      multiplier: 10,
      radius: 340,
      castRange: 350,
      castLeast: 215,
      aimed: true,
      stronger: 0.3,
      wider: 0.5,
      duration: 8,
      status: 'fallingMountain',
      boost: { damage: 1.3, reach: 1.5, size: 1.5 },
      sound: 'fallingMountain',
      colors: { paper: '#f7f1e2', ink: '#3b342c', core: '#fffdf4', mid: '#f0c98a', deep: '#96702f', dark: '#14110f' },
      solid: { play: MountainPlay, script: MOUNTAIN_SCRIPT },
      art: {
        type: MountainArt,
        seed: 6606,
        strikes: { count: 12, last: 0.6, size: 270, life: 0.3, width: 22, span: 3.4 },
        beams: [Math.PI / 2],
        rays: 28,
        burstLife: 0.6,
        paw: 250,
        fall: 980,
        rocks: 26,
        cracks: 13,
      },
    },
  },
  wildheart: {
    id: 'wildheart',
    name: 'Wildheart',
    glyph: HEART,
    ultimate: {
      type: OneHeart,
      name: 'One Heart',
      kind: 'Offense, buff',
      text: {
        standard: 'Merge with your bear and hit everyone within {radius}px for {multiplier%} damage. For {duration}s your bolts are piercing claws for {claw%} every {clawEvery}s.',
        simple: 'You and your bear become one. Your shots turn into big claws.',
      },
      chargeHits: 50,
      cooldown: 30,
      multiplier: 10,
      radius: 340,
      claw: 1.5,
      clawEvery: 0.75,
      duration: 8,
      status: 'oneHeart',
      boost: {
        merged: true,
        claws: {
          multiplier: 1.5,
          every: 0.75,
          range: 230,
          speed: 700,
          radius: 34,
          open: 0.07,
          core: '#ffffff',
          claws: { count: 4, gap: 17, stagger: 7, length: 62, width: 10, lean: -0.16, fan: 0.09 },
          sparks: { count: 6, duration: 0.22, speed: 300, size: 4 },
        },
      },
      spirit: { color: '#ffd7dd', count: 4, reach: 1.5, size: 16, line: 4, rate: 5, opacity: 0.85 },
      sound: 'oneHeart',
      colors: { paper: '#fff1f1', ink: '#6e1f38', core: '#ffffff', mid: '#ffb9c4', deep: '#e0607f', dark: '#220a14' },
      solid: { play: HeartPlay, script: HEART_SCRIPT },
      art: {
        type: HeartArt,
        seed: 6707,
        strikes: { count: 0, last: 0.72, size: 300, life: 0.26, width: 26, span: 4 },
        beams: [0.7, Math.PI - 0.7],
        rays: 26,
        burstLife: 0.6,
        rakes: 9,
        rakeLife: 0.24,
        rakeLength: 420,
        rakeGap: 34,
      },
    },
  },
};
