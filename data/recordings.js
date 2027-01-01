import { clip, record } from './clips.js';
import { BOSS_RECORDINGS } from './bossRecordings.js';
import { ZEN_RECORDINGS } from './zenRecordings.js';
import { ULTIMATE_RECORDINGS } from './ultimateRecordings.js';
import { SUMMON_RECORDINGS } from './summonRecordings.js';
import { BEAST_SCENE_RECORDINGS } from './beastSceneRecordings.js';
import { MAGE_SCENE_RECORDINGS } from './mage/sceneRecordings.js';
import { MAGE_RECORDINGS } from './mage/recordings.js';
import { KATANA_RECORDINGS } from './katana/recordings.js';
import { REAPER_RECORDINGS } from './reaper/recordings.js';
import { DAGGER_LOOP_RECORDINGS, DAGGER_RECORDINGS } from './dagger/recordings.js';
import { KIYO_LOOP_RECORDINGS, KIYO_RECORDINGS } from './kiyo/recordings.js';
import { CROSSING_RECORDINGS } from './crossingRecordings.js';
import { PASH_RECORDINGS } from './pash/recordings.js';
import { YORI_RECORDINGS } from './yori/recordings.js';
import { ARENA_RECORDINGS } from './arenaRecordings.js';

const PLAYER = {
  bowDraw: record(0.08, 0.5, clip('bowString', 1, { rate: 0.8 })),
  bowShot: record(0.32, 0.4, clip('bowShot'), clip('swing', 0.4, { rate: 1.4, start: 0.01 })),
  arrowStick: record(0.25, 0.4, clip('arrowStick')),
  heavyFull: record(0.35, 0.8, clip('bladeRing', 0.6, { rate: 1.3 })),
  heavyReady: record(0.15, 0.9, clip('bladeDraw', 0.5, { rate: 1.2 })),
  heavySlash: record(0.26, 0.4, clip('bladeSweep'), clip('airSweep', 0.9, { rate: 0.9 })),
  heavyLand: record(0.54, 0.4, clip('slam', 1, { rate: 0.85 }), clip('rockBreak', 0.8, { start: 0.02 }), clip('rockFall', 0.4, { start: 0.12 })),
  heavyShot: record(0.58, 0.5, clip('bowShot', 1, { rate: 0.75 }), clip('airSweep', 0.8, { rate: 1.3, start: 0.01 }), clip('glint', 0.3)),
  heavyHit: record(0.51, 0.4, clip('slam'), clip('slash', 0.7, { rate: 0.85 }), clip('body', 0.6)),
  pierce: record(0.25, 0.6, clip('slice'), clip('arrowStick', 0.7, { rate: 1.2 })),
  arrowBurst: record(0.36, 0.5, clip('pop', 0.7, { rate: 1.3 }), clip('tinkle', 0.5, { rate: 1.2 })),
  hit: record(0.34, 0.35, clip('body')),
  bladeHit: record(0.35, 0.35, clip('slash', 0.9), clip('body', 0.7)),
  arrowHit: record(0.3, 0.35, clip('arrowStick', 1, { rate: 0.9 }), clip('body', 0.6, { rate: 1.1 })),
  hurt: record(0.35, 0.5, clip('body', 1, { rate: 0.85 }), clip('slam', 0.4)),
  wallSlam: record(0.72, 0.35, clip('slam', 1, { rate: 0.8 }), clip('rockBreak', 0.9), clip('rockFall', 0.6, { start: 0.1 })),
  redStun: record(0.49, 0.6, clip('slam', 0.9), clip('growl', 0.4, { rate: 0.8 })),
  goldStun: record(0.88, 0.6, clip('block', 0.9), clip('clash', 0.6, { rate: 0.8 })),
  stunRecover: record(0.47, 0.8, clip('swing', 0.6, { rate: 1.3 })),
  playerDeath: record(1.18, 0.7, clip('body', 0.8, { rate: 0.75 }), clip('metalBreak', 0.5, { rate: 0.8, start: 0.3 }), clip('moan', 0.3, { start: 0.1 })),
  soulBreak: record(0.82, 0.7, clip('shatter', 0.8, { rate: 0.8 }), clip('tinkle', 0.6, { rate: 0.7, start: 0.2 }), clip('shimmer', 0.4, { start: 0.1 })),
  soulAscend: record(0.95, 0.7, clip('magicRise', 0.8, { rate: 1.2 })),
  guardUp: record(0.11, 0.5, clip('bladeDraw', 1, { rate: 1.1 })),
  guardWhiff: record(0.14, 0.5, clip('swing', 1, { rate: 0.85 })),
  nearMiss: record(0.1, 0.4, clip('swing', 1, { rate: 1.25 })),
  heal: record(0.32, 0.8, clip('shimmer', 0.6)),
  healReady: record(0.3, 0.9, clip('glint', 0.4, { rate: 1.2 })),
  healDone: record(0.26, 0.8, clip('glint', 0.5)),
  healBreak: record(0.3, 0.5, clip('shatter', 0.8, { rate: 1.2 })),
  oathReady: record(0.13, 0.8, clip('bladeRing', 0.7)),
  oathStrike: record(0.33, 0.5, clip('clash', 0.8), clip('slash', 0.8)),
  rageRise: record(0.15, 0.5, clip('giant', 1, { rate: 0.8 }), clip('flare', 0.4)),
  longShot: record(0.27, 0.6, clip('slice', 1, { rate: 1.2 })),
  skillCast: record(0.3, 0.6, clip('airRise', 0.9, { rate: 1.6 }), clip('cast', 0.5, { start: 0.3 })),
  aegisUp: record(0.39, 0.7, clip('magicDeep', 0.7), clip('bladeRing', 0.4)),
  aegisHit: record(0.28, 0.5, clip('block', 1, { rate: 1.3 }), clip('tinkle', 0.4, { rate: 1.3 })),
  aegisBurst: record(0.57, 0.5, clip('shatter'), clip('blast', 0.8, { rate: 1.1 })),
  earthsplitter: record(0.79, 0.35, clip('blast', 0.8, { rate: 0.8 }), clip('rockBreak', 1, { rate: 0.85 }), clip('rockslide', 0.7, { from: 3.15, start: 0.08, length: 1.2, attack: 0.05 })),
  starfallCast: record(0.54, 0.7, clip('magicRise', 0.7, { rate: 1.6 }), clip('bowShot', 0.5)),
  starfallHit: record(0.27, 0.4, clip('arrowStick'), clip('arrowStick', 0.8, { rate: 1.15, start: 0.07 }), clip('swing', 0.5, { rate: 1.4 })),
  galeStep: record(0.15, 0.4, clip('gust', 0.9, { rate: 1.2, length: 0.6 }), clip('airSweep', 0.8, { rate: 1.2 })),
  ultimateReady: record(0.49, 0.8, clip('magicPulse', 0.6)),
  ultimateFreeze: record(0.76, 0.5, clip('bladeDraw', 0.9, { rate: 0.8 }), clip('iceFreeze', 0.5, { rate: 1.4, length: 0.7 })),
  ultimateCloseUp: record(0.42, 0.6, clip('magicRise', 0.9, { rate: 1.1 }), clip('bladeRing', 0.4, { start: 0.1 })),
  ultimateInk: record(0.36, 0.4, clip('slam', 0.9, { rate: 1.1 }), clip('clash', 0.6)),
  ultimateSlash: record(0.2, 0.35, clip('slash'), clip('airSweep', 0.7, { rate: 1.3 })),
  lastDawn: record(1.54, 0.55, clip('blast', 0.9, { rate: 0.75 }), clip('fireRoar', 0.6), clip('clash', 0.7, { rate: 0.7 })),
  worldSplitter: record(1.16, 0.35, clip('boom', 0.9), clip('rockBreak', 1, { rate: 0.75 }), clip('rockslide', 0.8, { from: 3.15, start: 0.1, length: 2, attack: 0.05 })),
  zeroStar: record(1.36, 0.55, clip('iceBurst', 0.8), clip('blast', 0.7, { rate: 1.1 }), clip('tinkle', 0.6, { rate: 0.7, start: 0.12 })),
  eyeOfTheStorm: record(0.75, 0.4, clip('thunderCrack', 1, { from: 1.1, length: 2 }), clip('gust', 0.7), clip('crackle', 0.5)),
  thunderAnswer: record(0.52, 0.4, clip('thunderCrack', 1, { from: 1.1, rate: 1.15, length: 1.4 }), clip('spark', 0.5)),
  dawnNight: record(0.8, 0.9, clip('shimmer', 0.4, { rate: 0.7 })),
  dawnRise: record(0.75, 0.9, clip('magicSwell', 0.7, { rate: 0.95 }), clip('airRise', 0.4, { rate: 0.75 })),
  dawnBreak: record(1.7, 0.9, clip('flare', 0.6, { rate: 0.8 }), clip('shimmer', 0.6), clip('dawnBirds', 0.5, { start: 0.15, length: 1.4, attack: 0.1 })),
  bannerField: record(0.6, 0.8, clip('coldWind', 0.7, { rate: 0.9, attack: 0.15, length: 1.1 })),
  bannerPlant: record(0.95, 0.7, clip('rockBreak', 0.7, { rate: 0.85 }), clip('woodKnock', 0.8, { rate: 0.7 }), clip('block', 0.4, { rate: 0.7 }), clip('clothSnap', 0.8, { rate: 0.8, start: 0.08 })),
  bannerFly: record(1.05, 0.8, clip('clothSnap', 1, { rate: 0.7 }), clip('gust', 0.6, { rate: 1.1 }), clip('bladeRing', 0.5, { rate: 0.8 })),
  sneakHit: record(0.3, 0.5, clip('slice'), clip('body', 0.6)),
};

