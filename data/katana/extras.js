import { FallingPetal } from '../../entities/passives/FallingPetal.js';
import { Unseen } from '../../entities/passives/Unseen.js';
import { Zanshin } from '../../entities/passives/Zanshin.js';

const RAYS = {
  normal: { color: '#ffffff', core: '#ffffff', rays: [{ turn: 0, long: 1 }], size: 0.85, glow: 0.22, motes: 0 },
  red: { color: '#ff4a3d', core: '#fff1ec', rays: [{ turn: 0, long: 1.5 }, { turn: 90, long: 0.5 }], size: 1, glow: 0.5, motes: 5 },
  gold: { color: '#ffc21f', core: '#fffbe6', rays: [{ turn: 0, long: 1.35 }, { turn: 90, long: 1.35 }, { turn: 45, long: 0.55 }, { turn: 135, long: 0.55 }], size: 1, glow: 0.5, motes: 7 },
  blue: { color: '#4aa8ff', core: '#eef8ff', rays: [{ turn: 30, long: 1.15 }, { turn: 90, long: 1.15 }, { turn: 150, long: 1.15 }], size: 1, glow: 0.5, motes: 6 },
};

export const KATANA_EXTRAS = {
  zanshin: {
    type: Zanshin,
    name: 'Zanshin',
    label: 'Foresight',
    text: {
      standard: 'Enemies glint {lead}s before they attack, in the color of the attack. Feints never glint.',
      simple: 'Enemies glint before they attack. No glint means they are pretending.',
    },
    lead: 0.25,
    tie: 0.12,
    answer: 2.2,
    voice: { sound: 'zanshin', pitch: { normal: 1, red: 0.84, gold: 1.19, blue: 0.67 }, gain: { normal: 1, red: 1.8, gold: 1.8, blue: 1.8 } },
    push: { out: 0.075, open: 0.06, hold: 0.24, close: 0.22 },
    glint: {
      life: 0.66,
      labelGap: 46,
      mouth: { size: 15, open: 0.045, close: 0.2 },
      thread: { head: 0.085, tail: 0.12, sweep: 0.3, width: 3.4, glow: 10, opacity: 0.3, sag: 0.09, ring: 7.5, calm: 7, points: 18 },
      sweep: { at: 0.06, time: 0.2, width: 0.5, tilt: -0.62, opacity: 0.8 },
      star: { at: 0.06, open: 0.055, hold: 0.14, close: 0.17, reach: 27, share: 0.5, width: 0.105, turn: -24, drift: 16, over: 1.3, outline: 3 },
      mote: { speed: 74, rise: 30, drag: 4.2, life: 0.46, size: 2.6 },
      kinds: RAYS,
    },
  },
  unseen: {
    type: Unseen,
    name: 'Unseen',
    label: 'Stealth',
    text: {
      standard: 'Enemies ignore you until you strike, then those within {reach}px join in. Bosses and some quest enemies still come.',
      simple: 'Enemies do not see you until you attack. Bosses and some quest enemies still do.',
    },
    reach: 300,
  },
  petal: {
    type: FallingPetal,
    name: 'Falling Petal',
    label: 'Auto-dodge',
    text: {
      standard: 'While you charge, up to {most} normal, red or gold hits pass you by. You keep the charge.',
      simple: 'While you charge, you dodge up to {most} hits by yourself. Blue ones still hit.',
    },
    most: 2,
    hits: ['normal', 'red', 'gold'],
    passes: 0.2,
    step: { distance: 58, duration: 0.18, easePower: 3 },
    slow: { duration: 0.16, factor: 0.45 },
    sway: { lean: 9, turn: 0.42, rate: 13, damp: 6.5 },
    voice: { sound: 'petalDrift', last: 0.84 },
    ghosts: { count: 4, life: 0.34, opacity: 0.32 },
    pair: { spots: [[-138, 1.32], [-42, 1.32]], size: 10, open: 0.26, gap: 0.07, close: 0.18, bob: { rate: 1.7, size: 2.4, turn: 0.24 }, follow: 15 },
    drift: {
      ghost: { life: 0.42, opacity: 0.85 },
      count: 28,
      spread: 21,
      size: [5.4, 10],
      speed: [60, 330],
      fan: 46,
      drag: 3.4,
      fall: [16, 40],
      sway: { size: [10, 26], rate: [3.4, 5.6] },
      life: [0.85, 1.7],
      peel: 0.13,
      fade: 0.38,
      colors: ['#ffffff', '#f6f1ff', '#ffffff', '#e4d9ff'],
      back: '#b7a8ec',
      vein: '#a99be0',
      line: '#2c2446',
      breath: { width: 30, reach: 64, time: 0.3, color: '#e9e2ff', opacity: 0.5 },
    },
  },
};
