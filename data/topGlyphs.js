export const TOP_GLYPHS = {
  person: [
    { type: 'circle', cx: 0, cy: -0.44, r: 0.4, fill: true },
    { type: 'fill', points: [[-0.8, 0.9], [-0.68, 0.36], [-0.34, 0.12], [0.34, 0.12], [0.68, 0.36], [0.8, 0.9]] },
  ],
  book: [
    { type: 'line', points: [[-0.62, -0.82], [0.62, -0.82], [0.62, 0.72], [-0.62, 0.72], [-0.62, -0.82]] },
    { type: 'line', points: [[-0.4, -0.82], [-0.4, 0.72]] },
    { type: 'line', points: [[-0.1, -0.38], [0.38, -0.38]] },
    { type: 'line', points: [[-0.1, -0.12], [0.38, -0.12]] },
    { type: 'fill', points: [[0.12, 0.72], [0.34, 0.72], [0.34, 1.0], [0.23, 0.88], [0.12, 1.0]] },
  ],
};

export const TOP_LABELS = {
  pause: { standard: 'Pause · Esc', simple: 'Pause · Esc', touch: { standard: 'Pause', simple: 'Pause' } },
  character: { standard: 'Character · {characterKey}', simple: 'Character · {characterKey}' },
  journal: { standard: 'Journal · {journalKey}', simple: 'Journal · {journalKey}' },
};