const ENEMIES = {
  redCue: record(0.78, 1, clip('growl', 0.35, { rate: 0.8 })),
  goldCue: record(0.56, 1, clip('bladeRing', 0.3, { rate: 1.4 })),
  enemyAlert: record(0.14, 0.6, clip('growl', 0.9)),
  windupLunge: record(0.2, 0.6, clip('growl', 0.8, { rate: 0.85 })),
  windupSlash: record(0.13, 0.5, clip('bladeDraw')),
  windupProjectile: record(0.15, 0.7, clip('cast', 0.7)),
  enemyFeint: record(0.13, 0.5, clip('swing', 1, { rate: 1.1 })),
  enemyDash: record(0.14, 0.4, clip('airSweep', 1, { rate: 1.3 })),
  windupBlast: record(0.81, 0.7, clip('ember', 0.8), clip('crackle', 0.3)),
  windupBurrow: record(0.27, 0.5, clip('rockFall', 0.9, { rate: 0.85 })),
  burrowDive: record(0.39, 0.4, clip('rockFall', 1, { rate: 0.9 })),
  burrowErupt: record(0.89, 0.35, clip('rockBreak'), clip('blast', 0.6), clip('rockFall', 0.6, { start: 0.08 })),
  shieldBlock: record(0.34, 0.35, clip('block')),
  shieldBreak: record(0.49, 0.4, clip('metalBreak'), clip('block', 0.9, { rate: 0.8 })),
  mendCast: record(0.16, 0.8, clip('shimmer', 0.6, { rate: 1.1 })),
  blueGather: record(0.75, 0.8, clip('magicRise', 0.8, { rate: 0.6 })),
  blueBreak: record(1.08, 0.5, clip('shatter', 1, { rate: 0.85 }), clip('tinkle', 0.7, { start: 0.08 }), clip('clash', 0.6)),
  blueBlast: record(1.57, 0.45, clip('boom', 1, { rate: 1.15 }), clip('iceBurst', 0.6)),
  bossBreak: record(0.98, 0.5, clip('metalBreak', 0.9, { rate: 0.8 }), clip('slam', 0.9, { rate: 0.8 })),
  bossName: record(0.93, 0.6, clip('slam', 0.8, { rate: 0.7 }), clip('bladeRing', 0.6, { rate: 0.6 })),
  summonCall: record(0.57, 0.6, clip('moan', 0.9)),
  enemyLunge: record(0.25, 0.4, clip('snarl', 0.7), clip('airSweep', 0.9, { rate: 1.2 })),
  enemySlash: record(0.22, 0.35, clip('slash', 0.9), clip('swing', 0.7)),
  enemySlashRed: record(0.19, 0.45, clip('bladeSweep', 1, { rate: 0.9 }), clip('snarl', 0.6, { rate: 0.85 })),
  enemySlashGold: record(0.21, 0.5, clip('bladeSweep'), clip('bladeRing', 0.5, { rate: 1.2 })),
  enemyShot: record(0.18, 0.45, clip('cast', 0.9, { rate: 1.3 })),
  enemyShotRed: record(0.19, 0.45, clip('flare'), clip('cast', 0.6)),
  enemyShotGold: record(0.2, 0.6, clip('glint', 0.8), clip('cast', 0.6, { rate: 1.2 })),
  shotBreak: record(0.26, 0.5, clip('tinkle', 0.9, { rate: 1.3, length: 0.3 })),
  enemyDeath: record(0.23, 0.5, clip('beastDie')),
  commonDeath: record(0.3, 0.5, clip('beastDie', 0.8, { rate: 1.1 }), clip('pop', 0.4, { rate: 1.3 })),
  eliteDeath: record(0.54, 0.4, clip('beastDie', 1, { rate: 0.85 }), clip('shatter', 0.8, { start: 0.26 }), clip('metalBreak', 0.5, { start: 0.28 })),
  legendFuse: record(0.77, 0.6, clip('magicRise', 0.8, { rate: 0.9 }), clip('fireSurge', 0.4)),
  legendBlast: record(1.21, 0.35, clip('boom'), clip('rockBreak', 0.7, { rate: 0.8 }), clip('beastDie', 0.6, { rate: 0.7 })),
  bossFocus: record(0.53, 0.7, clip('warp', 0.7, { rate: 1.6 })),
  campHorn: record(1.1, 1, clip('troll', 0.25, { rate: 1.1 })),
  sparHit: record(0.27, 0.4, clip('woodKnock')),
  whistleAnswer: record(0.44, 0.5, clip('beastRoar', 0.8, { rate: 0.8 })),
  whistleArrival: record(0.83, 0.5, clip('slam', 0.9, { rate: 0.7 }), clip('rockslide', 0.5, { from: 3.15, length: 1.2, attack: 0.05 })),
};

