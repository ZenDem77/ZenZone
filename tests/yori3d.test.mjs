import test from 'node:test';
import assert from 'node:assert/strict';
import { gathering, KINDS, load, quietly, run, solidly, staged } from './helpers/yori3d.mjs';
import { bossFight } from './helpers/pash3d.mjs';
import { left } from './helpers/solid.mjs';
import { yoriFight } from './helpers/yori.mjs';
import { CLASSES } from '../data/classes.js';
import { YORI_SCULPT } from '../data/yori/sculpt.js';
import { YORI_SOLID } from '../data/yori/solid.js';
import { Sculpt } from '../cinematics/pash/solid/Sculpt.js';
import { StarRehearsal } from '../cinematics/yori/StarRehearsal.js';
import { StarPicture } from '../cinematics/yori/solid/StarPicture.js';
import { StarShape } from '../cinematics/yori/solid/StarShape.js';
import { Hero } from '../cinematics/worldEnd/Hero.js';
import { Vec } from '../cinematics/worldEnd/solid/gl/Vec.js';
import { SceneMode } from '../systems/SceneMode.js';

const STEP = 1 / 60;
const LENGTHS = { gather: 5, answer: 1.8, cut: 1.4 };
const project = (scene, point) => scene.view.picture.see(scene.time, scene.shown).project(point);

test('the 3D stage is ready before his fight and holds his own scenes', () => solidly(() => {
  const { state } = yoriFight();
  load(state.loadSteps());
  assert.equal(state.breath.isReady(state), true, state.breath.trouble?.message);
  assert.ok(state.breath.picture instanceof StarPicture);
  assert.ok(!(bossFight('pash').state.breath instanceof state.breath.constructor));
}));

test('getting it ready leaves the fight as it was', () => solidly(() => {
  const { state, boss, player, game } = yoriFight();
  const read = () => JSON.stringify([boss.x, boss.y, boss.angle, boss.time, boss.star, boss.homing, player.x, player.y, player.aimAngle, state.camera.x, state.camera.y, state.camera.baseZoom, state.projectiles.length, state.effects.effects?.length, game.clock]);
  const before = read();
  load([...state.breath.steps(state), ...StarRehearsal.steps(state)]);
  assert.equal(read(), before);
  assert.ok(!boss.figure.staged);
  assert.ok(!state.ultimateScene);
}));

test('it is freed on leaving', () => solidly((made) => KINDS.forEach((kind) => {
  const before = made.length;
  const { state, scene } = staged({ kind });
  assert.ok(scene.isSolid);
  const own = made.slice(before);
  const { breath } = state;
  const { gl } = breath.picture;
  state.leave();
  assert.ok(breath.picture === null);
  assert.ok(own.includes(gl));
  assert.deepEqual(left(gl), []);
  assert.equal(gl.isContextLost(), true);
})));

test('it shows the real player', () => solidly(() => CLASSES.forEach(({ id }) => {
  const { scene, player } = gathering({ classId: id });
  assert.equal(scene.view.picture.hero.id, new Hero(player).id);
})));

test('2D and 3D have the same length, damage and end', () => solidly(() => KINDS.forEach((kind) => {
  const read = (prepared) => {
    const fight = staged({ kind, prepared });
    assert.equal(fight.scene.isSolid, prepared);
    const time = run(fight);
    const { player, boss } = fight;
    assert.ok(Math.abs(time - LENGTHS[kind]) < 0.08, `${kind} takes ${time}`);
    return [time, player.hp, boss.hp, boss.collapsed ? 1 : 0, player.x, player.y, boss.x, boss.y].map((value) => Number(Number(value).toFixed(3)));
  };
  assert.deepEqual(read(true), read(false), kind);
})));

for (const [kind, moments] of Object.entries({ gather: [0.2, 1.6, 2.9, 4.94], answer: [0.1, 0.7, 1.5], cut: [0.06, 0.3, 1] })) {
  test(`when the 3D fails during ${kind}, the 2D goes on from the same moment`, () => solidly(() => quietly(() => {
    for (const moment of moments) for (const how of ['lost', 'throws']) {
      const fight = staged({ kind });
      const { scene, state, game } = fight;
      let last = scene.time;
      let broken = false;
      const time = run(fight, (now) => {
        assert.ok(now - last < STEP * 1.5, `${kind} jumps from ${last} to ${now}`);
        last = now;
        if (broken || now < moment) return;
        broken = true;
        const { picture } = scene.view;
        if (how === 'lost') picture.gl.fake.lost = true;
        else picture.render = () => { throw new Error('stopped on purpose'); };
      });
      assert.ok(broken);
      assert.ok(Math.abs(time - LENGTHS[kind]) < 0.08);
      assert.equal(scene.isSolid, false);
      assert.equal(game.sharpness, 1);
      assert.ok(state.breath.trouble);
      SceneMode.apply();
    }
  })));
}

test('with Cinematics on 2D no 3D is made', () => solidly((made) => {
  let before = 0;
  const { state, scene } = gathering({ before: () => {
    SceneMode.flat = true;
    before = made.length;
  } });
  assert.ok(state.breath.picture === null);
  assert.equal(scene.isSolid, false);
  assert.equal(made.length, before);
}));

