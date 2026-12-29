export const LESSON_ICONS = {
  basics: [
    { type: 'line', points: [[0, -0.8], [0, 0.8]] },
    { type: 'line', points: [[-0.8, 0], [0.8, 0]] },
    { type: 'line', points: [[-0.28, -0.52], [0, -0.8], [0.28, -0.52]] },
    { type: 'line', points: [[-0.28, 0.52], [0, 0.8], [0.28, 0.52]] },
    { type: 'line', points: [[-0.52, -0.28], [-0.8, 0], [-0.52, 0.28]] },
    { type: 'line', points: [[0.52, -0.28], [0.8, 0], [0.52, 0.28]] },
  ],
  combat: [
    { type: 'line', points: [[0.75, -0.8], [-0.3, 0.25]] },
    { type: 'line', points: [[-0.62, -0.02], [0.02, 0.58]] },
    { type: 'line', points: [[-0.35, 0.32], [-0.75, 0.75]] },
  ],
  world: [
    { type: 'circle', cx: 0, cy: 0, r: 0.82 },
    { type: 'line', points: [[-0.82, 0], [0.82, 0]] },
    { type: 'line', points: [[0, -0.82], [-0.36, -0.4], [-0.36, 0.4], [0, 0.82]] },
    { type: 'line', points: [[0, -0.82], [0.36, -0.4], [0.36, 0.4], [0, 0.82]] },
  ],
  glossary: [
    { type: 'line', points: [[0, -0.5], [-0.35, -0.7], [-0.85, -0.7], [-0.85, 0.6], [-0.35, 0.6], [0, 0.78]] },
    { type: 'line', points: [[0, -0.5], [0.35, -0.7], [0.85, -0.7], [0.85, 0.6], [0.35, 0.6], [0, 0.78]] },
    { type: 'line', points: [[0, -0.5], [0, 0.78]] },
  ],
};

export const LESSON_VIEW = {
  rows: { top: 62, height: 76, gap: 7 },
  row: { badge: 20, badgeX: 38, number: 21, textX: 74, nameY: 33, name: 23, noteY: 60, right: 18, tick: 10, soon: 0.62, line: 2 },
  classPick: { y: 560, reach: 178, name: 30, nameY: 602 },
  simple: { width: 264, height: 70, fontSize: 22 },
  words: {
    columns: 2, rows: 8, top: 98, height: 59, gap: 5, margin: 22, most: 460,
    chip: { radius: 12, padding: 14, size: 21, line: 1.4, chosenLine: 2.8 },
    count: { size: 22, color: '#fbe9b8', outline: '#140f30', line: 5 },
    text: { y: 76, size: 22, simple: 26, lineGap: 1.32, hintUp: 8 },
  },
};
