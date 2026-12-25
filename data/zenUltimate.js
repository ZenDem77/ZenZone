export const ZEN_ULTIMATE = {
  when: { half: 0.5, last: 0.25, floor: 0.05, patience: 12 },
  meter: { hits: 6, parry: 1.5, dodge: 0.75, surge: 2 },
  warning: { duration: 2, glide: 0.9, face: 'closed' },
  spots: { zen: { x: 640, y: 236 }, player: { x: 640, y: 540 } },
  mercy: 0.5,
  hit: { share: 5, opening: 2.4 },
  parry: { window: 0.35, share: 2, stun: 3 },
};

export const ZEN_ULTIMATE_TEXT = {
  line: { standard: 'Only one world walks out.', simple: 'Only one world will be left.' },
  early: { standard: 'Too early!', simple: 'Too early!' },
  held: { standard: 'You held the worlds apart!', simple: 'You held the worlds apart!' },
};

export const WORLD_END = {
  drift: { ease: 6, jump: 0.3 },
  hudFade: 0.5,
  flashFade: 0.35,
  omens: [0.05, 0.5, 1],
};

export const PARRY_PROMPT = {
  lead: 1.2,
  drop: 176,
  fade: 0.2,
  scale: 1.5,
  ring: { color: '#ffc83d', dark: '#2a1c05', reach: 250, width: 7, seconds: 0.85, fade: 0.12, missed: 0.3 },
  early: { color: '#ffffff', outline: '#160b2a', size: 26, rise: 26, duration: 0.7, fadeFrom: 0.5 },
};

export const OMEN = {
  dim: 0.8,
  streaks: 46,
  seed: 5150,
  near: 90,
  far: 620,
  width: 3,
  rate: 1.7,
  color: '#a985ff',
  core: '#f1e9ff',
  veil: '#07030f',
  glow: 230,
  line: { x: 640, y: 116, size: 24, fade: 0.35, spread: 4 },
  held: { color: '#ffe9a8', outline: '#2a1c05', outlineWidth: 6, size: 24, rise: 18, duration: 2, fadeFrom: 0.6, lift: 164 },
};

export const WORLD_METER = {
  y: 60,
  reach: 74,
  radius: 7,
  ease: 7,
  fade: 5,
  track: { color: '#ffffff', opacity: 0.22, width: 2 },
  outline: '#160b2a',
  worlds: [{ side: -1, body: '#7fce6b', shade: '#3f8a4a' }, { side: 1, body: '#ffb861', shade: '#c26a2c' }],
  touch: { color: '#cbb2ff', radius: 34, pulse: 5 },
};
