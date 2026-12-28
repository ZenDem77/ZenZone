import test from 'node:test';
import assert from 'node:assert/strict';
import { press, run } from './helpers/headless.mjs';
import { lakeVisit, placeFromShore, stepIn, stepOut, wake } from './helpers/kiyo.mjs';
import { left, quietly, withGl } from './helpers/solid.mjs';
import { DeepClock } from '../cinematics/kiyo/DeepClock.js';
import { DeepFlat } from '../cinematics/kiyo/DeepFlat.js';
import { DeepScene } from '../cinematics/kiyo/DeepScene.js';
import { DeepView } from '../cinematics/kiyo/DeepView.js';
import { CONFIG } from '../data/config.js';
import { ENEMY_TIERS } from '../data/enemies.js';
import { DEEP } from '../data/kiyo/deep.js';
import { KIYO_LAKE } from '../data/kiyo/lake.js';
import { SaveSystem } from '../systems/SaveSystem.js';
import { SceneMode } from '../systems/SceneMode.js';
import { StatusSystem } from '../systems/StatusSystem.js';
import { ClassSystem } from '../systems/ClassSystem.js';
import { CLASSES } from '../data/classes.js';
import { KiyoLog } from '../world/KiyoLog.js';

const fight = (options, prepare = () => {}) => {
  const visit = lakeVisit(options);
  prepare(visit);
  wake(visit);
  visit.state.spawner.update = () => {};
  visit.state.grantTitles = () => {};
  return visit;
};

const beat = ({ state, game }) => {
  state.lair.head.hp = 1;
  run(game, 1 / 60);
};

const finish = ({ state, game }, watch = () => {}) => {
  let frames = 0;
  for (; state.storyScene && frames < 700; frames++) {
    game.render();
    watch(state.storyScene, frames);
    game.update();
  }
  return frames / 60;
};

const dropped = ({ state }) => state.drops.drops.filter(({ item }) => item.exp).reduce((sum, { item, count }) => sum + item.exp * count, 0);

test('at 0 HP Kiyo is not killed, the scene plays once and the rest is 3 minutes', () => {
  const visit = fight();
  const { state } = visit;
  const fallen = [];
  state.onEnemyDefeated = (enemy) => fallen.push(enemy);
  const { head } = state.lair;
  beat(visit);
  assert.ok(state.storyScene instanceof DeepScene);
  assert.ok(head.alive);
  assert.equal(state.lair.head, null);
  assert.ok(!state.enemies.some(({ swims }) => swims));
  assert.ok(Math.abs(finish(visit) - DEEP.times.full.duration) < 0.1);
  assert.equal(state.storyScene, null);
  assert.deepEqual(fallen, []);
  assert.ok(Math.abs(state.lair.log.rest - 180) < 0.1);
  run(visit.game, 1);
  assert.equal(state.storyScene, null);
});

test('a win during the player’s ultimate waits for it to end', () => {
  const melee = CLASSES.find(({ id }) => id === 'melee');
  const visit = fight({ path: ClassSystem.fullPath(melee.paths[0], 3) });
  const { state, game, player } = visit;
  player.ultimate.charge = 1;
  press(game, 'KeyQ');
  run(game, 1 / 60);
  assert.ok(state.ultimateScene);
  state.lair.head.hp = 1;
  while (state.ultimateScene) {
    assert.equal(state.storyScene, null);
    game.update();
  }
  run(game, 0.1);
  assert.ok(state.storyScene instanceof DeepScene);
});

test('every win pays 1.1 Legends of level 85 on the shore', () => {
  const visit = fight();
  const { state, player } = visit;
  for (let win = 0; win < 2; win++) {
    state.drops.drops = [];
    if (win) {
      state.lair.log.rest = 0;
      wake(visit);
    }
    beat(visit);
    finish(visit);
    const wanted = state.spawner.expFor(ENEMY_TIERS.legend, 85) * 1.1;
    const smallest = Math.min(...state.drops.drops.map(({ item }) => item.exp).filter(Boolean));
    assert.ok(Math.abs(dropped(visit) - wanted) <= smallest, `${dropped(visit)} ${wanted}`);
    const shore = state.lair.nearestShore(player);
    state.drops.drops.forEach((drop) => assert.ok(Math.hypot(drop.x - shore.x, drop.y - shore.y) < 160));
  }
});

