const CUT = { style: 'slash', art: 'cut', voice: 'cut' };
const STEP = { style: 'step', art: 'step', voice: 'step', blind: true, reach: 640, instead: 'shots', arcDegrees: 210, sweepDuration: 0.12, visualDuration: 0.24 };
const TEAR = { type: 'normal', share: 0.45, delay: 0.75, sound: 'tearSnap' };

const LATE = { ...TEAR, share: 0.45 };

export const ZEN_STYLE = {
  slash: { ...CUT, type: 'normal', reach: 255, instead: 'lunge', share: 0.85, tear: { ...TEAR, radius: 215, width: 54, arcDegrees: 150 } },
  redSlash: { ...CUT, type: 'red', reach: 255, instead: 'redLunge', share: 0.85, tear: { ...TEAR, delay: 0.85, length: 560, width: 58 } },
  lunge: { ...STEP, type: 'normal', windup: 0.55, share: 0.9, gap: 128, radius: 200, lateTear: { ...LATE, radius: 162, width: 52, arcDegrees: 150 } },
  redLunge: { ...STEP, type: 'red', windup: 0.9, share: 0.9, gap: 136, radius: 230, lateTear: { ...LATE, delay: 0.85, radius: 190, width: 56, arcDegrees: 160 } },
  gold: { type: 'gold', reach: Infinity, lateTear: { ...LATE, delay: 0.85, radius: 300, width: 60, arcDegrees: 150 } },
  fifth: { ...STEP, voice: 'fifth', type: 'gold', windup: 1.35, share: 1, gap: 120, radius: 285, arcDegrees: 230, opening: 3 },
  stillCut: { ...STEP, type: 'normal', windup: 0.42, share: 0.9, gap: 122, radius: 205 },
  shots: {
    type: 'normal', style: 'projectile', art: 'stars', voice: 'stars', windup: 0.5, reach: 975, share: 0.35,
    count: 5, orbit: 118, spin: 2.6, gather: 0.22, lock: 0.24, pull: 26, lead: 0.12, speed: 640, radius: 13, range: 1500, keep: 2,
    rhythms: [[0.35, 0.6, 0.85, 1.1, 1.35], [0.35, 0.47, 0.95, 1.07, 1.55], [0.4, 0.52, 0.64, 1.3, 1.42], [0.35, 0.8, 1.1, 1.3, 1.42]],
  },
};

export const STYLE_ART = {
  space: { deep: '#0b0722', mid: '#2b1a5e', star: '#efe6ff', stars: 16 },
  body: { early: 0.12, through: 0.06, hold: 0.16, recover: 0.2, lean: 1.4, forward: 30, side: 26, stretch: 0.22, swallow: 0.14, fierce: 0.34, settled: 10 },
  tear: { after: 0.14, opens: 0.12, warn: 0.26, jag: 6, steps: 22, slit: 1, crack: { jag: 10, ink: 8, line: 3 }, shards: { count: 12, reach: 90, size: 17 }, snap: 26 },
  cut: { near: 0.75, done: 0.62, trail: 0.3, layers: 4, opacity: 0.34, lean: 0.35, wide: 0.24, edge: '#ffffff', glow: { normal: '#b79bff', red: '#ff5a5a', gold: '#ffd35c' }, deep: { normal: '#3a2470', red: '#5c1022', gold: '#6b430a' } },
  step: { tall: 98, wide: 30, trail: 0.36, burst: { count: 14, reach: 150, size: 24 }, out: { along: 1.45, across: 0.68, hold: 0.05, release: 0.2 } },
  star: { points: 7, seed: 41, size: 1.85, trail: 90, fallen: 0.4, launch: { time: 0.24, reach: 58 }, kick: { along: 1.16, across: 0.88, hold: 0.03, release: 0.12 } },
};
