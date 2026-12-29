const night = (text) => ({ color: '#fbe9b8', outline: '#140f30', line: 5, ...text });
const WASH = 'rgba(184, 134, 43, 0.2)';

export const JOURNAL_VIEW = {
  sounds: { open: 'bookOpen', close: 'bookClose' },
  chosen: { fill: WASH, line: 3, faint: false },
  stage: {
    y: 296,
    groundY: 424,
    pop: { time: 0.2, from: 0.92 },
    margin: 12,
    title: night({ y: 494, size: 30 }),
    note: night({ y: 526, size: 22, line: 4, color: '#e4dcff', row: 27 }),
    text: night({ y: 562, size: 21, line: 4, color: '#f4efff', row: 28 }),
  },
  drop: { width: 210, fontSize: 24 },
  parts: { lift: 6, height: 60, each: 116, fontSize: 21 },
  inventory: {
    columns: 7, rows: 4, slotSize: 62, slotGap: 8, scale: 1.5, empty: 0.4, countSize: 20,
    count: { shift: 3, inset: 5, line: 3, outline: '#f3e6c4' },
    detail: { y: 340, padding: 16, textY: 32, line: 25 },
    stage: { scale: 6.4, sway: 7, rate: 1.6, glow: 150, opacity: 0.5 },
  },
  quests: {
    list: { top: 64, height: 60, gap: 6 },
    row: { icon: 38, textX: 74, right: 14, nameY: 26, name: 21, noteY: 49, head: 20, flower: 21, mark: { size: 9, gap: 8 }, free: 0.62 },
    detail: { y: 334, padding: 16, textY: 30, line: 25, gap: 8 },
    giver: { radius: 104, sway: 4 },
    flower: { radius: 122, glow: 200, turn: 0.05, y: 288 },
    chapters: { list: { top: 64, height: 76, gap: 7 }, icon: 40, petal: 30, textX: 80, titleY: 33, title: 23, noteY: 60, right: 18, tick: 11, hidden: 0.62 },
    trust: { list: { top: 64, height: 116, gap: 8 }, padding: 16, nameY: 32, name: 23, bar: { y: 48, height: 13 }, noteY: 90, total: 462, people: { count: 3, radius: 58, apart: 92, drop: 26, lift: 34, sway: 3 } },
  },
  titles: {
    perPage: 5,
    tabs: { y: 46, width: 290, height: 60, fontSize: 21 },
    list: { top: 118, height: 66, gap: 5 },
    row: { line: 23, badge: 22, badgeX: 30, glyph: 0.62, glyphWidth: 2.4, textX: 64, right: 12, nameY: 25, textY: 49, radius: 10, locked: 0.62 },
    hero: { y: 300, share: 0.7 },
    slots: { y: 508, radius: 30, apart: 148, dash: [4, 6], line: 2.4, glyph: 0.6, label: { ...night({ size: 20, line: 4 }), drop: 58, row: 23, room: 142 }, empty: '#a79cd6' },
  },
  companion: {
    snow: { scale: 4.4, soul: 3.6, wash: 118, back: '#3f5a58', sway: 5, glow: 0.4 },
    bond: { nameY: 82, bar: { y: 94, height: 14 }, noteY: 130, help: { titleY: 168, y: 195, row: 25 }, raises: { titleY: 285, y: 312, row: 25 }, dot: 3, indent: 20 },
    shelf: { top: 64, columns: 3, rows: 2, height: 124, gap: 8, icon: 34, charm: 27, glow: '#e8b04c', mark: { radius: 14, inset: 20, line: 3 } },
    detail: { y: 334, padding: 16, titleY: 34, textY: 62, line: 25 },
  },
  memories: {
    list: { top: 57, height: 55, gap: 5 },
    icon: 32, left: 62, name: 22, blank: 0.62,
    play: { right: 28, size: 9 },
    stage: { scale: 6.6, glow: 190, opacity: 0.5, sway: 4 },
    note: { width: 420, gap: 10, size: 24, lineHeight: 28, padding: 14 },
  },
};
