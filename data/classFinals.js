import { LastDawn } from '../entities/ultimates/LastDawn.js';
import { WorldSplitter } from '../entities/ultimates/WorldSplitter.js';
import { ZeroStar } from '../entities/ultimates/ZeroStar.js';
import { EyeOfTheStorm } from '../entities/ultimates/EyeOfTheStorm.js';
import { DawnArt } from '../cinematics/ultimates/DawnArt.js';
import { WarArt } from '../cinematics/ultimates/WarArt.js';
import { AstralArt } from '../cinematics/ultimates/AstralArt.js';
import { StormArt } from '../cinematics/ultimates/StormArt.js';
import { DAWN_SCRIPT } from './ultimates/dawn.js';
import { WAR_SCRIPT } from './ultimates/war.js';
import { ASTRAL_SCRIPT } from './ultimates/astral.js';
import { STORM_SCRIPT } from './ultimates/storm.js';
import { DawnPlay } from '../cinematics/ultimates/solid/plays/DawnPlay.js';
import { WarPlay } from '../cinematics/ultimates/solid/plays/WarPlay.js';
import { AstralPlay } from '../cinematics/ultimates/solid/plays/AstralPlay.js';
import { StormPlay } from '../cinematics/ultimates/solid/plays/StormPlay.js';

const SUN = [
  { type: 'fill', points: [[0, 0.95], [0.16, 0.5], [0.16, -0.3], [-0.16, -0.3], [-0.16, 0.5]] },
  { type: 'line', points: [[-0.45, -0.34], [0.45, -0.34]] },
  { type: 'line', points: [[0, -0.4], [0, -0.75]] },
  { type: 'line', points: [[-0.5, 0.1], [-0.85, 0.3]] },
  { type: 'line', points: [[0.5, 0.1], [0.85, 0.3]] },
  { type: 'line', points: [[-0.6, -0.55], [-0.85, -0.8]] },
  { type: 'line', points: [[0.6, -0.55], [0.85, -0.8]] },
];
const RUPTURE = [
  { type: 'fill', points: [[0.15, -0.95], [0.35, -0.35], [0.1, -0.1], [0.4, 0.3], [-0.05, 0.95], [0, 0.35], [-0.3, 0.05], [-0.02, -0.25]] },
  { type: 'line', points: [[-0.85, -0.5], [-0.5, -0.1], [-0.8, 0.45]] },
  { type: 'line', points: [[0.85, -0.45], [0.6, 0], [0.85, 0.5]] },
];
const STAR = [
  { type: 'fill', points: [[0, -0.95], [0.16, -0.16], [0.95, 0], [0.16, 0.16], [0, 0.95], [-0.16, 0.16], [-0.95, 0], [-0.16, -0.16]] },
  { type: 'line', points: [[0.4, -0.4], [0.6, -0.6]] },
  { type: 'line', points: [[-0.4, 0.4], [-0.6, 0.6]] },
];
const CYCLONE = [
  { type: 'arc', cx: 0, cy: 0, r: 0.82, start: 0.3, end: 2.6 },
  { type: 'arc', cx: 0, cy: 0, r: 0.82, start: 3.44, end: 5.74 },
  { type: 'line', points: [[-0.6, -0.5], [0.6, 0.5]] },
  { type: 'line', points: [[0.6, -0.5], [-0.6, 0.5]] },
  { type: 'circle', cx: 0, cy: 0, r: 0.14, fill: true },
];

