export const SCROLL_PAGE = {
  sheet: { inset: -18, seed: 2207, corner: 5, jitter: 2.6, step: 11, fibers: 210, washes: 7 },
  margin: 26,
  signs: { top: 42, size: 15, gap: 66, hit: 31, chosen: 1.35, dot: 5, first: 0.14, rest: 0.72 },
  title: { gap: 56, size: 30 },
  body: { gap: 22, column: 30 },
  video: { most: 1.2, below: 8 },
  bar: { gap: 26, combo: 18, height: 20, label: 20, hit: 44 },
  text: { size: { standard: 24, simple: 26 }, line: 1.34, least: 20 },
  extra: { size: 21, line: 27, gap: 14 },
  goal: { gap: 26, size: 20, mark: 10 },
  foot: { bottom: 18, height: 64, width: 250, arrow: 70, chevron: 12, chevronLine: 4, dot: 5, dotGap: 18, middle: 74, fontSize: 22 },
  turn: 0.22,
  button: { fill: '#3a3280', hover: '#4f45a6', disabled: '#221d4d', outline: '#8f86cf', text: '#efeaff', lineWidth: 1.6, radius: 6 },
};

export const TIMING_BAR = {
  span: 0.6,
  track: '#0f0c2b',
  line: '#8f86cf',
  zones: { dodge: '#ff5a4a', parry: '#ffc83d', perfect: '#ece8fd', slip: '#cfc4ff' },
  dim: 0.35,
  head: { width: 3, over: 5 },
  mark: { size: 6 },
};

export const TIMING_TEXT = {
  hit: { standard: 'Hit', simple: 'Hit' },
  dodge: { standard: 'Dash here', simple: 'Dash' },
  parry: { standard: 'Parry', simple: 'Parry' },
  perfect: { standard: 'Perfect', simple: 'Perfect' },
  slip: { standard: 'Blink here', simple: 'E', touch: { standard: 'Blink here', simple: 'Skill' } },
};
