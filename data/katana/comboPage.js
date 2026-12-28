export const KATANA_COMBO = {
  keys: [{ act: 'slip', label: 'answer' }, { act: 'skill' }, { act: 'draw', label: 'draw' }, { act: 'skill' }, { act: 'skill' }],
  labels: {
    answer: { standard: 'Red or gold', simple: 'Red or gold' },
    draw: { standard: 'Hold: +1 use', simple: 'Hold: +1 use' },
  },
};

export const COMBO_STRIP = {
  presses: ['skill', 'hold'],
  top: 345,
  size: 25,
  label: { size: 11, below: 5 },
  total: { size: 20, room: 62 },
  waiting: 0.42,
  arrow: { size: 4, line: 1.8 },
  danger: { offset: 4, line: 2.4, radius: 0.3 },
  glow: { offset: 9, opacity: 0.32, radius: 0.36 },
  keys: { size: 25, line: 1.6, ink: '#efeaff', fill: '#3a3280', blood: '#b9a8ff' },
};
