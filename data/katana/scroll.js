export const SCROLL_COLORS = { paper: '#26215a', deep: '#17133c', edge: '#0f0c2b', fiber: '#8d84d6', ink: '#efeaff', soft: '#b3aadf', faint: '#6f66ab', line: '#8f86cf', glow: '#b9a8ff', mark: '#ffffff', gold: '#ffc83d', red: '#ff5a4a', silver: '#ece8fd', dark: '#0b0820' };

export const PAGE_DRIFT = {
  size: { width: 29, height: 39 },
  unroll: 0.42,
  fall: 1.75,
  rest: 0.75,
  fly: 0.85,
  rise: 58,
  aside: 96,
  swing: { turns: 1.6, width: 36, tilt: 0.55 },
  glow: { radius: 46, opacity: 0.5 },
  trail: { every: 0.035, life: 0.55, size: 2.6, spread: 12 },
  curve: 90,
  seed: 415,
};

export const SCROLL_GLOW = {
  halo: { radius: 34, opacity: 0.5, rate: 0.42 },
  ring: { grow: 26, duration: 0.7, line: 2.2 },
  dot: { radius: 4.5, inset: 3 },
  mark: { duration: 1.5, size: 9, lift: 26, lit: 0.3, tilt: -0.5 },
};