test('the flight is always drawn in the view of the fight', () => solidly(() => {
  const fight = gathering();
  const { state, boss, game } = fight;
  run(fight);
  assert.equal(boss.star.stage, 'flying');
  assert.ok(!state.ultimateScene);
  game.render();
  assert.equal(game.sharpness, 1);
}));

test('the scenes join the fight without a jump', () => solidly(() => {
  for (const at of [[0, 220], [-300, 60], [120, -260]]) KINDS.forEach((kind) => {
    const fight = staged({ kind, at });
    const { state, scene, player, boss } = fight;
    const check = (when) => {
      const { picture } = scene.view;
      picture.render(scene.time, scene.shown);
      const { x, y, zoom } = scene.shown;
      for (const body of [player, boss]) {
        const seen = project(scene, picture.play.place(body));
        const goal = [(body.x - x) * zoom + 640, (body.y - y) * zoom + 360];
        assert.ok(Math.hypot(seen.x - goal[0], seen.y - goal[1]) <= 3, `${when} ${kind} ${at}: ${seen.x},${seen.y} not ${goal}`);
      }
    };
    if (kind === 'gather') {
      check('first');
      assert.ok(scene.view.opacity === 0);
    }
    run(fight, (now) => {
      if (state.ultimateScene !== scene || now <= scene.beats.end - STEP * 2) return;
      if (kind === 'gather') assert.ok(scene.view.opacity < 0.7);
      else check('last');
    });
  });
}));

test('nothing jumps: the camera only cuts where a cut is planned', () => solidly(() => KINDS.forEach((kind) => {
  const fight = staged({ kind });
  const { scene } = fight;
  const { beats } = scene.view.picture.play;
  const cuts = YORI_SOLID[kind].shots.slice(1).filter(({ from }) => !['second', 'grow'].includes(from)).map(({ from }) => beats[from]);
  if (kind !== 'gather') cuts.push(0.03);
  if (kind === 'gather') cuts.push(beats.second);
  let last = null;
  run(fight, (now) => {
    const { at } = scene.view.picture.see(now, scene.shown);
    const far = last ? Vec.length(Vec.sub(at, last)) : 0;
    assert.ok(cuts.some((time) => Math.abs(now - time) <= STEP * 1.6) || far < 9, `${kind} moves ${far} at ${now}`);
    assert.ok(at.every(Number.isFinite));
    last = at;
  });
})));

test('the camera pulls back without a break, the star only grows, and both end up tiny under it', () => solidly(() => {
  for (const at of [[0, 220], [0, 430], [-420, 40]]) {
    const fight = gathering({ at });
    const { scene, player, boss } = fight;
    const { beats } = scene;
    let [far, wide] = [0, 0];
    let smallest = null;
    run(fight, (now) => {
      if (now < beats.grow || now > beats.full) return;
      const { play } = scene.view.picture;
      const eye = scene.view.picture.see(now, scene.shown);
      const star = play.star(now);
      const away = Vec.length(Vec.sub(eye.at, play.place(boss)));
      const share = star.size / Vec.length(Vec.sub(eye.at, star.at));
      assert.ok(away >= far - 0.2, `the camera comes closer at ${now}`);
      assert.ok(share >= wide * 0.9, `the star looks smaller at ${now}: ${share} after ${wide}`);
      [far, wide] = [away, Math.max(wide, share)];
      const tall = (body, high) => {
        const [low, top] = [0, high].map((up) => eye.project(play.place(body, up)));
        return (low.y - top.y) / 720;
      };
      smallest = [tall(boss, 2.7), tall(player, 1.9)];
    });
    assert.ok(smallest.every((share) => share > 0.01 && share < 0.045), `${at}: ${smallest}`);
    assert.ok(wide > 0.6, `${at}: ${wide}`);
  }
}));

test('a flash never goes over the comfort limit', () => solidly(() => KINDS.forEach((kind) => {
  assert.ok(YORI_SOLID[kind].lens.exposure.every(([, , value]) => value <= 3));
  assert.ok(staged({ kind }).scene.view.picture.play.lens(0.5).uExposure > 0);
})));

const volumeOf = (data, stride, at = (index) => data.slice(index, index + 3)) => {
  let volume = 0;
  for (let index = 0; index < data.length; index += stride * 3) {
    const [a, b, c] = [0, stride, stride * 2].map((skip) => at(index + skip));
    volume += Vec.dot(a, Vec.cross(b, c)) / 6;
  }
  return volume;
};

test('Yori and his blades are closed, finite forms with outward normals', () => {
  Object.entries(YORI_SCULPT.parts).forEach(([name, part]) => {
    const data = Sculpt.mesh(part);
    assert.ok(data.length > 18 * 100 && data.length % 18 === 0, `${name} ${data.length}`);
    assert.ok(data.every(Number.isFinite), name);
    assert.ok(volumeOf(data, 6) > 0.0005, name);
  });
  for (const name of ['blade', 'hub']) {
    const data = StarShape[name]();
    assert.ok(data.length > 0 && data.length % 24 === 0, name);
    assert.ok(Array.from(data).every(Number.isFinite), name);
    assert.ok(volumeOf(Array.from(data), 8) > 0, `${name} is inside out`);
  }
});

test('the class ultimate is still ready next to it', () => solidly(() => {
  const { game, state } = yoriFight({ classId: 'katana' });
  load(state.loadSteps());
  assert.equal(state.breath.isReady(state), true);
  assert.ok(game.ultimates.picture !== state.breath.picture);
}));
