const store = new Map();

const anything = () => new Proxy(function stub() {}, {
  get: (target, key) => (key === Symbol.toPrimitive ? () => 0 : key === 'width' ? 10 : anything()),
  set: () => true,
  apply: () => anything(),
});

const createCanvas = () => ({
  width: 0,
  height: 0,
  style: {},
  getContext: () => anything(),
  addEventListener() {},
  getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 720 }),
});

globalThis.localStorage = {
  getItem: (key) => store.get(key) ?? null,
  setItem: (key, value) => store.set(key, String(value)),
  removeItem: (key) => store.delete(key),
};
globalThis.window = { addEventListener() {}, innerWidth: 1280, innerHeight: 720 };
globalThis.document = { addEventListener() {}, createElement: createCanvas, hidden: false };
globalThis.requestAnimationFrame = () => {};

const { Game } = await import('../../Game.js');

export const storage = store;

export const seedRandom = (seed) => {
  let state = seed >>> 0;
  Math.random = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

export const run = (game, seconds) => {
  for (let i = 0; i < Math.round(seconds * 60); i++) game.update();
};

export const newRun = (classId = 'melee', seed = 1) => {
  store.clear();
  seedRandom(seed);
  const game = new Game(createCanvas());
  game.loading.instant = true;
  game.start();
  game.startRun(classId, 1);
  game.run.guide.skipped = true;
  game.guide.reset();
  return game;
};

export const press = (game, code) => {
  if (code.startsWith('Mouse')) game.input.mouse.buttons.add(code);
  game.input.pressed.push({ code, time: game.clock });
};
