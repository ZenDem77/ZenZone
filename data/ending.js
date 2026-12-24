export const ENDING_SCENES = [
  { id: 'fall', versions: ['fall'] },
  { id: 'laugh', versions: ['laugh'] },
  { id: 'lettingGo', versions: ['lettingGo'] },
  { id: 'walkOut', versions: ['walkOut'] },
  { id: 'morning', versions: ['morning'] },
  { id: 'title', versions: ['title'] },
];

export const REMATCH_SCENES = [
  { id: 'morning', versions: ['morning'] },
  { id: 'title', versions: ['titleAgain'] },
];

export const ENDING_TEXT = {
  watch: { standard: 'Watch the ending', simple: 'Watch the ending' },
  loading: { standard: 'Remembering the way out', simple: 'Loading the ending' },
  hintEbba: { standard: 'Someone in the snow still remembers a sound.', simple: 'Find the grandmother in the snow town.' },
  hintYsolde: { standard: 'Ysolde’s book is missing a page.', simple: 'Finish Ysolde’s story quests.' },
  won: { standard: '{bossName} let you go. Two walked out.', simple: 'You and Snow walked out together!' },
};

export const ENDING_VIEW = {
  skip: { from: 0.35 },
  speechSize: 32,
  bars: { height: 64, color: '#05040a' },
  zen: { x: 0, y: -90 },
  hero: { x: 0, y: 130 },
  laid: { weapon: { x: -8, y: 40 }, flower: { x: 42, y: 30 } },
  clasp: { x: 27, y: 15, size: 6, color: '#f4efdb' },
  keeper: { x: 92, y: 150, reach: 46 },
  room: { inner: '#33265a', middle: '#1c1536', outer: '#0a0716', ring: '#5d479c', crack: '#120c24', seed: 4417, cracks: 26, tiles: 5 },
  snow: { seed: 2025, count: 150, size: [0.8, 2.6], speed: [12, 34], sway: 14, area: [1100, 760], color: '#f4fffa' },
  body: { kneel: 0.84, spread: 1.07, drop: 9, tilt: 0.1 },
  shadow: { color: '#05030c', opacity: 0.5 },
  companion: 1.1,
  shoulder: { x: 34, y: -34 },
};

export const ENDING_TIMING = {
  fall: { duration: 7, kneelAt: 0.7, kneelTime: 1.3, leaveAt: 2.6, floatTime: 2.9, lookUpAt: 4.6, zoom: [1.5, 2] },
  laugh: { duration: 10.4, speakAt: 0.5, sheLaughs: 2.5, lookUpAt: 4.2, praiseAt: 4.9, heartbeat: 6.9, heLaughs: 7.8, zoom: [2, 2.4] },
  lettingGo: { duration: 6, farewellAt: 0.3, turnAt: 1.7, goAt: 2.5, returnAt: 2.8, returnTime: 1.3, glintTime: 1.6, crystalAt: 3.9, zoom: [2.2, 1.6] },
  walkOut: { duration: 5, opening: 0.7, walkAt: 0.6, walkTime: 2.9, steps: 7, passTime: 0.6, fadeAt: 4, fadeTime: 0.9, portalY: 190, from: -40, zoom: [1.7, 1.45] },
  title: {
    duration: 20,
    lines: [
      { text: 'before', at: 0.6, fadeIn: 1.8, hold: 1.6, fadeOut: 1.8, size: 54, sound: 'endingOnly' },
      { text: 'turn', at: 6.6, fadeIn: 1.6, hold: 1.4, fadeOut: 1.6, size: 40, sound: 'endingTurn' },
      { text: 'after', at: 12.6, fadeIn: 2.4, hold: 2.8, fadeOut: 1.6, size: 64, sound: 'endingTitle', y: 0.2, shaded: true },
    ],
    lift: [10.6, 2.6],
    close: [18.2, 1.6],
    shade: { color: '#241433', blur: 26 },
    grow: 0.05,
    glowRadius: 270,
    snow: [0.35, 1],
    color: '#fffaf0',
    back: '#06040d',
  },
};

ENDING_TIMING.titleAgain = {
  ...ENDING_TIMING.title,
  duration: 9.6,
  lines: [{ ...ENDING_TIMING.title.lines.at(-1), at: 2.2 }],
  lift: [0.2, 2.6],
  close: [7.8, 1.6],
};

export const TITLES_AFTER = { before: 'Only One Walks Out', turn: 'But this time…', after: 'Two Walked Out' };
