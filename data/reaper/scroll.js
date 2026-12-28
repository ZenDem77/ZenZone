export const BANDAGE_COLORS = { paper: '#ddd0ba', deep: '#bfae95', edge: '#8a7763', rim: '#6d5b4b', fiber: '#8d7a66', ink: '#24120f', soft: '#5d443b', faint: '#8f7b69', line: '#6d5548', glow: '#7d101c', halo: '#e9dcc6', mark: '#7d101c', dark: '#1a0c0a', night: '#6a5c50' };

export const BANDAGE = {
  wraps: { every: 92, lean: 34, stains: 5, stain: '#4a0710', lit: 0.72, tall: 320, line: 0.16, shade: 0.16 },
  light: { near: '#b8aa97', far: '#6a5c50' },
  foe: { color: '#7f7467', outline: '#241a18', attackStyles: ['slash'], feint: 0.62 },
  button: { fill: '#4a1a1c', hover: '#6d2226', disabled: '#8c7a6a', outline: '#24120f', text: '#f3e9d8', lineWidth: 1.6, radius: 4 },
  bar: { track: '#f0e6d4', line: '#6d5548', zones: { dodge: '#b3261c', parry: '#94660a', perfect: '#24120f' } },
};

export const BANDAGE_DRIFT = {
  colors: { cloth: '#e2d6c1', ink: '#2a1713', shade: '#a8967f', stain: '#6d0a16', glow: '#d9c7a6', spark: '#e9dcc6' },
  strip: { long: 58, wide: 13, waves: 1.35, sway: 7, rate: 3.2, steps: 18 },
};

export const DROP_SIGN = { line: 1.5, ink: '#24120f', empty: '#cbbca5', blood: '#7d101c', light: '#c2313c' };

const strip = [[-0.86, -0.62], [0.62, -0.86], [0.86, -0.4], [-0.6, -0.12]];

export const REAPER_TAB = {
  label: 'Bandage Notes',
  ribbonColor: '#5a1a1e',
  icon: [
    { type: 'fill', points: strip },
    { type: 'fill', points: [[-0.72, 0.06], [0.74, -0.2], [0.84, 0.24], [-0.62, 0.5]] },
    { type: 'line', points: [[-0.6, 0.7], [-0.1, 0.6], [0.2, 0.86], [0.6, 0.66]] },
  ],
};