const CUTSCENES = {
  portalSeal: record(0.86, 0.6, clip('warp', 0.7, { rate: 1.8 }), clip('metalBreak', 0.6, { rate: 0.7, start: 0.2 })),
  riftRumble: record(0.67, 0.45, clip('thunderRoll', 0.9, { from: 1, length: 2.2, attack: 0.15 }), clip('rockslide', 0.5, { from: 3.15, length: 1.6, attack: 0.3 })),
  riftStrike: record(0.77, 0.4, clip('thunderCrack', 1, { from: 1.1, length: 2.6 }), clip('spark', 0.6)),
  riftZap: record(0.98, 0.45, clip('spark'), clip('crackle', 0.7, { start: 0.03, length: 0.3 })),
  riftTear: record(0.81, 0.45, clip('warp', 0.7, { rate: 1.4 }), clip('shatter', 0.8, { rate: 0.7, start: 0.3 }), clip('thunderRoll', 0.6, { from: 1, start: 0.3, length: 1.8 })),
  riftClose: record(1.02, 0.6, clip('warp', 0.8, { rate: 1.4 }), clip('shatter', 0.7, { rate: 0.8, start: 0.38 })),
  introForm: record(1.09, 0.6, clip('moan', 0.8, { rate: 0.7 }), clip('gust', 0.6)),
  introName: record(0.76, 0.7, clip('slam', 0.7, { rate: 0.65 }), clip('bladeRing', 0.7, { rate: 0.55 })),
  outroBlow: record(0.66, 0.4, clip('bladeSweep', 1, { rate: 0.8 }), clip('slam', 0.9, { rate: 0.75 }), clip('clash', 0.6, { rate: 0.7 })),
  outroCrack: record(1.14, 0.4, clip('iceCrack', 1, { length: 0.4 }), clip('shatter', 0.5, { rate: 1.1 })),
  outroBreak: record(1.22, 0.45, clip('shatter', 1, { rate: 0.7 }), clip('glacierBreak', 0.7, { length: 1.8 }), clip('tinkle', 0.7, { rate: 0.6, start: 0.25 })),
  portalOpen: record(0.65, 0.6, clip('magicSwell', 0.8, { rate: 1.3 }), clip('gust', 0.4, { start: 0.1 })),
  portalPass: record(0.45, 0.6, clip('airRise', 0.8, { rate: 2 }), clip('shimmer', 0.4, { rate: 1.3 })),
  portalEnter: record(1.1, 0.6, clip('warp', 0.8), clip('gust', 0.5, { rate: 0.8 })),
  cinematicStep: record(2.02, 0.4, clip('rockFall', 0.7, { rate: 1.2, length: 0.12 })),
  victory: record(0.88, 1, clip('shimmer', 0.3, { start: 0.5 })),
  defeat: record(1.47, 1, clip('coldWind', 0.35, { length: 3, attack: 0.6 })),
  endingKneel: record(1.35, 0.7, clip('metalBreak', 0.5, { rate: 0.7 }), clip('rockFall', 0.4, { rate: 0.8 })),
  endingFloat: record(1.27, 0.9, clip('shimmer', 0.3, { rate: 0.6, attack: 0.5 })),
  endingGate: record(0.94, 0.8, clip('magicSwell', 0.5, { rate: 0.7 })),
};

