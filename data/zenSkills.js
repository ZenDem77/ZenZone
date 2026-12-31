export const ZEN_COLORS = {
  ink: '#17102b',
  deep: '#241a45',
  body: '#3a2f66',
  edge: '#9b7bff',
  pale: '#dccdff',
  glow: '#8a5cff',
  night: '#070b26',
  rock: ['#4a5c96', '#6f84c4', '#2f3c6e'],
  prompt: { lift: 68, size: { width: 66, height: 42 } },
  echo: { color: '#7a5cf0', tint: 0.5, opacity: 0.84, label: { size: 20, gap: 44, area: { width: 110, height: 30 } } },
};

export const ZEN_THROW = {
  speed: 1500,
  shortest: 0.14,
  longest: 0.5,
  squash: { along: 1.35, across: 0.76, hold: Infinity, release: 0.12 },
  land: { along: 0.66, across: 1.3, hold: 0.08, release: 0.2 },
  spacing: 42,
  ghost: { duration: 0.28, opacity: 0.45 },
};

export const ZEN_SKILLS = {
  grasp: {
    type: 'red', style: 'skill', windup: 0.95, reach: 285, instead: 'redLunge', rest: 9, face: 'smug',
    length: 335, width: 124, share: 0.5,
    hold: { time: 1.05, distance: 122, settle: 0.22, margin: { side: 178, top: 190, bottom: 270 }, flight: 330, turn: [140, 320] },
    free: { stun: 0.9, push: { distance: 130, duration: 0.25, easePower: 3 }, guard: 0.35 },
  },
  chain: {
    type: 'red', style: 'skill', windup: 0.95, reach: 620, instead: 'gold', rest: 9, face: 'menace',
    length: 760, width: 46, share: 0.25, lean: 90, kick: { magnitude: 5, duration: 0.14 },
    pull: { time: 0.42, gap: 34, grace: 0.12 },
    broken: { stun: 1 },
  },
  chainSlash: { type: 'red', style: 'slash', voice: 'cut', windup: 0.6, share: 0.75, reach: Infinity, blind: true },
  rally: {
    type: 'gold', style: 'skill', windup: 1, reach: 720, rest: 16, quiet: true, cue: false, face: 'sly',
    radius: 26, returns: [2, 3], arc: { base: 30, room: 280, share: 0.45 },
    flights: [{ speed: 380, least: 1 }, { speed: 470, least: 0.84 }, { speed: 570, least: 0.72 }, { speed: 680, least: 0.62 }],
    back: { speed: 760, least: 0.48 },
    past: 620,
    win: { multiplier: 2.5, stun: 2.4 },
    guard: 0.3,
  },
  swap: {
    type: 'normal', style: 'skill', windup: 0.6, reach: Infinity, blind: true, rest: 8,
    blast: { radius: 125, delay: 1 },
  },
  friends: {
    type: 'normal', style: 'skill', windup: 0.75, reach: Infinity, blind: true, rest: 11, quiet: true,
    appear: 0.45, fade: 0.5, margin: { side: 24, top: 60, bottom: 110 }, clearance: 320,
    calls: [
      { id: 'matt', move: 'charge', distance: 430 },
      { id: 'qyrie', move: 'moonslash', distance: 185 },
      { id: 'terence', move: 'icicles', distance: 330 },
      { id: 'frank', move: 'dive', distance: 270 },
    ],
  },
  still: {
    type: 'normal', style: 'skill', windup: 0.7, reach: Infinity, blind: true, rest: 11, cue: false,
    hold: { time: 1.7, grace: 0.12 }, opening: 2.2, counter: 'stillCut', shake: { magnitude: 6, duration: 0.16, decay: true },
  },
  surge: { type: 'blue', style: 'surge', windup: 2.2, still: 0.35, marks: 3, stun: 1.6, reach: Infinity, blind: true, within: 420, pace: { first: 14, cooldown: 24 }, share: 0.5, pull: { speed: 80, near: 125 } },
};
