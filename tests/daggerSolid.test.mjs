import test from 'node:test';
import assert from 'node:assert/strict';
import { arena, STEPS } from './helpers/dagger.mjs';
import { graphics, newRun, run } from './helpers/headless.mjs';
import { fakeGl } from './helpers/fakeGl.mjs';
import { solidly, staged } from './helpers/pash3d.mjs';
import { withGl } from './helpers/solid.mjs';
import { apexRoom } from './helpers/worldEnd.mjs';
import { DAGGER_CLASS } from '../data/dagger/class.js';
import { DAGGER_FIGURES } from '../data/dagger/figure.js';
import { SOLID } from '../data/worldEnd/solid.js';
import { EndingStage } from '../cinematics/ending/EndingStage.js';
import { MorningSet } from '../cinematics/morning/MorningSet.js';
import { Hero } from '../cinematics/worldEnd/Hero.js';
import { OnlyOneWorld } from '../cinematics/worldEnd/OnlyOneWorld.js';
import { Vec } from '../cinematics/worldEnd/solid/gl/Vec.js';
import { DaggerDress } from '../cinematics/worldEnd/solid/shapes/DaggerDress.js';
import { DaggerModel } from '../cinematics/worldEnd/solid/shapes/DaggerModel.js';
import { HeroModel } from '../cinematics/worldEnd/solid/shapes/HeroModel.js';
import { PaintedBall } from '../cinematics/worldEnd/solid/shapes/PaintedBall.js';
import { Worldfall } from '../cinematics/worldEnd/solid/Worldfall.js';
import { DaggerPlayer } from '../entities/DaggerPlayer.js';
import { DaggerFigure } from '../entities/dagger/DaggerFigure.js';
import { LaidWeapon } from '../render/LaidWeapon.js';
import { LoadingScreen } from '../ui/LoadingScreen.js';

const PATHS = Object.values(STEPS);
const actorOf = (path) => {
  const actor = new DAGGER_CLASS.entity(DAGGER_CLASS, 0, 0);
  Object.assign(actor, { difficulty: 3, levelCap: 100, level: 90 });
  actor.setPath(path);
  return actor;
};
const idOf = (path) => ['dagger', ...path].join('-');
const context = Object.fromEntries(['save', 'restore', 'drawImage', 'translate', 'scale', 'fillRect'].map((name) => [name, () => {}]));
const watched = (owner, name, action) => {
  const seen = [];
  const real = owner[name];
  owner[name] = function spy(...values) {
    seen.push(this);
    return real.apply(this, values);
  };
  try {
    action();
  } finally {
    owner[name] = real;
  }
  return seen;
};
const isReal = (model, path) => {
  assert.equal(model.id, idOf(path));
  assert.ok(model.weapon instanceof DaggerModel, 'daggers in both hands');
  assert.ok(model.gear instanceof DaggerDress, 'the dress of the class');
};

test('Worldfall shows the real Assassin in 3D and in 2D at every step', async () => {
  const { state, boss, game } = await apexRoom({ version: 'solid' });
  const { beats } = SOLID;
  const { player } = state;
  for (const path of PATHS) {
    state.player = Object.assign(actorOf(path), { x: 300, y: 500 });
    const scene = new Worldfall(state, state.backstage.set.assets, boss.ultimate);
    isReal(state.backstage.set.stage.hero, path);
    for (let time = 0.1; time < beats.land; time += 0.61) {
      if (time >= beats.decide) scene.result = 'parry';
      scene.render(game.ctx, time);
    }
  }
  const flat = await apexRoom({ version: 'flat' });
  for (const path of PATHS) {
    flat.state.player = Object.assign(actorOf(path), { x: 300, y: 500 });
    const scene = new OnlyOneWorld(flat.state, flat.state.backstage.set.assets, flat.boss.ultimate);
    assert.equal(scene.hero.id, idOf(path));
    assert.ok(scene.hero.puppet instanceof DaggerPlayer);
    const drawn = watched(DaggerFigure.prototype, 'render', () => { for (let time = 0.1; time < 9; time += 0.7) scene.render(flat.game.ctx, time); });
    assert.ok(drawn.length > 0 && drawn.every(({ id }) => id === (path.at(-1) ?? 'base')));
  }
  state.player = player;
});

test('the trip to the next world and the ending show the real Assassin', () => {
  for (const path of PATHS) {
    const game = newRun('dagger', 5, 1);
    const { player } = game.run;
    player.setPath(path);
    game.changeState('Crossing', { player });
    const seen = watched(DaggerFigure.prototype, 'render', () => {
      run(game, 2);
      game.render();
    });
    assert.ok(seen.some(({ id }) => id === (path.at(-1) ?? 'base')), `the trip with ${path}`);
  }
  for (const path of PATHS) withGl(() => {
    const game = newRun('dagger', 5, 1);
    game.run.player.setPath(path);
    const set = new MorningSet();
    set.steps(game, game.run).forEach((step) => { for (let i = 0; i < 50 && step() === LoadingScreen.WAIT; i++); });
    assert.equal(set.trouble, null, set.trouble?.stack);
    const stage = (armed, morning) => new EndingStage({ classId: 'dagger', path, run: game.run, armed, morning, sound() {}, startSound() {}, stopSound() {} });
    const { view } = stage(true, set);
    for (let time = 0; time < 60; time += 6.3) view.render(context, time);
    isReal(view.solid?.hero ?? set.picture?.hero ?? set.solid.hero, path);
    assert.ok(stage(false, null).hero instanceof DaggerPlayer);
    set.free();
  });
});

