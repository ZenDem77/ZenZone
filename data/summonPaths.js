import { BEASTS } from './beasts.js';
import { SUMMON_FINALS } from './summonFinals.js';
import { BloodScent } from '../entities/passives/BloodScent.js';
import { Guardian } from '../entities/passives/Guardian.js';
import { Rush } from '../entities/skills/Rush.js';
import { TradePlaces } from '../entities/skills/TradePlaces.js';
import { RushCast } from '../cinematics/casts/RushCast.js';
import { TradeCast } from '../cinematics/casts/TradeCast.js';

const HOUND_HEAD = [
  { type: 'fill', points: [[-0.72, -0.85], [-0.26, -0.44], [0.26, -0.44], [0.72, -0.85], [0.66, -0.1], [0.34, 0.3], [0.18, 0.86], [-0.18, 0.86], [-0.34, 0.3], [-0.66, -0.1]] },
];
const PACK = [
  ...[[0, -0.5], [-0.56, 0.3], [0.56, 0.3]].map(([x, y]) => ({ type: 'fill', points: [[x - 0.36, y - 0.4], [x - 0.12, y - 0.2], [x + 0.12, y - 0.2], [x + 0.36, y - 0.4], [x + 0.3, y + 0.05], [x, y + 0.48], [x - 0.3, y + 0.05]] })),
];
const BEAR_HEAD = [
  { type: 'circle', cx: -0.56, cy: -0.52, r: 0.27, fill: true },
  { type: 'circle', cx: 0.56, cy: -0.52, r: 0.27, fill: true },
  { type: 'circle', cx: 0, cy: 0.1, r: 0.7 },
  { type: 'fill', points: [[-0.26, 0.2], [0.26, 0.2], [0.18, 0.46], [0, 0.56], [-0.18, 0.46]] },
];
const TRADE = [
  { type: 'arc', cx: 0, cy: 0, r: 0.72, start: -2.75, end: -0.4 },
  { type: 'fill', points: [[0.86, 0.02], [0.9, -0.5], [0.4, -0.3]] },
  { type: 'arc', cx: 0, cy: 0, r: 0.72, start: 0.39, end: 2.74 },
  { type: 'fill', points: [[-0.86, -0.02], [-0.9, 0.5], [-0.4, 0.3]] },
  { type: 'circle', cx: 0, cy: 0, r: 0.2, fill: true },
];

const landing = (radius, magnitude) => ({
  ring: { startRadius: 26, endRadius: radius, duration: 0.32, lineWidth: 6 },
  dust: { count: 9, scale: 1.3 },
  sparks: { count: 14, duration: 0.32, speed: 420, size: 5 },
  shake: { magnitude, duration: 0.22, decay: true },
  hitStop: 0.06,
});