test('only the first win gives the title, and only the first scene is the long one', () => {
  const visit = fight();
  const { state, game } = visit;
  beat(visit);
  assert.equal(state.storyScene.full, true);
  finish(visit);
  assert.ok(game.run.titles.has('letGo'));
  state.lair.log.rest = 0;
  wake(visit);
  beat(visit);
  assert.equal(state.storyScene.full, false);
  const shown = [];
  state.titleCard.show = (id) => shown.push(id);
  assert.ok(Math.abs(finish(visit) - DEEP.times.short.duration) < 0.1);
  assert.deepEqual(shown, []);
});

test('the title removes the slowdown in lakes and rivers only while worn', () => {
  const { state, game, player, lake } = lakeVisit();
  const { water } = state;
  const river = water.ponds.find(({ flows }) => flows);
  const middle = river.samples.find((sample) => river.contains(sample) && !river.crossingAt?.(sample));
  for (const spot of [{ x: lake.x, y: lake.y }, { x: middle.x, y: middle.y }]) {
    game.run.titles.worn = [];
    Object.assign(player, spot);
    water.states = new WeakMap();
    water.state(player);
    assert.ok(water.speedMultiplier(player) < 1);
    assert.ok(water.dashMultiplier(player) < 1);
    assert.ok(StatusSystem.wading(player, state));
    game.run.titles.earn('letGo');
    game.run.titles.worn = ['letGo'];
    assert.equal(water.speedMultiplier(player), 1);
    assert.equal(water.dashMultiplier(player), 1);
    assert.equal(StatusSystem.wading(player, state), null);
    assert.ok(water.speedMultiplier({ ...spot, radius: 10 }) <= 1);
  }
});

test('winning clears poison, frees the player and puts them on dry ground', () => {
  const visit = fight();
  const { state, player, game } = visit;
  const { head } = state.lair;
  player.poison.add(game.clock);
  head.caught = null;
  head.perform('coil', 0, state);
  for (let i = 0; i < 240 && !head.grip; i++) {
    player.hp = player.maxHp;
    game.update();
  }
  assert.ok(head.grip);
  beat(visit);
  assert.equal(player.poison.doses, 0);
  assert.ok(!player.captor);
  finish(visit);
  assert.equal(state.water.inWater(player), false);
});

test('at most one item, no Penta Crystal, no Legend count, no dungeon title', () => {
  const visit = fight();
  const { state, game } = visit;
  const { earned } = game.run.titles;
  const owned = [...earned];
  const before = { kills: game.run.titles.deeds.kills, legends: game.run.titles.deeds.legends, since: game.run.legendsSinceCrystal };
  beat(visit);
  finish(visit);
  assert.deepEqual({ kills: game.run.titles.deeds.kills, legends: game.run.titles.deeds.legends, since: game.run.legendsSinceCrystal }, before);
  assert.deepEqual(game.run.titles.earned, [...owned, 'letGo']);
  const extras = state.drops.drops.filter(({ item }) => !item.exp);
  assert.ok(extras.length <= 1 && extras.every(({ item }) => item.type === 'usable'));
});

test('closing the game during the scene keeps the win and pays it on the next visit', () => {
  const visit = fight();
  const { state, game } = visit;
  beat(visit);
  run(game, 1);
  const saved = SaveSystem.load(game.run.slot).kiyo;
  assert.deepEqual({ beaten: saved.beaten, owed: saved.owed, rest: saved.rest }, { beaten: true, owed: true, rest: KIYO_LAKE.rest });
  const next = lakeVisit();
  Object.assign(next.game.run.kiyo, new KiyoLog(saved));
  placeFromShore(next, 1500);
  next.state.drops.drops = [];
  run(next.game, 1 / 60);
  assert.equal(next.game.run.kiyo.owed, false);
  assert.ok(next.game.run.titles.has('letGo'));
  assert.ok(next.state.drops.drops.length > 0);
  assert.ok(next.state.drops.drops.every((drop) => Math.hypot(drop.x - next.player.x, drop.y - next.player.y) < 200));
  assert.ok(state.storyScene);
});

