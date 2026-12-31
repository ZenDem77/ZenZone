export const ALL_FOUR = {
  when: 0.3,
  gather: 1.2,
  pause: 0.18,
  longest: 7,
  join: 0.95,
  share: 0.7,
  opening: 3,
  finisher: 'fifth',
  spot: { x: 640, y: 185 },
  appear: 0.45,
  fade: 0.6,
  margin: { side: 24, top: 60, bottom: 110 },
  clearance: 320,
  calls: [
    { id: 'matt', move: 'charge', distance: 430 },
    { id: 'qyrie', move: 'moonslash', distance: 185 },
    { id: 'terence', move: 'icicles', distance: 330 },
    { id: 'frank', move: 'dive', distance: 270 },
  ],
};

export const ALL_FOUR_ART = {
  night: { color: '#080518', opacity: 0.46, fade: 0.5 },
  light: { radius: 104, spin: 0.9, size: 15, gone: 6, glow: 0.8, rise: 0.5 },
  exit: { radius: 92, spin: 5.5, size: 12 },
  burst: { time: 0.62, reach: 330, size: 30, count: 12, ring: { reach: 380, width: 22 } },
  line: { size: 30, offset: 66, top: 96 },
};
