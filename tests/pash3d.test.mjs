import test from 'node:test';
import assert from 'node:assert/strict';
import { bossFight, load, pathOf, quietly, run3d, solidly, staged } from './helpers/pash3d.mjs';
import { hitsOn, pashFight } from './helpers/pash.mjs';
import { left } from './helpers/solid.mjs';
import { CLASSES } from '../data/classes.js';
import { BreathPicture } from '../cinematics/pash/solid/BreathPicture.js';
import { Sculpt } from '../cinematics/pash/solid/Sculpt.js';
import { Hero } from '../cinematics/worldEnd/Hero.js';
import { PASH_SOLID } from '../data/pash/solid.js';
import { PASH_SCULPT } from '../data/pash/sculpt.js';
import { SceneMode } from '../systems/SceneMode.js';

const STEP = 1 / 60;
const KINDS = [[1, 'oneFinger'], [2, 'throughMirror']];
const CLASS_IDS = CLASSES.map(({ id }) => id);

test('the 3D stage is ready before his fight and only for him', () => solidly(() => {
  const { state } = pashFight();
  assert.ok(state.breath);
  load(state.loadSteps());
  assert.equal(state.breath.isReady(state), true, state.breath.trouble?.message);
  assert.ok(state.breath.picture instanceof BreathPicture);
  ['matt', 'frank'].forEach((id) => assert.equal(bossFight(id).state.breath, null));
}));

test('it is freed on leaving', () => solidly((made) => {
  for (let visit = 0; visit < 5; visit++) {
    const before = made.length;
    const { state, scene } = staged({ phase: 1 + (visit % 2) });
    assert.ok(scene.isSolid);
    const own = made.slice(before);
    const { breath } = state;
    const { gl } = breath.picture;
    state.leave();
    assert.ok(breath.picture === null);
    assert.ok(own.includes(gl));
    assert.deepEqual(left(gl), []);
    assert.equal(gl.isContextLost(), true);
  }
}));

test('it shows the real player', () => solidly(() => CLASS_IDS.forEach((classId) => {
  const { scene, player } = staged({ classId });
  assert.equal(scene.view.picture.hero.id, new Hero(player).id);
})));

test('2D and 3D have the same beats, damage and end', () => solidly(() => {
  for (const [phase] of KINDS) for (const seen of [false, true]) (seen ? ['melee'] : CLASS_IDS).forEach((classId) => {
    const read = (prepared) => {
      const fight = staged({ phase, seen, classId, prepared });
      assert.equal(fight.scene.isSolid, prepared);
      const hits = hitsOn(fight.player);
      let at = null;
      const time = run3d(fight, (now) => { if (hits.length && at === null) at = now; });
      assert.equal(hits.length, 1);
      const { player, boss } = fight;
      return [time, at, hits[0].amount, player.x - boss.x, player.y - boss.y].map((value) => Number(value.toFixed(4)));
    };
    assert.deepEqual(read(true), read(false), `${classId} ${phase} ${seen}`);
  });
}));

test('when the 3D fails, the 2D goes on from the same moment', () => solidly(() => quietly(() => {
  for (const [phase, kind] of KINDS) for (const at of [0.5, 'hit', 3]) for (const how of ['lost', 'throws']) {
    const fight = staged({ phase });
    const { scene, state } = fight;
    const hits = hitsOn(fight.player);
    const moment = at === 'hit' ? scene.beats.hit : at;
    let last = 0;
    let broken = false;
    const time = run3d(fight, (now) => {
      assert.ok(now - last < STEP * 1.5, `${kind} jumps from ${last} to ${now}`);
      last = now;
      if (broken || now < moment) return;
      broken = true;
      const { picture } = scene.view;
      if (how === 'lost') picture.gl.fake.lost = true;
      else picture.render = () => { throw new Error('stopped on purpose'); };
    });
    assert.ok(broken);
    assert.ok(Math.abs(time - 3.6) < 0.05);
    assert.equal(scene.isSolid, false);
    assert.equal(hits.length, 1);
    assert.equal(fight.game.sharpness, 1);
    assert.ok(state.breath.trouble);
    SceneMode.apply();
  }
})));

test('with Cinematics on 2D no 3D is made', () => solidly((made) => {
  let before = 0;
  const { state, scene } = staged({ before: () => {
    SceneMode.flat = true;
    before = made.length;
  } });
  assert.ok(state.breath.picture === null);
  assert.equal(scene.isSolid, false);
  assert.equal(made.length, before);
}));