test('both scenes of Master Pash show the real Assassin', () => solidly(() => {
  for (const path of PATHS.slice(1)) {
    const { scene, player } = staged({ classId: 'dagger', path });
    isReal(scene.view.picture.hero, path);
    assert.equal(scene.view.picture.hero.id, new Hero(player).id);
  }
}));

const standing = (path, pose = {}) => {
  graphics.make = () => null;
  const hero = new Hero(actorOf(path));
  const model = new HeroModel(fakeGl(), hero);
  return { hero, model, ready: (more) => model.ready({ at: [0, 0, 0], ...pose, ...more }) };
};
const distance = (a, b) => Vec.length(Vec.sub(a, b));

test('two daggers, one in each hand, and one chain from the one to the other', () => {
  for (const path of PATHS) {
    const { model, ready } = standing(path);
    for (const pose of [{}, { rise: 0 }, { guard: 1 }, { wind: 1.6, time: 3 }]) {
      ready(pose);
      const { weapon } = model;
      const { rise = 1, guard = 0 } = pose;
      const { hand, frame } = weapon.hold(rise, guard, 1, null, { time: 0 });
      const [right, left] = weapon.hands(hand, rise, guard, null);
      assert.ok(right.at[0] > left.at[0] + 0.3, `${path} ${JSON.stringify(pose)}: the hands are on their sides`);
      assert.ok(Array.from(frame).every(Number.isFinite));
      const { ends, blades } = weapon;
      assert.equal(blades.length, 2);
      assert.ok(distance(ends[0], right.at) < 0.6 && distance(ends[1], left.at) < 0.6, 'the chain hangs from both daggers');
      assert.ok(weapon.links.length >= 8);
      const gaps = weapon.links.slice(1).map((link, index) => distance(link, weapon.links[index]));
      assert.ok(Math.max(...gaps) < Math.min(...gaps) * 1.8 && Math.max(...gaps) < 0.42, `the links hold together: ${gaps.map((gap) => gap.toFixed(2))}`);
    }
    model.free();
  }
});

test('the shadow flame grows with the bar, leans with the wind and never points into the ground', () => {
  for (const path of PATHS) {
    const { model, ready } = standing(path);
    const { hair } = model.gear;
    const tips = (more) => {
      ready(more);
      return hair.tongues.map(({ at, way, size }) => Vec.add(at, way, size));
    };
    const calm = tips({ time: 1 });
    const windy = tips({ time: 1, wind: 1.6 });
    const middle = (list, axis) => list.reduce((sum, spot) => sum + spot[axis], 0) / list.length;
    assert.ok(middle(windy, 2) > middle(calm, 2) + 0.05, 'the wind blows it back');
    assert.ok(calm.every(([, y]) => y > 0.7), 'it rises like fire');
    model.gear.fill(1);
    assert.ok(middle(tips({ time: 1 }), 1) > middle(calm, 1) + 0.04, 'longer with a full bar');
    model.free();
  }
});

test('every pose of every step can be drawn in 3D, and the graphics card gets everything back', () => {
  for (const path of PATHS) {
    const gl = fakeGl();
    const hero = new Hero(actorOf(path));
    const model = new HeroModel(gl, hero);
    const program = { use: () => program, set: (values) => Object.entries(values).forEach(([name, value]) => assert.ok([value?.all ?? value].flat().every((entry) => typeof entry !== 'number' || Number.isFinite(entry)), name)) };
    for (const pose of [{ rise: 0 }, { rise: 1 }, { guard: 1 }, { guard: 0.5, wind: 1.7, time: 9 }, { armed: false, swing: 0.4 }, { facing: { forward: [0, -1, 0.1], up: [0, 0, -1] } }]) {
      model.ready({ at: [1, 0, 2], ...pose });
      model.render(program, { uKeyColor: [1, 1, 1], uFlat: 0 });
      model.cast(program);
      const parts = model.pieces.length;
      assert.ok(parts > 15 && parts < 70, `${parts} parts`);
    }
    model.free();
    assert.deepEqual([...gl.fake.living].filter(([, count]) => count !== 0), []);
    assert.ok(PaintedBall.paint(hero));
  }
});

test('the daggers can be laid down', () => {
  for (const path of PATHS) {
    const { player } = arena(path);
    const lines = [];
    const ctx = new Proxy({}, { get: (target, key) => target[key] ?? ((...values) => { lines.push([key, ...values]); }), set: (target, key, value) => { target[key] = value; lines.push([key, value]); return true; } });
    LaidWeapon.render(ctx, player, 300, 200);
    const { blade, chain } = DAGGER_FIGURES[path.at(-1) ?? 'base'];
    const colors = lines.filter(([name]) => name === 'fillStyle' || name === 'strokeStyle').map(([, color]) => color);
    assert.equal(colors.filter((color) => color === blade.steel).length, 2, 'both daggers');
    assert.ok(colors.filter((color) => color === chain.color).length > 5, 'and the chain between them');
    assert.ok(lines.flat().every((value) => typeof value !== 'number' || Number.isFinite(value)));
  }
});
