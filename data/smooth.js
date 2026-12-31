export const SMOOTH = {
  mostSparks: 240,
  window: 2.5,
  settle: 1.5,
  longest: 0.25,
  goal: 60,
  slowBelow: 48,
  gain: 1.1,
  retry: { after: 60, above: 57 },
  modes: ['high', 'medium', 'low'],
  levels: [
    { sharpness: 1, clouds: true, floating: true, glitter: true, weather: 1, grass: 1, sparks: 1, minimapEvery: 1 },
    { sharpness: 1, clouds: false, floating: false, glitter: false, weather: 0.5, grass: 0.5, sparks: 0.6, minimapEvery: 4 },
    { sharpness: 0.75, clouds: false, floating: false, glitter: false, weather: 0.35, grass: 0.25, sparks: 0.35, minimapEvery: 6 },
  ],
};