export const SUMMON_PATHS = [
  {
    id: 'houndmaster',
    finals: [SUMMON_FINALS.houndmaster],
    minors: [
      { level: 30, after: 1, target: 'passive', name: 'Keen Noses', text: { standard: 'A hound every {boltsFrom} → {bolts} bolt hits', simple: 'Hounds come more often' }, changes: { bolts: 6 } },
      { level: 40, after: 1, target: 'heavy', name: 'Hard Landing', text: { standard: 'Full pounce {maxMultiplierFrom%} → {maxMultiplier%}', simple: 'Your wolf lands harder' }, changes: { maxMultiplier: 1.4 } },
      { level: 60, after: 2, target: 'skill', name: 'Wide Hunt', text: { standard: 'Rush radius {radiusFrom} → {radius} px', simple: 'Rush hits a bigger spot' }, changes: { radius: 160, landing: landing(160, 9) } },
      { level: 70, after: 2, target: 'skill', name: 'Louder Bell', text: { standard: 'Rush calls {houndsFrom} → {hounds} hounds', simple: 'Rush calls more hounds' }, changes: { hounds: 3 } },
    ],
    name: 'Houndmaster',
    focus: {
      role: { standard: 'Pack hunter', simple: 'The many-beasts path' },
      text: {
        standard: 'Every fallen enemy brings another hound. Later the whole pack rushes one spot.',
        simple: 'Get more and more hounds. Later send them all at once.',
      },
    },
    glyph: HOUND_HEAD,
    passive: {
      type: BloodScent,
      name: 'Blood Scent',
      label: 'Summoning',
      text: {
        standard: 'Every enemy you defeat, and every {bolts} bolts that hit, call a hound for {houndLife}s. Hounds bite for {houndBite%} damage. You can have {houndMost} at once.',
        simple: 'Defeat enemies to get hounds. They fight for you.',
      },
      bolts: 8,
      houndLife: BEASTS.hound.life,
      houndBite: BEASTS.hound.strike.multiplier,
      houndMost: BEASTS.hound.most,
      pitchStep: 0.09,
      color: '#ffc9d6',
      ring: { startRadius: 6, endRadius: 40, duration: 0.28, lineWidth: 3 },
    },
    next: {
      id: 'packAlpha',
      name: 'Pack Alpha',
      glyph: PACK,
      skill: {
        type: Rush,
        name: 'Rush',
        kind: 'Offense, summon',
        text: {
          standard: 'Call {hounds} hounds, then send every beast at your target. They hit for {multiplier%}, plus {perBeast%} for each beast, within {radius}px.',
          simple: 'Call hounds and send every beast at one spot. More beasts, more damage.',
        },
        cooldown: 14,
        hounds: 2,
        multiplier: 1,
        perBeast: 0.3,
        radius: 130,
        castRange: 400,
        aimed: true,
        spread: 0.45,
        color: '#ff9db4',
        leap: { time: 0.34, height: 46 },
        callRing: { startRadius: 20, endRadius: 120, duration: 0.3, lineWidth: 4 },
        zone: { fill: 0.16, line: 3, dash: [14, 10], opacity: 0.75 },
        landing: landing(130, 8),
        cast: {
          type: RushCast,
          seed: 1213,
          colors: { dark: '#22091a', deep: '#a23354', mid: '#ff9db4', core: '#fff4ee' },
          eyes: 9,
          from: 210,
          to: 74,
          rings: 3,
          reach: 130,
          trails: 7,
        },
      },
    },
  },
  {
    id: 'warden',
    finals: [SUMMON_FINALS.titanWarden, SUMMON_FINALS.wildheart],
    minors: [
      { level: 30, after: 1, target: 'passive', name: 'Restless Claws', text: { standard: 'Bear swipe every {everyFrom}s → {every}s', simple: 'Your bear attacks faster' }, changes: { every: 1.05 } },
      { level: 40, after: 1, target: 'heavy', name: 'Heavy Paws', text: { standard: 'Bear slam radius {radiusFrom} → {radius} px', simple: 'The bear slams a bigger spot' }, changes: { radius: 150 } },
      { level: 60, after: 2, target: 'skill', name: 'Close Bond', text: { standard: 'Trade Places cooldown {cooldownFrom}s → {cooldown}s', simple: 'Trade Places is ready sooner' }, changes: { cooldown: 10 } },
      { level: 70, after: 2, target: 'skill', name: 'Shaken Ground', text: { standard: 'Trade Places stun {stunFrom}s → {stun}s', simple: 'Trade Places stuns longer' }, changes: { stun: 0.9 } },
    ],
    name: 'Warden',
    focus: {
      role: { standard: 'Bonded pair', simple: 'The big-bear path' },
      text: {
        standard: 'A great bear stays at your side and slams where you point. Later you trade places with it.',
        simple: 'A big bear fights with you. Later you swap places with it to escape.',
      },
    },
    glyph: BEAR_HEAD,
    heavy: {
      maxMultiplier: 1.8,
      radius: 120,
      leap: { time: 0.36, height: 96, from: 30 },
      landing: { ...landing(120, 9), dust: { count: 9, scale: 1.4 } },
    },
    passive: {
      type: Guardian,
      name: 'Guardian',
      label: 'Bonded beast',
      text: {
        standard: 'A bear takes the place of your wolves and never leaves. It swipes every {every}s for {swipe%} damage, and {sideSwipe%} to others in front of it. Your heavy attack sends it to slam the cursor.',
        simple: 'A big bear stays with you. Your heavy attack makes it jump and slam.',
      },
      every: BEASTS.bear.strike.every,
      swipe: BEASTS.bear.strike.multiplier,
      sideSwipe: Number((BEASTS.bear.strike.multiplier * BEASTS.bear.strike.sideShare).toFixed(2)),
    },
    next: {
      id: 'beastbound',
      name: 'Beastbound',
      glyph: TRADE,
      skill: {
        type: TradePlaces,
        name: 'Trade Places',
        kind: 'Mobility, control',
        text: {
          standard: 'Swap with your bear, at least {distance}px if the way is free. It slams your old spot for {multiplier%} within {radius}px and stuns for {stun}s.',
          simple: 'Swap places with your bear. It smashes the enemies you left behind.',
        },
        cooldown: 12,
        distance: 200,
        multiplier: 2.5,
        radius: 140,
        stun: 0.5,
        invincibility: 0.25,
        color: '#e9dc8c',
        ghosts: { count: 6, duration: 0.4, opacity: 0.42 },
        ring: { startRadius: 14, endRadius: 76, duration: 0.3, lineWidth: 4 },
        landing: landing(140, 10),
        cast: {
          type: TradeCast,
          seed: 1417,
          colors: { dark: '#1c1c0b', deep: '#7d7a2c', mid: '#e9dc8c', core: '#fffdf0' },
          reach: 112,
          claws: 5,
          motes: 16,
        },
      },
    },
  },
];