export const CLASS_FINALS = {
  knight: {
    id: 'dawnbringer',
    name: 'Dawnbringer',
    glyph: SUN,
    ultimate: {
      type: LastDawn,
      name: 'Last Dawn',
      kind: 'Offense, defense',
      text: {
        standard: 'A sword of light falls on the cursor for x{multiplier} damage within {radius}px. You gain a shield worth {shieldSharePct}% of your max HP for {duration}s.',
        simple: 'A giant sword falls on enemies. You get a big shield.',
      },
      chargeHits: 41.5,
      cooldown: 30,
      multiplier: 10,
      radius: 330,
      castRange: 350,
      shieldShare: 0.3,
      duration: 8,
      sound: 'lastDawn',
      colors: { paper: '#fff3ea', ink: '#8a3226', core: '#ffffff', mid: '#ffc2a3', deep: '#e8775a', dark: '#2a1118' },
      shieldView: {
        minOpacity: 0.45,
        glow: 2.6,
        glowOpacity: 0.5,
        parts: [
          { shape: 'circle', r: 1.95, stroke: '#ffffff', width: 3 },
          { shape: 'rays', count: 10, from: 2, to: [2.35, 2.18], spread: 0.1, spin: 0.4, fill: '#ffc2a3', stroke: null },
        ],
      },
      solid: { play: DawnPlay, script: DAWN_SCRIPT },
      art: {
        type: DawnArt,
        seed: 6101,
        strikes: { count: 10, last: 0.7, size: 300, life: 0.4, width: 26, span: 4.4 },
        beams: [0, Math.PI / 2],
        rays: 26,
        burstLife: 0.6,
        swords: 7,
        swordLength: 420,
        fall: 760,
        pillar: 130,
      },
    },
  },
  barbarian: {
    id: 'warbringer',
    name: 'Warbringer',
    glyph: RUPTURE,
    ultimate: {
      type: WorldSplitter,
      name: 'World Splitter',
      kind: 'Offense, control',
      text: {
        standard: 'Leap up and slam down, splitting the ground for x{multiplier} damage within {radius}px. Survivors are stunned for {stun}s.',
        simple: 'Jump and smash the ground. It hurts and stuns everyone near you.',
      },
      chargeHits: 45,
      cooldown: 30,
      multiplier: 10,
      radius: 360,
      stun: 2,
      sound: 'worldSplitter',
      colors: { paper: '#ffeedd', ink: '#5c1d0c', core: '#fff3df', mid: '#ffa45e', deep: '#d2521c', dark: '#1c0d0c' },
      solid: { play: WarPlay, script: WAR_SCRIPT },
      art: {
        type: WarArt,
        seed: 6202,
        strikes: { count: 16, last: 0.62, size: 290, life: 0.3, width: 34, span: 4 },
        beams: [-0.33],
        rays: 30,
        burstLife: 0.6,
        cracks: 11,
        crackSteps: 7,
        leapFrom: 0.35,
        leapHeight: 250,
        splitLife: 0.42,
        splitShift: 34,
      },
    },
  },
  marksman: {
    id: 'astralHunter',
    name: 'Astral Hunter',
    glyph: STAR,
    ultimate: {
      type: ZeroStar,
      name: 'Zero Star',
      kind: 'Offense, debuff',
      text: {
        standard: 'Fire one huge arrow {length}px ahead that pierces everything for x{multiplier} damage. Survivors take {vulnerablePct}% more damage for {duration}s. Hold the key to aim.',
        simple: 'Fire a giant arrow through everyone. Enemies it hits get hurt more. Hold the key to aim.',
      },
      chargeHits: 52,
      cooldown: 30,
      multiplier: 10,
      aimed: true,
      length: 1100,
      width: 150,
      vulnerable: 0.2,
      duration: 8,
      sound: 'zeroStar',
      colors: { paper: '#e9f8ff', ink: '#12345c', core: '#ffffff', mid: '#b4ecff', deep: '#3b86c4', dark: '#06101f' },
      mark: {
        lift: 26,
        size: 13,
        parts: [{ shape: 'rays', count: 4, from: 0.28, to: 1, spread: 0.78, spin: 0.9, fill: '#eafcff', width: 2, glow: { radius: 1.6, color: '#8fdcff', opacity: 0.8 } }],
      },
      solid: { play: AstralPlay, script: ASTRAL_SCRIPT },
      art: {
        type: AstralArt,
        seed: 6303,
        strikes: { count: 0, last: 0.7, size: 280, life: 0.35, width: 24, span: 4 },
        beams: [-0.12],
        rays: 0,
        burstLife: 0.6,
        stars: 34,
        lead: 220,
      },
    },
  },
  windrunner: {
    id: 'stormlord',
    name: 'Stormlord',
    glyph: CYCLONE,
    ultimate: {
      type: EyeOfTheStorm,
      name: 'Eye of the Storm',
      kind: 'Control, buff',
      text: {
        standard: 'Wind drags enemies within {radius}px of the marked enemy together, then cuts them for x{multiplier} damage. You move {speedBonusPct}% faster for {duration}s. Hold the key to aim.',
        simple: 'Wind pulls enemies together and cuts them. Then you run faster. Hold the key to aim.',
      },
      aimed: true,
      chargeHits: 56.5,
      cooldown: 30,
      multiplier: 10,
      radius: 360,
      castRange: 350,
      keepDistance: 60,
      pullStep: 6,
      speedBonus: 0.35,
      duration: 8,
      sound: 'eyeOfTheStorm',
      colors: { paper: '#e6fbff', ink: '#123f5e', core: '#ffffff', mid: '#a6f4ff', deep: '#2f9dc0', dark: '#071822' },
      solid: { play: StormPlay, script: STORM_SCRIPT },
      art: {
        type: StormArt,
        seed: 6404,
        strikes: { count: 20, last: 0.75, size: 320, life: 0.28, width: 26, span: 4.6 },
        beams: [0.5, Math.PI - 0.5],
        rays: 24,
        burstLife: 0.6,
        arms: 5,
        dashes: [{ at: 0.12, turn: 0.2 }, { at: 0.3, turn: 2.2 }, { at: 0.46, turn: 1.2 }, { at: 0.6, turn: 2.8 }, { at: 0.72, turn: 0.8 }],
      },
    },
  },
};
