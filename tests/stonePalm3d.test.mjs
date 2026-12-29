import test from 'node:test';
import assert from 'node:assert/strict';
import { run3d, solidly, staged } from './helpers/pash3d.mjs';
import { ARENA_FLOOR } from '../data/arena.js';
import { STONE_PALM } from '../data/pash/palm.js';
import { SOLID_ULTIMATE } from '../data/ultimates/solid.js';

const { unit } = SOLID_ULTIMATE;
const KINDS = [1, 2];

test('both 3D scenes stand on the stone hand, with every finger where the fight has it', () => solidly(() => KINDS.forEach((phase) => {
  const { state, scene } = staged({ phase });
  const { picture } = scene.view;
  picture.render(scene.time, scene.shown);
  const [x, , z] = picture.play.place(state.map.center);
  assert.equal(picture.hand.fingers.length, STONE_PALM.fingers.length);
  picture.hand.fingers.forEach(({ joints }, index) => {
    const { angle, reach } = STONE_PALM.fingers[index];
    const [at] = joints;
    assert.ok(Math.hypot(at[0] - x - (Math.cos(angle) * reach[0]) / unit, at[2] - z - (Math.sin(angle) * reach[0]) / unit) < 0.01, `${index}`);
  });
})));

test('the 3D fingers are as far closed as in the fight and stay beside the floor', () => solidly(() => {
  const tips = [0, 1].map((curl) => {
    const { state, scene } = staged({ phase: 2 });
    state.map.visuals.curl = curl;
    const { picture } = scene.view;
    picture.open(state, scene);
    const [x, , z] = picture.play.place(state.map.center);
    return picture.hand.fingers.map(({ joints, sizes }) => {
      joints.forEach((at, index) => assert.ok(Math.hypot(at[0] - x, at[2] - z) - sizes[index] >= ARENA_FLOOR.floor / unit - 0.1, `${curl} ${index}`));
      return Math.hypot(joints.at(-1)[0] - x, joints.at(-1)[2] - z);
    });
  });
  STONE_PALM.fingers.forEach(({ broken }, index) => assert.ok(broken || tips[1][index] < tips[0][index] - 3, `${index}`));
}));

test('no finger stands between the camera and the two fighters', () => solidly(() => {
  for (const phase of KINDS) for (const turn of [0, 1.3, 2.6, 3.9, 5.2]) {
    const fight = staged({ phase, turn, distance: 420 });
    const { scene } = fight;
    run3d(fight, (now) => {
      if (!scene.isSolid || !scene.view?.picture) return;
      const { picture } = scene.view;
      const { at, look } = picture.play.shot(now);
      picture.hand.standing(picture.play, now).forEach((finger) => {
        assert.ok(picture.hand.gap(finger, at, look) > 0, `${phase} ${turn} at ${now}`);
      });
    });
  }
}));

test('the painted palm is loaded for the water and freed with the rest', () => solidly(() => {
  const { state, scene } = staged({ phase: 1 });
  assert.ok(scene.view.picture.textures.palm);
  assert.equal(scene.view.picture.palmPatch[2], (STONE_PALM.half * 2) / unit);
  state.leave();
}));
