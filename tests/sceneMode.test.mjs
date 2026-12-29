import test from 'node:test';
import assert from 'node:assert/strict';
import { graphics, newRun, press, run, storage } from './helpers/headless.mjs';
import { fakeGl } from './helpers/fakeGl.mjs';
import { onMap, readyForEnding } from './helpers/adventure.mjs';
import { apexRoom, finish, stageRoom } from './helpers/worldEnd.mjs';
import { CLASSES } from '../data/classes.js';
import { CONFIG } from '../data/config.js';
import { SCENE_TEXT } from '../data/sceneText.js';
import { Game } from '../Game.js';
import { MorningSet } from '../cinematics/morning/MorningSet.js';
import { ClassSystem } from '../systems/ClassSystem.js';
import { SaveSystem } from '../systems/SaveSystem.js';
import { SceneMode } from '../systems/SceneMode.js';
import { LoadingScreen } from '../ui/LoadingScreen.js';
import { change, pauseSettings } from './helpers/settings.mjs';

const [{ paths: [branch] }] = CLASSES;
const withGl = async (action) => {
  graphics.make = () => fakeGl();
  try {
    await action();
  } finally {
    graphics.make = () => null;
  }
};
const work = (steps) => steps.forEach((step) => { for (let i = 0; i < 50 && step() === LoadingScreen.WAIT; i++); });
const click = (game, button) => {
  Object.assign(game.input.mouse, { x: button.x + button.width / 2, y: button.y + button.height / 2 });
  press(game, 'Mouse0');
  game.update();
  game.input.mouse.buttons.clear();
};
const finalClass = () => {
  const game = newRun('melee');
  const state = game.currentState;
  Object.assign(state, { enemies: [], camps: null });
  state.spawner.update = () => {};
  state.grantTitles = () => {};
  const { player } = state;
  player.levelCap = 100;
  player.level = 80;
  player.setPath(ClassSystem.fullPath(branch, 3));
  state.enemies.push(Object.assign(state.spawner.createEnemy('elite', { x: player.x + 120, y: player.y }), { maxHp: 1e9, hp: 1e9, dormantUntil: Infinity }));
  return { game, state, player };
};
const cast = ({ game, state, player }) => {
  player.aimPoint = { x: player.x + 120, y: player.y };
  player.aimAngle = 0;
  player.ultimate.resume({ charge: 1, readyAt: -Infinity });
  assert.equal(player.ultimate.use(game.clock, state), true);
  const { view } = state.ultimateScene;
  for (let i = 0; i < 400 && state.ultimateScene; i++) game.update();
  assert.ok(state.ultimateScene === null);
  return view ? 'solid' : 'flat';
};
const switchInPause = ({ game, state }) => {
  state.pause();
  const panel = pauseSettings(game);
  change(game, panel, 'cinematics');
  click(game, panel.closeButton);
  assert.equal(state.paused, true);
  click(game, state.pauseMenu.button('resume'));
  assert.equal(state.paused, false);
};

test('cinematics start in 3D, and the choice is saved from the pause menu', () => withGl(() => {
  const visit = finalClass();
  assert.equal(SceneMode.status, 'solid');
  switchInPause(visit);
  assert.equal(SceneMode.status, 'flat');
  assert.equal(SaveSystem.loadSettings().flatScenes, true);
  const next = new Game({ ...visit.game.canvas });
  assert.equal(SceneMode.flat, true);
  assert.ok(next);
}));

test('a broken saved choice falls back to 3D', () => {
  storage.set(CONFIG.save.settingsKey, JSON.stringify({ flatScenes: 'yes', scenesTold: 1 }));
  const { flatScenes, scenesTold } = SaveSystem.loadSettings();
  assert.deepEqual([flatScenes, scenesTold], [false, false]);
});

test('switching to 2D plays the 2D ultimate and frees the 3D one, and switching back builds it again', () => withGl(() => {
  const visit = finalClass();
  const { game, state } = visit;
  work(game.ultimates.steps(state));
  assert.equal(cast(visit), 'solid');
  switchInPause(visit);
  assert.equal(cast(visit), 'flat');
  assert.ok(game.ultimates.picture === null);
  switchInPause(visit);
  run(game, 3);
  assert.equal(cast(visit), 'solid');
}));

test('the switch waits for a scene that is already playing', () => withGl(() => {
  const visit = finalClass();
  const { game, state, player } = visit;
  work(game.ultimates.steps(state));
  player.aimPoint = { x: player.x + 120, y: player.y };
  player.aimAngle = 0;
  player.ultimate.resume({ charge: 1, readyAt: -Infinity });
  player.ultimate.use(game.clock, state);
  run(game, 1);
  SceneMode.toggle();
  run(game, 1);
  assert.ok(state.ultimateScene.view);
  assert.ok(game.ultimates.picture);
  run(game, 5);
  assert.ok(state.ultimateScene === null);
  assert.ok(game.ultimates.picture === null);
}));