test('switching Cinematics during the visit loads or frees the 3D', () => solidly(() => {
  const { state } = pashFight();
  load(state.loadSteps());
  SceneMode.toggle();
  load(state.sceneSteps());
  assert.ok(state.breath.picture === null);
  SceneMode.toggle();
  load(state.sceneSteps());
  assert.equal(state.breath.isReady(state), true);
}));

test('Retry after switching Cinematics in the pause menu prepares his scenes once', () => solidly(() => {
  const { game, state } = pashFight();
  load(state.loadSteps());
  const asked = [];
  game.showLoading = (steps) => { asked.push(steps.length); load(steps); };
  SceneMode.toggle();
  state.retry();
  assert.equal(asked.length, 1);
  assert.ok(state.breath.picture === null);
  SceneMode.toggle();
  state.retry();
  assert.equal(asked.length, 2);
  assert.equal(state.breath.isReady(state), true);
  assert.equal(state.cinematic, true);
  state.retry();
  assert.equal(asked.length, 2);
}));

test('first and last frame match the fight', () => solidly(() => {
  for (const [phase] of KINDS) for (const [seen, turn] of [[false, 0], [false, 2.4], [true, 1.1], [true, 4]]) {
    const fight = staged({ phase, seen, turn, distance: 300 });
    const { state, scene, player, boss } = fight;
    const check = (when) => {
      const { picture } = scene.view;
      picture.render(scene.time, scene.shown);
      for (const body of [player, boss]) {
        const seenAt = picture.see(scene.time, scene.shown).project(picture.play.place(body));
        const { camera } = state;
        const [x, y] = [(body.x - camera.x - camera.viewWidth / 2) * camera.baseZoom + 640, (body.y - camera.y - camera.viewHeight / 2) * camera.baseZoom + 360];
        assert.ok(Math.hypot(seenAt.x - x, seenAt.y - y) <= 3, `${when} ${phase} ${seen} ${turn}: ${seenAt.x},${seenAt.y} not ${x},${y}`);
      }
    };
    check('first');
    run3d(fight, (now) => { if (state.ultimateScene && now > scene.beats.end - STEP * 3) check('last'); });
  }
}));

test('nothing jumps: the camera only cuts where a cut is planned', () => solidly(() => {
  for (const [phase, kind] of KINDS) for (const seen of [false, true]) {
    const fight = staged({ phase, seen });
    const { scene } = fight;
    const cuts = PASH_SOLID[kind].shots.map(({ from }) => scene.beats[from]);
    let last = null;
    run3d(fight, (now) => {
      if (!scene.isSolid) return;
      const { picture } = scene.view;
      const { at } = picture.see(now, scene.shown);
      const cut = cuts.some((time) => Math.abs(now - time) <= STEP * 1.6);
      const far = last ? Math.hypot(...at.map((value, axis) => value - last[axis])) : 0;
      assert.ok(cut || far < 9, `${kind} ${seen} moves ${far} at ${now}`);
      assert.ok(at.every(Number.isFinite));
      last = at;
    });
  }
}));

test('a flash never goes over the comfort limit', () => solidly(() => {
  for (const [phase, kind] of KINDS) {
    const { picture } = staged({ phase }).scene.view;
    const { exposure } = PASH_SOLID[kind].lens;
    assert.ok(exposure.every(([, , value]) => value <= 3));
    assert.ok(picture.play.lens(0.5).uExposure > 0);
  }
}));

test('every shape is a closed, finite form with outward normals', () => {
  Object.entries(PASH_SCULPT.parts).forEach(([name, part]) => {
    const data = Sculpt.mesh(part);
    assert.ok(data.length > 18 * 200, `${name} ${data.length}`);
    assert.equal(data.length % 18, 0);
    assert.ok(data.every(Number.isFinite), name);
    let volume = 0;
    for (let i = 0; i < data.length; i += 18) {
      const [a, b, c] = [0, 6, 12].map((at) => data.subarray(i + at, i + at + 3));
      volume += (a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6;
    }
    assert.ok(volume > 0.0005, `${name} is inside out: ${volume}`);
  });
});

test('the class ultimate is still ready next to it', () => solidly(() => {
  const { game, state } = pashFight({ classId: 'katana', path: pathOf('katana') });
  load(state.loadSteps());
  assert.equal(game.ultimates.isReady(state), true);
  assert.equal(state.breath.isReady(state), true);
  assert.notEqual(game.ultimates.picture, state.breath.picture);
}));
