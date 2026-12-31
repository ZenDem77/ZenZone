import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PictureShelf } from '../render/PictureShelf.js';
import { FlatSet } from '../cinematics/worldEnd/FlatSet.js';
import { WorldGrounds } from '../cinematics/worldEnd/WorldGrounds.js';
import { DungeonMap } from '../world/DungeonMap.js';
import { onMap } from './helpers/adventure.mjs';
import { graphics, loseGraphics, newRun, press, run } from './helpers/headless.mjs';

const watched = (play) => {
  graphics.canvases = [];
  try {
    play();
  } finally {
    graphics.canvases = null;
  }
};
const picture = () => document.createElement('canvas');

test('a kept picture is painted once, and again only after the graphics card drops it', () => watched(() => {
  const shelf = new PictureShelf();
  let painted = 0;
  const take = () => shelf.take('a', () => { painted++; return picture(); });
  assert.ok(take() === take());
  assert.equal(painted, 1);
  loseGraphics();
  assert.ok(take() === take());
  assert.equal(painted, 2);
  PictureShelf.renew();
  take();
  assert.equal(painted, 3);
}));

test('a shelf with a limit drops the picture used longest ago', () => {
  const shelf = new PictureShelf(2);
  const painted = [];
  const take = (key) => shelf.take(key, () => { painted.push(key); return picture(); });
  ['a', 'b', 'a', 'c', 'a', 'b'].forEach(take);
  assert.deepEqual(painted, ['a', 'b', 'c', 'b']);
});

for (const difficulty of [1, 3]) {
  test(`the world, the minimap, the world map and the book come back after the graphics card resets (area ${difficulty})`, () => watched(() => {
    const { game, state } = onMap(difficulty);
    const screens = [
      () => {},
      () => { state.openMap(); run(game, 0.5); },
      () => { press(game, 'Escape'); run(game, 0.5); },
      () => { state.openCharacterScreen(); run(game, 1); },
      ...Array.from({ length: 8 }, (_, index) => () => { state.characterScreen.selectTab(index % state.characterScreen.tabs.length); run(game, 0.5); }),
    ];
    for (const open of screens) {
      open();
      game.render();
      loseGraphics(game.canvas);
      game.render();
    }
  }));
}

test("menus, the guide, a dungeon room and Zen's room come back after the graphics card resets", () => watched(() => {
  const game = newRun('katana');
  const { player } = game.run;
  const again = () => { game.render(); loseGraphics(game.canvas); game.render(); };
  game.run.guide.skipped = false;
  game.guide.reset();
  game.guide.request('welcome');
  run(game, 2);
  again();
  game.changeState('BossRoom', { player });
  run(game, 1);
  again();
  const dungeon = new DungeonMap({ theme: 'violet', layout: 'pillars', seed: 1 });
  dungeon.render(game.ctx);
  loseGraphics(game.canvas);
  dungeon.render(game.ctx);
  for (const name of ['Menu', 'ClassSelect', 'TutorialHub']) {
    game.changeState(name);
    run(game, 1);
    again();
  }
}));

test("Zen's cracked floor and 2D scene repaint themselves after the graphics card resets", () => watched(() => {
  const game = newRun('melee');
  game.changeState('BossRoom', { player: game.run.player });
  const state = game.currentState;
  const set = new FlatSet(new WorldGrounds());
  const steps = set.steps(state);
  steps.slice(1).forEach((step) => step());
  set.goSilent();
  const scene = set.open(state, null);
  const show = () => {
    [0, 4, 9, 12, 14].forEach((time) => scene.render(game.ctx, time));
    scene.floor.age = 60;
    scene.floor.render(game.ctx);
  };
  show();
  assert.ok(scene.floor.baked);
  loseGraphics(game.canvas);
  show();
  assert.ok(scene.floor.baked);
}));

test('the screen keeps its size after the graphics card resets during a sharp scene', () => watched(() => {
  const game = newRun('melee');
  const sizes = [];
  game.ctx = { scale() {}, setTransform: (...values) => sizes.push(values) };
  game.sharpen(1.5);
  loseGraphics(game.canvas);
  assert.deepEqual(sizes.at(-1), [1.5, 0, 0, 1.5, 0, 0]);
}));

test('the fallen player is still there after the graphics card resets while Zen carries them out', () => watched(() => {
  const game = newRun('melee');
  game.changeState('BossRoom', { player: game.run.player });
  const state = game.currentState;
  state.intro.finish(false);
  run(game, 0.1);
  state.player.hp = 0;
  for (let i = 0; i < 300 && !state.dying; i++) game.update();
  assert.ok(state.dying);
  run(game, 1);
  game.render();
  loseGraphics(game.canvas);
  game.render();
}));