test('a player who falls in the same moment does not win', () => {
  const visit = fight();
  const { state, game, player } = visit;
  state.lair.head.hp = 1;
  player.hp = 0;
  state.lair.update(1 / 60, state);
  assert.equal(state.storyScene, null);
  assert.equal(game.run.kiyo.beaten, false);
});

test('3D loads one step per frame after waking and is freed after the scene', () => withGl((made) => {
  const visit = fight();
  const { state, game } = visit;
  let before = null;
  for (let i = 0; i < 60 && !state.lair.deep.ready; i++) {
    const left = state.lair.deep.work?.length ?? null;
    if (before !== null && left !== null) assert.ok(before - left <= 1);
    before = left;
    state.player.hp = state.player.maxHp;
    game.update();
  }
  assert.ok(state.lair.deep.ready);
  const { deep } = state.lair;
  beat(visit);
  assert.equal(state.storyScene.set, deep);
  finish(visit);
  assert.equal(deep.picture, null);
  assert.equal(game.sharpness, 1);
  const gl = made.at(-1).fake;
  assert.deepEqual([...gl.living.values()].filter((count) => count !== 0), []);
}));

test('leaving the lake or the map frees the 3D', () => withGl(() => {
  for (const leave of [({ state }) => state.lair.sink(state), ({ state }) => state.exit()]) {
    const visit = fight();
    run(visit.game, 0.6);
    assert.ok(visit.state.lair.deep.picture);
    leave(visit);
    assert.equal(visit.state.lair.deep.picture, null);
  }
}));

const plays = (visit) => {
  beat(visit);
  finish(visit);
  assert.ok(visit.game.run.titles.has('letGo'));
  assert.ok(visit.state.drops.drops.length > 0);
};

test('the 2D version plays to the end without 3D, on the 2D setting, and when the card stops midway', () => quietly(() => {
  plays(fight());
  SceneMode.apply();
  withGl((made) => {
    const flat = fight();
    SceneMode.flat = true;
    run(flat.game, 0.5);
    assert.equal(flat.state.lair.deep.picture, null);
    plays(flat);
    SceneMode.apply();
    const broken = fight();
    run(broken.game, 0.6);
    assert.ok(broken.state.lair.deep.ready);
    beat(broken);
    finish(broken, (scene, frame) => { if (frame === 200) made.at(-1).fake.lost = true; });
    assert.ok(broken.game.run.titles.has('letGo'));
  });
  SceneMode.apply();
}));

test('a device too slow for this 3D plays it in 2D and keeps its other 3D scenes', () => quietly(() => withGl(() => {
  SceneMode.apply();
  let probes = 0;
  const visit = fight({}, ({ game }) => {
    game.timeOf = (action) => {
      action();
      probes++;
      return 1;
    };
  });
  run(visit.game, 1.2);
  assert.equal(probes, DEEP.levels.length * DEEP.speed.tries);
  assert.equal(visit.state.lair.deep.ready, false);
  assert.equal(visit.state.lair.deep.picture, null);
  assert.equal(SceneMode.status, 'solid');
  plays(visit);
})));

test('leaving the water while the shadow circles gives the 3D memory back every time', () => quietly(() => withGl((made) => {
  SceneMode.apply();
  const visit = lakeVisit();
  const before = made.length;
  for (let round = 1; round <= 3; round++) {
    stepIn(visit, KIYO_LAKE.wake.attack - 0.1);
    assert.ok(visit.state.lair.deep.picture);
    stepOut(visit, 0.2);
    assert.equal(visit.state.lair.deep.picture, null);
    assert.equal(made.length, before + round);
    made.forEach((gl) => assert.deepEqual(left(gl), []));
  }
})));

test('both lengths pass the same moments in the same order', () => {
  for (const times of Object.values(DEEP.times)) {
    for (const name of ['shown', 'sink', 'under', 'duration']) assert.ok(Math.abs(DeepClock.beat(times[name], times) - DEEP.times.full[name]) < 1e-9);
    for (let time = 0; time < times.duration; time += 0.05) assert.ok(Math.abs(DeepClock.time(DeepClock.beat(time, times), times) - time) < 1e-9);
  }
});

