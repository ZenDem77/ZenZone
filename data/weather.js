export const WEATHER = {
  rain: {
    cycle: { calm: 0, strong: 1, calmTime: [45, 100], strongTime: [50, 95], ramp: 8 },
    bed: 'rainfall',
    tint: { color: '#0e1730', opacity: 0.17 },
    drops: { count: 210, minLength: 16, maxLength: 30, minSpeed: 820, maxSpeed: 1080, lean: -0.2, width: 1.4, color: '#c3d8f2', opacity: 0.4 },
    splashes: { count: 70, period: 0.5, size: 9, width: 1.3, color: '#cfe2f7', opacity: 0.45 },
  },
  snow: {
    cycle: { calm: 0.4, strong: 1, calmTime: [30, 70], strongTime: [30, 60], ramp: 7 },
    bed: null,
    tint: { color: '#dbe6fb', opacity: 0.07 },
    flakes: { count: 260, minSize: 1.5, maxSize: 4, minSpeed: 45, maxSpeed: 115, minDrift: -70, maxDrift: -20, sway: 16, swayRate: 0.9, color: '#f6faff', opacity: 0.88 },
  },
  sand: {
    cycle: { calm: 0.25, strong: 1, calmTime: [35, 75], strongTime: [25, 45], ramp: 6 },
    bed: 'sandBlow',
    tint: { color: '#c39a72', opacity: 0.11 },
    streaks: { count: 150, minLength: 16, maxLength: 62, minSpeed: 260, maxSpeed: 520, lean: 0.09, wave: 9, width: 1.5, color: '#ead2b0', opacity: 0.42 },
  },
};

export const WEATHER_BOX = { width: 1500, height: 940, cueFade: 0.6 };
