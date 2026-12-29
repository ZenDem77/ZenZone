export const KATANA_COMBO = {
  keys: [{ act: 'slip', label: 'answer' }, { act: 'skill' }, { act: 'draw', label: 'draw' }, { act: 'skill' }, { act: 'skill' }],
  labels: {
    answer: { standard: 'Red or gold', simple: 'Red or gold' },
    draw: { standard: 'Hold: +1 use', simple: 'Hold: +1 use' },
  },
};

export const COMBO_STRIP = {
  presses: ['skill', 'hold'],
  size: 36,
  label: { size: 20, below: 9 },
  total: { size: 26, room: 84 },
  waiting: 0.42,
  arrow: { size: 6, line: 2.2 },
  danger: { offset: 4, line: 2.4, radius: 0.3 },
  glow: { offset: 9, opacity: 0.32, radius: 0.36 },
  keys: { size: 36, line: 2, ink: '#efeaff', fill: '#3a3280', blood: '#b9a8ff' },
};