const ITEMS = {
  totemWake: record(0.5, 0.9, clip('airRise', 0.35, { rate: 0.7, length: 0.5 })),
  totemRise: record(0.6, 0.8, clip('airRise', 0.7, { rate: 1.5 }), clip('magicRise', 0.5, { rate: 1.7 })),
  totemCrack: record(0.75, 0.6, clip('woodCrack', 0.8, { rate: 0.9 }), clip('rockBreak', 0.55, { rate: 1.25, start: 0.12, length: 0.3 }), clip('woodCrack', 1, { rate: 0.75, start: 0.24 })),
  totemBurst: record(1.15, 0.6, clip('rockBreak', 0.9, { rate: 0.8 }), clip('shatter', 0.9, { rate: 0.85 }), clip('blast', 0.6, { rate: 0.9 }), clip('tinkle', 0.6, { rate: 0.8, start: 0.12 })),
  totemReturn: record(0.75, 0.9, clip('magicSwell', 0.55, { rate: 1.5 }), clip('shimmer', 0.6, { rate: 1.1, start: 0.3 })),
  baitLand: record(0.35, 0.7, clip('wetFall', 0.8, { rate: 1.3 })),
  baitTaken: record(0.6, 0.7, clip('waterGulp', 1, { rate: 0.85 }), clip('bigBubbles', 0.6, { rate: 0.9, start: 0.12 })),
  keyTurn: record(0.35, 0.9, clip('glint', 0.4, { rate: 0.8 }), clip('chain', 0.5, { rate: 1.3, start: 0.44, length: 0.3 })),
  gateCrack: record(0.6, 0.7, clip('rockBreak', 0.8, { rate: 0.8 }), clip('rockFall', 0.6, { rate: 0.8, start: 0.15 })),
};