test('the ending flows: nothing in it jumps from one frame to the next', () => {
  const [from, to] = [DEEP.fade.dark, DEEP.times.full.duration - DEEP.fade.back];
  let before = DeepClock.pose(from);
  for (let beat = from + 1 / 60; beat < to; beat += 1 / 60) {
    const pose = DeepClock.pose(beat);
    for (const [name, value] of Object.entries(pose)) assert.ok([value].flat().every(Number.isFinite), `${name} ${beat}`);
    assert.ok(Math.hypot(...pose.head.map((value, axis) => value - before.head[axis])) < 0.05, `head ${beat}`);
    for (const name of ['yaw', 'pitch', 'veil', 'eyes', 'away', 'high']) assert.ok(Math.abs(pose[name] - before[name]) < 0.05, `${name} ${beat}`);
    before = pose;
  }
});

const heightOf = (spot, beat) => new DeepView(DeepClock.pose(beat)).height(spot);
const crown = (beat) => heightOf(DEEP.flat.head.crown[0], beat);
const gaze = (beat) => heightOf(DEEP.flat.head.pupil.at, beat);

test('the ending is one stare: the head waits above the water, then only ever goes down until it is gone', () => {
  const { shown, sink, under } = DEEP.times.full;
  for (let beat = DEEP.fade.dark; beat < sink; beat += 0.05) assert.ok(gaze(beat) > 0, `${beat}`);
  assert.ok(DeepClock.pose(shown).veil > 0.95 && DeepClock.pose(shown).eyes > 0.95);
  for (let beat = sink + 0.4; beat < DEEP.tracks.eyes.at(-1)[0]; beat += 0.05) assert.ok(crown(beat + 0.05) < crown(beat), `${beat}`);
  assert.ok(crown(under) < 0);
  assert.ok(under - sink > 2);
});

test('the eyes of the ending go out where the head went under, before the picture does', () => {
  const gone = DEEP.tracks.eyes.at(-1)[0];
  assert.ok(DeepClock.pose(gone).eyes === 0 && DeepClock.pose(gone - 0.1).veil > 0.95);
  for (let beat = 1.7; beat < gone - 0.05; beat += 0.05) assert.ok(DeepClock.pose(beat).eyes > 0);
  const [from, to] = [DeepClock.pose(DEEP.times.full.under).head, DeepClock.pose(gone).head];
  assert.ok(Math.hypot(to[0] - from[0], to[2] - from[2]) < 0.4);
});

test('nothing can hurt the player in the first moment after the ending', () => {
  const visit = fight();
  beat(visit);
  finish(visit);
  assert.ok(visit.player.isInvincible(visit.game.clock + DEEP.guard - 0.1));
  assert.ok(!visit.player.isInvincible(visit.game.clock + DEEP.guard + 0.1));
});

test('neither length can be skipped', () => {
  for (const beaten of [false, true]) {
    const visit = fight();
    visit.state.lair.log.beaten = beaten;
    beat(visit);
    const { storyScene } = visit.state;
    run(visit.game, 1.5);
    ['Space', 'Enter', 'Mouse0'].forEach((code) => press(visit.game, code));
    visit.game.update();
    assert.equal(visit.state.storyScene, storyScene);
    assert.ok(!storyScene.skipped);
  }
});

test('the forest of the flat ending reaches both edges of every screen', () => {
  const { width } = CONFIG.canvas;
  for (const wide of [width, 1440, 1560, CONFIG.canvas.widest]) {
    CONFIG.canvas.width = wide;
    for (let beat = 0; beat <= 8; beat += 0.5) {
      const panels = DeepFlat.panels(new DeepView(DeepClock.pose(beat)));
      assert.ok(Math.min(...panels.map((panel) => panel.middle - panel.wide / 2)) <= 0, `${wide} at ${beat}s: a gap on the left`);
      assert.ok(Math.max(...panels.map((panel) => panel.middle + panel.wide / 2)) >= wide, `${wide} at ${beat}s: a gap on the right`);
    }
  }
  CONFIG.canvas.width = width;
});
