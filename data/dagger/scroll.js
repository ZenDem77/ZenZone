export const LINK_COLORS = { paper: '#d3dceb', deep: '#bcc9de', edge: '#5b6a88', rim: '#8c9cba', fiber: '#7182a3', ink: '#0b1124', soft: '#33425f', faint: '#6c7c9b', line: '#4a5a7a', glow: '#1f4aa8', halo: '#8fd2ff', mark: '#1f4aa8', dark: '#060918', night: '#46536e' };

export const LINK_PAGE = {
  light: { near: '#a4b3cd', far: '#56657f' },
  foe: { color: '#6b7892', outline: '#10172b', attackStyles: ['slash'], feint: 0.62 },
  button: { fill: '#15244c', hover: '#23397a', disabled: '#7e8ba5', outline: '#0b1124', text: '#eef8ff', lineWidth: 1.6, radius: 3 },
  bar: { track: '#eaf0f9', line: '#4a5a7a', zones: { dodge: '#b3261c', parry: '#6e4a02', perfect: '#0b1124' } },
};

export const LINK_SIGN = {
  long: 1.02,
  round: 0.56,
  tilt: -0.62,
  ink: '#0b1124',
  steel: '#e4ecf8',
  lit: '#2c5fc0',
  wide: { ink: 0.62, core: 0.34 },
  gap: 0.72,
  between: { size: 5.2, room: 21, flat: 0.34, colors: { color: '#7d8eae', ink: '#0b1124' } },
  end: { away: 25, tilt: 0.5, size: 6 },
  dot: { ink: '#0b1124', light: '#8fd2ff' },
};

export const LINK_DRIFT = {
  colors: { ink: '#04050d', steel: '#c3d2ea', shine: '#8fd2ff', glow: '#4f8fd6', spark: '#cdeaff' },
  size: 15,
  line: { ink: 9, steel: 5.4, shine: 1.8 },
};

const small = (x, y) => ({ type: 'line', points: Array.from({ length: 17 }, (_, index) => {
  const angle = (index / 16) * Math.PI * 2;
  const [along, side] = [Math.cos(angle) * 0.46, Math.sin(angle) * 0.27];
  return [Number((x + (along - side) * Math.SQRT1_2).toFixed(3)), Number((y + (along + side) * Math.SQRT1_2).toFixed(3))];
}) });

export const LINK_TAB = {
  label: 'The Loose Link',
  icon: [
    small(-0.42, -0.5),
    small(0.1, 0.02),
    { type: 'line', points: [[0.5, 0.36], [0.82, 0.6], [0.78, 0.86], [0.52, 0.88], [0.3, 0.66]] },
  ],
};
