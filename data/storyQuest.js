const same = (text) => ({ standard: text, simple: text });
const both = (standard, simple) => ({ standard, simple });

export const STORY_FLOWER = {
  petals: 5,
  colors: { lit: '#efe6ff', edge: '#a887ff', dim: '#7462ad', fresh: '#a48ae8', ink: '#241640', core: '#8f78d8', ready: '#ffe08a', readyGlow: '#fff3c9', glow: '#a887ff' },
  petal: { from: 0.12, width: 0.43, notch: 0.14 },
  core: 0.24,
  outline: 0.13,
  pulse: { rate: 3.2, amount: 0.4 },
  mark: { radius: 18, turn: 0.35, glow: 46, opacity: 0.55, waiting: 0.62, lift: 6 },
  sign: { size: 25, y: 9, outline: 5, color: '#ffe08a' },
  fall: { every: 3.6, time: 1.9, drop: 62, sway: 13, size: 5 },
  ground: { radius: 74, opacity: 0.34, ring: 46, width: 2.5, rate: 2, squash: 0.45 },
  map: 1.45,
};

export const CHAPTER_CARD = {
  duration: 4.6,
  enter: 0.6,
  lightAt: 0.9,
  light: 0.5,
  leave: 0.7,
  shade: { color: '10, 6, 26', opacity: 0.72, inner: 170, outer: 700 },
  flower: { y: 208, radius: 46, glow: 130, burst: 64 },
  label: { y: 288, size: 18, color: '#c8b2ff' },
  title: { y: 328, size: 40, width: 900, color: '#ffffff' },
  goal: { y: 366, size: 18, width: 760, color: '#e6dbff' },
};

export const STORY_PAGE = {
  height: 158,
  radius: 10,
  background: ['#2b2150', '#171030'],
  border: '#cfd3e6',
  inner: '#6f64a3',
  stars: { count: 26, seed: 505, color: '#d9ccff', size: [0.5, 1.4] },
  flower: { x: 46, y: 52, radius: 30, glow: 52 },
  text: { x: 92, right: 12, title: 18, body: 13, line: 12, small: 11, color: '#f4efff', muted: '#b7aadb', accent: '#c8b2ff', reward: '#ffe08a', done: '#b8f0c8' },
  rows: { label: 20, title: 40, body: 58, lineHeight: 15, line: 91, reward: 75 },
  chapters: { y: 109, dot: 6, name: 126, lineHeight: 12, side: 10 },
  button: { width: 62, height: 22, gap: 6, top: 8, fontSize: 12, style: { fill: '#4d3f86', hover: '#6552ab', disabled: '#2f2658', outline: '#a99bdc', text: '#f4efff', lineWidth: 1.5, radius: 6 } },
};

export const STORY_HINTS = {
  arrive: { id: 'fiveNames', wait: 2.5, text: both('Someone in Evermoor is asking about five names…', 'Someone in Evermoor needs you. Look for the flower on the map.') },
  door: {
    near: 420,
    away: 900,
    missing: both('The flower is missing petals. He isn’t ready to talk.', 'The story isn’t finished yet. You can still fight him.'),
    whole: both('The flower is whole, but someone is still waiting for you.', 'Someone is still waiting for you. Open Quests in your Journal.'),
  },
};

export const STORY_QUEST_TEXT = {
  chapter: same('Chapter {number}'),
  legend: same('Story'),
  after: both('After the five chapters', 'The end of the story'),
  hidden: same('???'),
  from: same('{label} · {giver}, {place}'),
  trust: both('Ysolde in {place} is looking for someone she can trust. Help people there first: {count} of {need} trust.', 'Help people in {place} first: {count} of {need}. Then talk to Ysolde.'),
  soon: both('{giver} in {place} needs a moment. Ask again soon.', 'Talk to {giver} again soon.'),
  full: both('{giver} in {place} is waiting, but you carry {maxQuests} quests. Finish one first.', 'Finish one quest first. Then talk to {giver}.'),
  steps: {
    naming: { title: both('What Ebba Remembers', 'Ebba'), text: both('Ebba is home in Frosthollow, and she isn’t done remembering. Sit with her.', 'Talk to Ebba in Frosthollow.'), line: both('“These old bones remember every…”', '“I remember…”') },
    door: { title: same('The Door'), line: both('Only one could leave.', 'Only one could leave.') },
    night: { title: same('The Night Before'), line: both('Nobody should have to wait alone.', 'Friends wait with you.') },
    last: { title: same('Only One Walks Out'), line: both('He has waited long enough.', 'He waited a long time.') },
    told: { title: same('Five Walked In'), text: both('The story is told, and the flower is whole.', 'You finished the story!'), line: both('Five names, and nobody crossed out.', 'All five names are here.') },
  },
  chapters: {
    pages: { title: same('Torn Pages'), line: both('What was worth stealing from an old book?', 'Who took the pages?') },
    witness: { title: same('The Last Witness'), line: both('Flowers every year, and she won’t say who for.', 'Who are the flowers for?') },
    keybearer: { title: same('The Walking Key'), line: both('Something swallowed it, and grew, and now it walks.', 'A monster ate the key.') },
    campfires: { title: same('Four Campfires'), line: both('The key wants to know who’s asking.', 'Who were the five friends?') },
    echoes: { title: same('The Gate Without a Number'), line: both('Let them rest.', 'Help them rest.') },
  },
};
