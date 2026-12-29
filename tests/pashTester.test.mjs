import test from 'node:test';
import assert from 'node:assert/strict';
import { pathOf, quietly, solidly } from './helpers/pash3d.mjs';
import { newRun } from './helpers/headless.mjs';
import { CLASSES } from '../data/classes.js';
import { PASH_SCENES } from '../data/pash/scenes.js';
import { SceneMode } from '../systems/SceneMode.js';
import { LoadingScreen } from '../ui/LoadingScreen.js';
import { StageState } from '../tools/pash/StageState.js';

const open = (classId = 'melee') => {
  const game = newRun(classId);
  const stage = new StageState(game);
  game.states.Arena = stage;
  stage.meet(classId, pathOf(classId));
  const landed = [];
  stage.onLand = () => landed.push(true);
  return { game, stage, landed };
};

const watch = ({ game, stage, landed }) => {
  const before = landed.length;
  let time = 0;
  for (; landed.length === before && time < 20; time += 1 / 60) {
    game.update();
    game.render();
  }
  assert.ok(stage.ultimateScene === null);
  return time;
};

test('the tester plays both scenes at both lengths, again and again', () => {
  const page = open();
  for (const kind of ['oneFinger', 'throughMirror']) for (const [short, beats] of [[false, 'full'], [true, 'short'], [false, 'full']]) {
    page.stage.play({ kind, short });
    assert.equal(page.stage.ultimateScene.kind, kind);
    assert.equal(page.stage.ultimateScene.isSolid, false);
    assert.ok(Math.abs(watch(page) - PASH_SCENES[kind][beats].end) < 0.1);
  }
});

test('its slow motion slows only the scene', () => {
  const page = open();
  page.stage.speed = 0.3;
  page.stage.play({ kind: 'oneFinger', short: true });
  assert.ok(Math.abs(watch(page) - PASH_SCENES.oneFinger.short.end / 0.3) < 0.2);
});

test('it plays every class', () => CLASSES.forEach(({ id }) => {
  const page = open(id);
  assert.equal(page.game.run.player.classDef.id, id);
  page.stage.play({ kind: 'throughMirror', short: true });
  watch(page);
}));

test('stopping the 3D goes on in 2D, and the next play is 3D again', () => solidly(() => {
  const page = open();
  const load = () => { for (const step of page.stage.sceneWork()) for (let i = 0; i < 80 && step() === LoadingScreen.WAIT; i++); };
  load();
  page.stage.play({ kind: 'oneFinger', short: false });
  assert.equal(page.stage.ultimateScene.isSolid, true);
  for (let i = 0; i < 30; i++) page.game.update();
  quietly(() => {
    page.stage.stopSolid();
    page.game.update();
    page.game.render();
  });
  assert.equal(page.stage.ultimateScene.isSolid, false);
  watch(page);
  load();
  page.stage.play({ kind: 'oneFinger', short: false });
  assert.equal(page.stage.ultimateScene.isSolid, true);
  watch(page);
  SceneMode.flat = true;
  page.stage.play({ kind: 'oneFinger', short: false });
  assert.equal(page.stage.ultimateScene.isSolid, false);
}));