test('a device without 3D is told once, keeps the 2D scenes and can try again', () => {
  const visit = finalClass();
  const { game, state } = visit;
  assert.equal(SceneMode.status, 'missing');
  assert.equal(SceneMode.news, false);
  run(game, 0.2);
  assert.equal(state.notice.text, SCENE_TEXT.notices.missing.standard);
  assert.equal(SaveSystem.loadSettings().scenesTold, true);
  assert.equal(cast(visit), 'flat');
  state.notice.clear();
  run(game, 1);
  assert.equal(state.notice.text, null);
  switchInPause(visit);
  switchInPause(visit);
  run(game, 0.2);
  assert.equal(state.notice.text, SCENE_TEXT.notices.missing.standard);
});

test('a slow device gets its own notice, and trying again builds the 3D once more', () => withGl(() => {
  const visit = finalClass();
  const { game, state } = visit;
  game.timeOf = (action) => { action(); return 1; };
  run(game, 3);
  assert.equal(SceneMode.status, 'slow');
  assert.equal(state.notice.text, SCENE_TEXT.notices.slow.standard);
  assert.equal(cast(visit), 'flat');
  game.timeOf = (action) => { action(); return 0; };
  switchInPause(visit);
  switchInPause(visit);
  run(game, 3);
  assert.equal(SceneMode.status, 'solid');
  assert.equal(cast(visit), 'solid');
}));

test('Zen’s ultimate and the ending follow the choice', async () => {
  const { state } = stageRoom('solid');
  state.backstage.steps(state);
  await finish(state.backstage, state);
  assert.equal(state.backstage.set.version, 'solid');
  const { stage } = state.backstage.set;
  SceneMode.toggle();
  state.sceneSteps();
  assert.equal(stage.lost, true);
  await finish(state.backstage, state);
  assert.equal(state.backstage.set.version, 'flat');
  assert.ok(state.backstage.ready);
  const { game } = await apexRoom();
  await withGl(() => {
    const set = new MorningSet();
    SceneMode.apply({ flatScenes: true });
    assert.equal(SceneMode.flat, true);
    assert.deepEqual(set.steps(game, game.run), []);
    SceneMode.toggle();
    work(set.steps(game, game.run));
    assert.equal(set.ready, true);
  });
});

test('switching during a tutorial ultimate lesson keeps the lesson going', () => withGl(() => {
  const game = newRun();
  game.changeState('Tutorial', { lessonId: 'skill', classId: 'melee' });
  const state = game.currentState;
  state.player.levelCap = 100;
  state.player.setPath(ClassSystem.fullPath(branch, 3));
  run(game, 0.5);
  for (const flat of [true, false]) {
    SceneMode.toggle();
    run(game, 2);
    assert.equal(game.currentState, state);
    assert.equal(game.ultimates.isReady(state), !flat);
  }
}));

test('switching while Zen warns of his ultimate changes the version he casts', async () => {
  const { game, state, boss, player } = stageRoom('solid');
  state.backstage.steps(state);
  await finish(state.backstage, state);
  player.immortal = true;
  boss.brain.surgeAt = Infinity;
  boss.brain.restUntil = Infinity;
  boss.brain.greed.watch = () => {};
  boss.hp = boss.maxHp * 0.45;
  boss.ultimate.charge = 1;
  for (let i = 0; i < 720 && !boss.ultimate.casting; i++) game.update();
  assert.ok(boss.ultimate.casting && !state.worldEnd);
  SceneMode.toggle();
  game.update();
  await finish(state.backstage, state);
  for (let i = 0; i < 720 && !state.worldEnd; i++) game.update();
  assert.equal(state.worldEnd.constructor.name, 'OnlyOneWorld');
});

test('every cinematics text has a standard and a simple version', () => {
  Object.values({ ...SCENE_TEXT.details, ...SCENE_TEXT.notices }).forEach((entry) => assert.ok(entry.standard && entry.simple));
  assert.deepEqual(Object.keys(SCENE_TEXT.notices).sort(), ['lost', 'missing', 'slow']);
});

test('changing the cinematics while dying in the last fight waits until the fall is over', () => {
  const visit = onMap(3, 90);
  const { game, player } = visit;
  readyForEnding(game);
  game.changeState('BossRoom', { player });
  const state = game.currentState;
  state.intro.finish(false);
  run(game, 0.1);
  assert.ok(state.leadsToMorning);
  player.hp = 0;
  state.startDying();
  assert.equal(game.run.player, null);
  SceneMode.toggle();
  try {
    run(game, 0.5);
    assert.ok(state.dying);
  } finally {
    SceneMode.toggle();
  }
});
