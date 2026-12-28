import test from 'node:test';
import assert from 'node:assert/strict';
import { run } from './helpers/headless.mjs';
import { lakeVisit, placeFromShore, wake } from './helpers/kiyo.mjs';
import { cast, FINALS, left, play, prepare, quietly, STRIKES, withGl } from './helpers/solid.mjs';
import { BattleGround } from '../cinematics/ultimates/solid/BattleGround.js';
import { SerpentPose } from '../cinematics/ultimates/solid/serpent/SerpentPose.js';
import { SerpentShape } from '../cinematics/ultimates/solid/serpent/SerpentShape.js';
import { SERPENT } from '../data/ultimates/serpent.js';
import { InkWorld } from '../cinematics/flicker/InkWorld.js';
import { ClassSystem } from '../systems/ClassSystem.js';

const meet = ({ classDef, branch } = FINALS[0]) => {
  const visit = wake(lakeVisit({ classId: classDef.id, path: ClassSystem.fullPath(branch, 3) }));
  visit.state.spawner.update = () => {};
  visit.head = visit.state.lair.head;
  visit.head.brain.update = () => {};
  visit.state.camps = null;
  placeFromShore(visit, -140);
  run(visit.game, 1.5);
  visit.player.guardUntil = Infinity;
  return visit;
};

const toHead = ({ head, player }) => Math.atan2(head.y - player.y, head.x - player.x);

const poseOf = ({ head, state, player }) => {
  const ground = new BattleGround(state, { origin: { x: player.x, y: player.y }, center: { x: head.x, y: head.y }, targets: [head] });
  return { ground, pose: Object.assign(new SerpentPose(head.serpent, ground), { enemy: head }) };
};

const still = { flow: (time) => time, hits: () => true, inking: false, beats: { strikes: 2, land: 2.8 } };

test('an ultimate that reaches her head and her body has one target, not two', () => {
  const visit = meet();
  cast(visit, toHead(visit));
  assert.deepEqual(visit.player.ultimate.targets.map((enemy) => enemy === visit.head), [true]);
});

test('an ultimate that reaches only her body still hurts her', () => {
  const visit = meet();
  const { head, player, state } = visit;
  const { ultimate } = player;
  ultimate.aim = () => Object.assign(ultimate, { angle: 0, origin: { x: player.x, y: player.y }, center: { x: head.body.x, y: head.body.y }, targets: [head.body] });
  const before = head.hp;
  cast(visit);
  run(visit.game, 6);
  assert.ok(state.ultimateScene === null);
  assert.ok(head.hp < before);
});

for (const final of [...STRIKES]) {
  const { name } = final.branch.finals[0].ultimate;

  test(`${name} in 3D shows her as one snake with a real head, never as flat cards`, () => withGl((made) => {
    const visit = meet(final);
    prepare(visit);
    cast(visit, toHead(visit));
    const { view } = visit.state.ultimateScene;
    assert.ok(view, 'plays in 3D');
    let seen = 0;
    play(visit, (scene) => {
      const { picture } = scene.view ?? {};
      if (scene.time < 0.15 || !picture?.foes || picture.play.inking) return;
      seen++;
      assert.equal(picture.foes.filter(({ serpent }) => serpent).length, 1);
      assert.equal(picture.cards.length, 0);
    });
    assert.ok(seen > 30, `${seen} frames`);
    assert.ok(visit.head.hp < visit.head.maxHp);
    quietly(() => visit.game.ultimates.free());
    assert.deepEqual(left(made[0]), []);
  }));
}

