import test from 'node:test';
import assert from 'node:assert/strict';
import { run } from './helpers/headless.mjs';
import { apexRoom } from './helpers/worldEnd.mjs';
import { FLOOR } from '../data/worldEnd/floor.js';
import { FALL_SHOT } from '../data/worldEnd/fallShot.js';
import { LAND_SHOT } from '../data/worldEnd/landShot.js';
import { SOLID } from '../data/worldEnd/solid.js';
import { ZEN_ULTIMATE } from '../data/zenUltimate.js';
import { CraterPieces } from '../cinematics/worldEnd/CraterPieces.js';
import { LandShot } from '../cinematics/worldEnd/solid/shots/LandShot.js';

const { beats } = SOLID;
const { zen, player: middle } = ZEN_ULTIMATE.spots;
const until = (game, ready, seconds = 30) => {
  for (let i = 0; i < seconds * 60 && !ready(); i++) game.update();
  assert.ok(ready(), 'never happened');
};
const cast = async ({ classId, parry = false } = {}) => {
  const visit = await apexRoom({ version: 'solid', classId });
  const { game, state, boss, player } = visit;
  player.immortal = true;
  boss.brain.surgeAt = Infinity;
  boss.brain.restUntil = Infinity;
  boss.brain.greed.watch = () => {};
  boss.hp = boss.maxHp * 0.45;
  boss.ultimate.charge = 1;
  until(game, () => state.worldEnd);
  const scene = state.worldEnd;
  if (parry) {
    until(game, () => scene.time >= beats.decide - 0.05);
    scene.press();
  }
  return { ...visit, scene };
};

test('the camera stays above you all the way down and never loses you', async () => {
  const { scene } = await cast();
  const { fall } = scene;
  for (let time = FALL_SHOT.flip; time < beats.land; time += 0.01) {
    const eye = fall.downEye(time);
    const spot = fall.downSpot(time);
    assert.ok(eye.at[1] > spot[1] + 3, `the camera is below you at ${time.toFixed(2)}`);
    const { x, y } = eye.project([spot[0], spot[1] + 1, spot[2]]);
    assert.ok(x > 60 && x < 1220 && y > 30 && y < 690, `you leave the picture at ${time.toFixed(2)}: ${x}, ${y}`);
  }
});

test('the slabs, flying stones and small meteors keep off Zen', async () => {
  const { state } = await cast();
  const { stage } = state.backstage.set;
  const { radius } = state.boss;
  stage.slabs.pieces.forEach(({ center }) => assert.ok(Math.hypot(middle.x + center.x - zen.x, middle.y + center.y - zen.y) > radius * 2, 'a slab under Zen breaks loose'));
  LAND_SHOT.meteors.list.forEach(([x, z, , size]) => assert.ok(Math.hypot(middle.x + x * LAND_SHOT.unit - zen.x, middle.y + z * LAND_SHOT.unit - zen.y) > radius + 40 + size * 60, 'a meteor hits Zen'));
  const landing = new LandShot(stage, [1, 1, 1]);
  const [x, z] = landing.parted;
  assert.ok(Math.abs(x * LAND_SHOT.unit + middle.x - zen.x) < 0.01 && Math.abs(z * LAND_SHOT.unit + middle.y - zen.y) < 0.01);
});

test('the crater looks the same every time, has pieces of both worlds and stays inside its reach', () => {
  for (const version of ['solid', 'flat']) {
    const { list, reach } = CraterPieces.of(version);
    assert.ok(list.length > 30);
    assert.equal(new Set(list.map(({ world }) => world).filter((world) => world !== null)).size, Object.keys(FLOOR.grounds).length);
    list.forEach(({ outline }) => outline.forEach(({ x, y }) => {
      assert.ok(Number.isFinite(x) && Number.isFinite(y));
      assert.ok(Math.hypot(x, y) < reach * 1.2, `a piece reaches ${Math.hypot(x, y)}`);
    }));
  }
});

test('you are drawn in 3D until you can move, on your back after a hit and upright after a parry', async () => {
  for (const parry of [false, true]) {
    const visit = await cast({ parry });
    const { game, state, scene, player } = visit;
    const { hero } = state.backstage.set.stage;
    assert.equal(scene.parried, parry);
    until(game, () => scene.landed);
    assert.equal(scene.hidesPlayer(), true);
    const poses = [];
    hero.ready = function (pose) {
      poses.push(pose);
      return Object.getPrototypeOf(this).ready.call(this, pose);
    };
    scene.renderLanding(game.ctx, 0);
    const [first] = poses;
    assert.ok(parry ? first.facing.up[1] > 0.99 : first.facing.forward[1] > 0.99);
    player.aimAngle = 0.4;
    scene.renderLanding(game.ctx, beats.free - beats.land);
    const { at, scale = 1, rise, facing } = poses.at(-1);
    at.forEach((part) => assert.ok(Math.abs(part) < 0.01, `${at} at the hand-over`));
    assert.ok(Math.abs(scale - 1) < 0.01 && rise < 0.01);
    assert.ok(Math.hypot(facing.forward[0] - Math.cos(0.4), facing.forward[2] - Math.sin(0.4)) < 0.02, 'you turn when the fight goes on');
    delete hero.ready;
    until(game, () => !state.ultimateScene);
    assert.ok(player.x === middle.x && player.y === middle.y);
    assert.equal(game.sharpness, 1);
  }
});

test('dust and embers keep settling after you can move, then the 3D picture rests', async () => {
  const visit = await cast();
  const { game, state, scene } = visit;
  const { stage } = state.backstage.set;
  until(game, () => !state.ultimateScene);
  let drawn = 0;
  const { finish } = stage;
  stage.finish = function (...parts) {
    drawn++;
    return finish.apply(this, parts);
  };
  game.render();
  assert.equal(drawn, 1);
  state.floor.age = LAND_SHOT.end[stage.level.rich ? 'rich' : 'plain'] + 0.01;
  game.render();
  assert.equal(drawn, 1);
  stage.finish = finish;
  assert.equal(scene.finished, true);
});

test('losing the graphics card right after the landing shows you and the crater in 2D', async () => {
  const visit = await cast();
  const { game, state, scene } = visit;
  until(game, () => scene.landed);
  const { fake } = state.backstage.set.stage.gl;
  fake.lost = true;
  assert.equal(scene.hidesPlayer(), false);
  run(game, 1);
  game.render();
  assert.equal(state.ultimateScene, null);
  fake.lost = false;
});
