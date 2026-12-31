export const BLOOD = {
  cost: 0.03,
  floor: 0.3,
  drained: 0.5,
  marks: [{ share: 0.06, sound: 'bloodLow' }, { share: 0.12, sound: 'bloodHalf' }, { share: 0.18, sound: 'bloodFull' }],
  losses: { normal: 0, red: 0.06, gold: 0.06, blue: 0.12 },
  call: { from: 24, reach: 230, duration: 0.55, line: 6 },
  bar: { color: '#4a0710', edge: '#b9a6a0', mark: '#e8ded4', full: 0.35, rate: 5, follow: 14 },
  drops: { most: 6, partial: 0.55, whole: 0.985, orbit: 44, size: [3.4, 5.6], rate: 1.5, bob: 5, rise: 0.35, ink: '#1a0508', color: '#6d0a16', light: '#c2313c' },
};