test('in 3D her raised head is joined to a neck that comes out of the lake', () => {
  const visit = meet();
  const { pose, ground } = poseOf(visit);
  const { unit } = { unit: 1 / ground.place({ x: visit.player.x + 1, y: visit.player.y })[0] };
  for (const time of [0.5, 1.4, 2.2, 2.9, 3.4]) {
    const { at, spine, size } = pose.stand(time, still, { raised: 1 });
    assert.ok(at[1] > size, `head at ${at[1]}`);
    assert.ok(Math.hypot(...spine[0].at.map((value, axis) => value - at[axis])) < size * 1.1, 'neck starts in the head');
    spine.slice(1).forEach((point, index) => assert.ok(Math.hypot(...point.at.map((value, axis) => value - spine[index].at[axis])) < 1.6, 'no gaps'));
    assert.ok(spine.at(-1).at[1] < -spine.at(-1).radius, 'the far end is under water');
    const leaves = spine.findIndex(({ at: [, y] }, index) => index > 2 && y < 0);
    const { at: [x, , z] } = spine[leaves];
    assert.ok(visit.lake.contains({ x: visit.player.x + x * unit, y: visit.player.y + z * unit }), 'enters in the lake');
  }
});

test('seen from above at the start and the end, she lies exactly where the fight shows her', () => {
  const visit = meet();
  const { pose, ground } = poseOf(visit);
  const { skull, body } = visit.head;
  const { at, spine, gape } = pose.stand(0, still, { raised: 0 });
  const spot = ground.place(skull);
  assert.ok(Math.hypot(at[0] - spot[0], at[2] - spot[2]) < 1e-9);
  assert.equal(gape, 0);
  body.neck.stations.slice(1, 8).forEach((station, index) => {
    const goal = ground.place(station);
    const { at: near } = spine[(index + 1) * SERPENT.neck.steps];
    assert.ok(Math.hypot(near[0] - goal[0], near[2] - goal[2]) < 1e-6);
  });
});

test('she stays down in 3D while she is stunned or under water', () => {
  const visit = meet();
  const { head } = visit;
  Object.defineProperty(head, 'collapsed', { value: true, configurable: true });
  const limp = poseOf(visit).pose;
  assert.equal(limp.stand(2, still, { raised: 1 }).share, 0);
  delete head.collapsed;
  head.motion.rise = -3;
  assert.equal(poseOf(visit).pose.stand(2, still, { raised: 1 }).share, 0);
});

test('every side of her 3D head faces outward', () => {
  const outward = (data, heart) => {
    for (let index = 0; index < data.length; index += 9) {
      const [x, y, z, nx, ny, nz] = data.slice(index, index + 6);
      const from = heart(x);
      assert.ok(nx * (x - from[0]) + ny * (y - from[1]) + nz * (z - from[2]) > -0.05);
      assert.ok(Math.abs(Math.hypot(nx, ny, nz) - 1) < 1e-6);
    }
  };
  outward(SerpentShape.skull(), (x) => [Math.max(-1, Math.min(1, x)), 0.2, 0]);
  outward(SerpentShape.jaw(), (x) => [Math.max(-0.8, Math.min(1, x)), -0.1, 0]);
  outward(SerpentShape.neck([0, 1, 2, 3].map((step) => ({ at: [-step, 0, 0], radius: 1, along: step })), [0, 1, 0]), (x) => [x, 0, 0]);
});

test('the 2D Flicker page paints her as a snake too, without a second enemy or a face', () => {
  const visit = meet();
  const { head, state } = visit;
  const drawn = [];
  const world = Object.create(InkWorld.prototype);
  world.renderFoe = (_, enemy) => drawn.push(enemy);
  assert.equal(head.body.renderFace(), undefined);
  const marks = [];
  const ctx = new Proxy({ globalAlpha: 1 }, { get: (target, key) => (key in target ? target[key] : (...values) => { marks.push([key, ...values]); return { addColorStop() {} }; }), set: (target, key, value) => { target[key] = value; return true; } });
  head.body.paintBody(ctx, null, head.body, state.game.clock);
  const spots = marks.filter(([key]) => key === 'moveTo' || key === 'lineTo');
  assert.ok(spots.length > 20);
  const far = Math.max(...spots.map(([, x, y]) => Math.hypot(x - head.x, y - head.y)));
  assert.ok(far > 90, `reaches ${far}`);
});
