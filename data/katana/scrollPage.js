export const SCROLL_PAGE = {
  sheet: { inset: -18, seed: 2207, corner: 5, jitter: 2.6, step: 11, fibers: 210, washes: 7 },
  margin: 24,
  signs: { top: 34, size: 11, gap: 35, hit: 17, chosen: 1.35, dot: 3.2, first: 0.14, rest: 0.72 },
  title: { top: 78, size: 25 },
  stage: { top: 96 },
  bar: { top: 347, height: 15, label: 11 },
  text: { top: 354, topBar: 394, size: { standard: 16, simple: 19 }, line: 1.4 },
  extra: { size: 13, line: 18, gap: 8 },
  goal: { bottom: 74, size: 14, mark: 8 },
  foot: { bottom: 20, height: 32, width: 150, arrow: 30, dot: 3, dotGap: 13 },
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