const LOOPS = {
  ...KIYO_LOOP_RECORDINGS,
  ...DAGGER_LOOP_RECORDINGS,
  sunBeamBurn: record(1, 0.6, clip('fireLoop', 0.7, { rate: 0.8 }), clip('fireLoop', 0.5, { rate: 1.13 })),
  sandDig: record(1, 0.5, clip('sandLoop', 0.7, { rate: 0.9 }), clip('sandLoop', 0.5, { rate: 1.37 })),
  frostPresence: record(1, 0.8, clip('coldWind', 0.6)),
  morningBirds: record(1, 0, clip('dawnBirds', 1)),
  morningFire: record(1, 0.6, clip('fireLoop', 0.6, { rate: 0.7 })),
};

export const RECORDING_GROUPS = { player: PLAYER, items: ITEMS, summoner: SUMMON_RECORDINGS, mage: MAGE_RECORDINGS, ronin: KATANA_RECORDINGS, reaper: REAPER_RECORDINGS, assassin: DAGGER_RECORDINGS, enemies: ENEMIES, bosses: BOSS_RECORDINGS, kiyo: KIYO_RECORDINGS, pash: PASH_RECORDINGS, yori: YORI_RECORDINGS, arena: ARENA_RECORDINGS, zen: ZEN_RECORDINGS, ultimates: { ...ULTIMATE_RECORDINGS, ...BEAST_SCENE_RECORDINGS, ...MAGE_SCENE_RECORDINGS }, cutscenes: { ...CUTSCENES, ...CROSSING_RECORDINGS } };
export const RECORDINGS = Object.assign({}, ...Object.values(RECORDING_GROUPS));
export const LOOP_RECORDINGS = LOOPS;
