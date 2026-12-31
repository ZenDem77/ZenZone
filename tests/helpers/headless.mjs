const store = new Map();

const anything = () => new Proxy(function stub() {}, {
  get: (target, key) => (key === Symbol.toPrimitive ? () => 0 : ['width', 'height'].includes(key) ? 10 : anything()),
  set: () => true,
  apply: () => anything(),
});

const COLOR = /^(#([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})|(rgb|hsl)a?\([^)]*\)|[a-z]+)$/i;
const finite = (values) => values.every(Number.isFinite);
const gradient = () => ({
  addColorStop(offset, color) {
    if (!(offset >= 0 && offset <= 1) || !COLOR.test(color)) throw new RangeError(`addColorStop(${offset}, ${color})`);
  },
});
const ALLOWED = {
  arc: (x, y, radius) => !(radius < 0),
  arcTo: (x1, y1, x2, y2, radius) => !(radius < 0),
  ellipse: (x, y, radiusX, radiusY) => !(radiusX < 0 || radiusY < 0),
  roundRect: (x, y, width, height, radii = 0) => ![radii].flat().some((radius) => radius < 0),
  drawImage: (image) => image.width > 0 && image.height > 0 && image.blank !== true,
  createLinearGradient: (...values) => finite(values),
  createRadialGradient: (...values) => finite(values) && values[2] >= 0 && values[5] >= 0,
};
const strictContext = () => {
  const context = anything();
  const checked = Object.fromEntries(Object.entries(ALLOWED).map(([name, allows]) => [name, (...values) => {
    if (!allows(...values)) throw new RangeError(`${name}(${values.join(', ')})`);
    return name.startsWith('create') ? gradient() : undefined;
  }]));
  return new Proxy(context, { get: (target, key) => checked[key] ?? target[key], set: () => true });
};

export const graphics = { make: () => null, canvases: null };

const createCanvas = () => {
  const canvas = {
    width: 300,
    height: 150,
    style: {},
    blank: false,
    listeners: {},
    getContext(kind, options) {
      canvas.blank = false;
      return kind === 'webgl2' ? graphics.make(options) : strictContext();
    },
    addEventListener(name, listener) {
      (canvas.listeners[name] ??= []).push(listener);
    },
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 720 }),
  };
  graphics.canvases?.push(canvas);
  return canvas;
};

export const loseGraphics = (screen = null) => {
  const all = [...new Set([...graphics.canvases, screen])].filter(Boolean);
  all.forEach((canvas) => { canvas.blank = canvas !== screen; });
  for (const name of ['contextlost', 'contextrestored']) all.forEach((canvas) => canvas.listeners[name]?.forEach((listener) => listener({ type: name })));
};

globalThis.localStorage = {
  getItem: (key) => store.get(key) ?? null,
  setItem: (key, value) => store.set(key, String(value)),
  removeItem: (key) => store.delete(key),
};
globalThis.window = { addEventListener() {}, innerWidth: 1280, innerHeight: 720 };
globalThis.document = { addEventListener() {}, createElement: createCanvas, querySelector: () => null, hidden: false };
globalThis.requestAnimationFrame = () => {};
globalThis.Path2D = class { constructor() { return anything(); } };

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
  const game = new Game(createCanvas());
  game.timeOf = (action) => { action(); return 0; };
  game.loading.instant = true;
  game.start();
  seedRandom(seed);
  game.startRun(classId, 1);
  game.run.guide.skipped = true;
  game.guide.reset();
  return game;
};

export const press = (game, code) => {
  if (code.startsWith('Mouse')) game.input.mouse.buttons.add(code);
  game.input.pressed.push({ code, time: game.clock });
};
