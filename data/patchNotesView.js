const line = (...points) => ({ type: 'line', points });

export const PATCH_NOTES_TEXT = {
  title: { standard: 'Patch Notes', simple: 'What is new' },
};

export const PATCH_NOTES_VIEW = {
  button: { y: 16, width: 200, height: 64, fontSize: 23, dot: { radius: 9, inset: 6 } },
  rail: { top: 112, width: 272, height: 70, gap: 12, radius: 14, icon: { x: 30, size: 13, line: 2.4 }, label: { x: 56, right: 10, size: 21 }, line: 1.4, active: { fill: '#8a5a24', ink: '#ffe9b0', line: 2.8 } },
  version: { gap: 24, width: 130, y: 58, look: { size: 30, line: 5, color: '#fbe9b8', outline: '#140f30' } },
  board: { left: 40, top: 104, bottom: 30, edge: 14, padding: { left: 24, right: 38, y: 18 } },
  bar: { gap: 10, width: 6, least: 50 },
  scroll: { wheel: 1, key: 620, ease: 12, settle: 0.5, friction: 4.5, slowest: 12, still: 8 },
  page: {
    band: { height: 48, radius: 8, fade: 0.7, icon: { x: 30, size: 13, line: 2.4 }, nameX: 58, nameY: 33, size: 27, below: 16, fill: '#8a5a24', clear: '#8a5a2400', ink: '#ffe9b0' },
    inset: 14,
    top: 4,
    after: 16,
    entry: { gap: 14, listGap: 4, rule: 1.2 },
    portrait: { drop: 2, size: 58, room: 76, least: 66 },
    tag: { height: 24, below: 6, padding: 11, radius: 12, size: 15, y: 17 },
    name: { size: 25, y: 22, line: 34 },
    text: { size: 21, y: 19, line: 28 },
    point: { above: 5, gem: 5, gemX: 6, gemY: 12, indent: 24 },
    gallery: { above: 12, columns: 4, size: 84, name: 20, y: 110, height: 120, gap: 10 },
    change: { above: 8, width: 640, height: 38, step: 44, radius: 8, padding: 14, y: 26, size: 21, label: 20, gap: 12, arrow: { width: 24, y: 19, head: 7, spread: 6, line: 2.4 } },
    colors: { ink: '#3b2a1a', muted: '#6b543c', accent: '#8a5f12', rule: 'rgba(59, 42, 26, 0.2)', chip: 'rgba(138, 95, 18, 0.13)' },
  },
  icons: {
    new: [line([0, -0.9], [0.24, -0.24], [0.9, 0], [0.24, 0.24], [0, 0.9], [-0.24, 0.24], [-0.9, 0], [-0.24, -0.24], [0, -0.9])],
    classes: [line([-0.8, 0.8], [0.8, -0.8]), line([-0.8, 0.2], [-0.2, 0.8]), line([0.8, -0.8], [0.35, -0.75])],
    foes: [line([-0.8, -0.8], [-0.55, 0.1], [0, 0.85], [0.55, 0.1], [0.8, -0.8], [0.35, -0.4], [-0.35, -0.4], [-0.8, -0.8]), line([-0.35, 0], [-0.1, 0.12]), line([0.35, 0], [0.1, 0.12])],
    items: [line([-0.7, -0.25], [0.7, -0.25], [0.6, 0.8], [-0.6, 0.8], [-0.7, -0.25]), line([-0.35, -0.25], [-0.3, -0.8], [0.3, -0.8], [0.35, -0.25])],
    balance: [line([0, -0.8], [0, 0.8]), line([-0.75, -0.5], [0.75, -0.5]), line([-0.75, -0.5], [-1, 0.2], [-0.5, 0.2], [-0.75, -0.5]), line([0.75, -0.5], [1, 0.2], [0.5, 0.2], [0.75, -0.5]), line([-0.4, 0.8], [0.4, 0.8])],
    ui: [line([-0.9, -0.65], [0.9, -0.65], [0.9, 0.65], [-0.9, 0.65], [-0.9, -0.65]), line([-0.9, -0.2], [0.9, -0.2])],
    fixes: [line([-0.75, 0.05], [-0.2, 0.6], [0.8, -0.6])],
  },
};
