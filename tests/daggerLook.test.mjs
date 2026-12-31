import test from 'node:test';
import assert from 'node:assert/strict';
import { arena, clicks, dash, foe, guard, hold, openDomain, release, STEPS, strike, tap, wait } from './helpers/dagger.mjs';
import { run, seedRandom } from './helpers/headless.mjs';
import { CONFIG } from '../data/config.js';
import { CLASSES } from '../data/classes.js';
import { CLASS_LOOKS } from '../data/classLooks.js';
import { DAGGER_CLASS } from '../data/dagger/class.js';
import { DAGGER_ATTACK, DAGGER_FOLLOW } from '../data/dagger/combat.js';
import { DAGGER_FIGURES } from '../data/dagger/figure.js';
import { DAGGER_MOTION, DAGGER_POSES } from '../data/dagger/motion.js';
import { DaggerFigure } from '../entities/dagger/DaggerFigure.js';
import { DaggerIcon } from '../entities/dagger/DaggerIcon.js';
import { DaggerPose } from '../entities/dagger/DaggerPose.js';
import { ShadowHair } from '../entities/dagger/ShadowHair.js';
import { BoltArt } from '../effects/dagger/BoltArt.js';
import { Comfort } from '../systems/Comfort.js';

const FIGURES = [null, 'shadowbound', 'stormbound', 'umbra'];
const OPAQUE = { globalAlpha: 1, lineWidth: 1 };

const pen = () => {
  const state = { ...OPAQUE };
  const calls = [];
  const sound = (values) => values.every((value) => typeof value !== 'number' || Number.isFinite(value));
  return new Proxy({}, {
    get: (target, key) => {
      if (key === 'calls') return calls;
      if (key in state) return state[key];
      if (String(key).startsWith('create')) return () => ({ addColorStop() {} });
      return (...values) => {
        assert.ok(sound(values), `${String(key)}(${values.join(', ')})`);
        calls.push([key, ...values]);
      };
    },
    set: (target, key, value) => {
      assert.ok(sound([value]), `${String(key)} = ${value}`);
      state[key] = value;
      calls.push([key, value]);
      return true;
    },
  });
};

const drawn = (bolt) => {
  const ctx = pen();
  BoltArt.render(ctx, bolt);
  return ctx.calls.filter(([name]) => name === 'moveTo' || name === 'lineTo');
};

test('no two classes share a body color', () => {
  const steps = [DAGGER_CLASS.color, ...['shadowbound', 'stormbound', 'umbra'].map((id) => CLASS_LOOKS[id]?.color)];
  assert.deepEqual(steps, ['#43506e', '#28345c', '#1c2c66', '#080d20']);
  const all = [...CLASSES.map(({ color }) => color), ...Object.values(CLASS_LOOKS).map(({ color }) => color)];
  assert.equal(new Set(all).size, all.length);
});

test('a bolt keeps its shape and is gone after 0.3s', () => {
  const bolt = BoltArt.strike({ x: 10, y: 20 }, { x: 140, y: 60 }, { seed: 5, size: 2 });
  const points = JSON.stringify(bolt.points);
  assert.deepEqual([bolt.points[0], bolt.points.at(-1)], [{ x: 10, y: 20 }, { x: 140, y: 60 }]);
  BoltArt.pass(bolt, 0.05);
  const early = drawn(bolt);
  BoltArt.pass(bolt, 0.2);
  assert.equal(JSON.stringify(bolt.points), points);
  assert.ok(early.length > 0 && !BoltArt.gone(bolt));
  assert.deepEqual(drawn(bolt), early);
  BoltArt.pass(bolt, 0.05);
  assert.ok(BoltArt.gone(bolt));
  assert.deepEqual(drawn(bolt), []);
  assert.notEqual(JSON.stringify(BoltArt.strike({ x: 10, y: 20 }, { x: 140, y: 60 }, { seed: 6, size: 2 }).points), points);
});

const idle = (path, seconds = 60, reduceFlashes = false) => {
  const setup = arena(path, { current: 1 });
  Comfort.reduceFlashes = reduceFlashes;
  const known = new Set();
  const starts = [];
  for (let tick = 0; tick < seconds * 60; tick++) {
    wait(setup, 1 / 60);
    const fresh = setup.player.body.bolts.filter((bolt) => !known.has(bolt));
    fresh.forEach((bolt) => known.add(bolt));
    assert.ok(fresh.length <= 1, 'never two in the same moment');
    if (fresh.length > 0) starts.push(tick / 60);
  }
  return starts;
};
const moments = (starts) => starts.filter((at, index) => index === 0 || at - starts[index - 1] > 0.5);

test('standing still, one bolt about every 5s as Assassin and every 3s as Umbra', () => {
  const first = idle(STEPS.assassin);
  const last = idle(STEPS.umbra);
  assert.ok(first.length >= 10 && first.length <= 14, `${first.length}`);
  assert.equal(moments(first).length, first.length, 'the Assassin never gets two in a row');
  assert.ok(moments(last).length >= 17 && moments(last).length <= 23, `${moments(last).length}`);
  assert.ok(last.length > moments(last).length, 'Umbra sometimes gets two in a row');
  assert.deepEqual(idle(STEPS.umbra, 12, true), []);
  Comfort.reduceFlashes = false;
});

test('no wings outside the ultimates', () => {
  for (const path of [STEPS.stormbound, STEPS.umbra]) {
    const setup = arena(path, { current: 1 });
    foe(setup, 100);
    clicks(setup, 6);
    hold(setup);
    wait(setup, 1);
    release(setup);
    wait(setup, 1);
    assert.equal(setup.player.body.open, 0);
  }
  const setup = arena(STEPS.umbra);
  foe(setup, 100);
  assert.ok(openDomain(setup));
  wait(setup, 0.6);
  assert.ok(setup.player.body.open > 0.9);
  wait(setup, 8);
  assert.equal(setup.player.domain, null);
  assert.equal(setup.player.body.open, 0);
});

test('every pose draws at every step without an error', () => {
  const body = { x: 40, y: -20, radius: CONFIG.player.radius };
  for (const id of FIGURES) {
    const figure = new DaggerFigure();
    figure.wear(id);
    const moments = [
      ...Object.keys(DAGGER_POSES).map((name) => DaggerPose.named(name)),
      ...Object.entries(DAGGER_MOTION).flatMap(([name, { length }]) => Array.from({ length: 6 }, (_, index) => DaggerPose.at(name, (length * index) / 5))),
    ];
    moments.forEach((pose, index) => {
      for (const facing of [0, 2.4, -1.9]) {
        const shown = { ...pose, look: index % 2 ? 0.8 : -0.8, pace: (index % 3) / 2 };
        figure.update(1 / 60, body, shown, facing, index / 7, { x: 12, y: -8 });
        for (const options of [{}, { flash: '#ffffff' }, { unarmed: true }, { share: 1, open: 1 }]) figure.render(pen(), body, shown, facing, { time: index / 7, share: index / moments.length, ...options });
        figure.renderShade(pen(), body, shown, facing, { time: index / 7, opacity: 0.4 });
      }
    });
    DaggerIcon.render(pen(), id, { x: 30, y: 30, radius: 11, time: 2, angle: 1.35 });
  }
  assert.deepEqual(Object.keys(DAGGER_FIGURES), ['base', 'shadowbound', 'stormbound', 'umbra']);
});

test('the hair is longer and brighter with a full bar, and streams against the way', () => {
  for (const id of ['base', 'shadowbound', 'stormbound', 'umbra']) {
    const { hair } = DAGGER_FIGURES[id];
    const look = (options) => {
      const ctx = pen();
      new ShadowHair(hair).render(ctx, { share: 0, clock: 1, wind: { x: 0, y: 0 }, ...options });
      const points = ctx.calls.filter(([name]) => name === 'quadraticCurveTo' || name === 'lineTo');
      return { far: Math.min(...points.map(([, x]) => x)), side: Math.max(...points.map(([, , y]) => y)), colors: ctx.calls.filter(([name]) => name === 'fillStyle').map(([, color]) => color) };
    };
    const empty = look({});
    const full = look({ share: 1 });
    assert.ok(full.far < empty.far * 1.25, `${id}: ${empty.far} ${full.far}`);
    assert.ok(full.colors.includes(hair.full) && !empty.colors.includes(hair.full), id);
    assert.ok(look({ wind: { x: 0, y: 1 } }).side > empty.side + 4, id);
  }
});

test('every strike winds up, lands together with its damage and settles', () => {
  const hits = Object.fromEntries(DAGGER_ATTACK.cuts.map(({ id, hits: [first] }) => [id, first]));
  for (const id of ['throw', 'backstab', 'reel']) hits[id] = DAGGER_FOLLOW[id].hit;
  for (const [id, hit] of Object.entries(hits)) {
    const { keys, length, hit: lands } = DAGGER_MOTION[id];
    assert.equal(lands, hit, id);
    assert.ok(keys.some(([at]) => at < hit) && keys.some(([at]) => at === hit), id);
    assert.ok(length >= hit + 0.15 && keys.at(-1)[0] === length, id);
    const tip = (time) => {
      const pose = DaggerPose.at(id, time);
      return ['right', 'left'].map((side) => ({ x: pose[`${side}X`] + Math.cos(pose[`${side}Blade`]) * 33, y: pose[`${side}Y`] + Math.sin(pose[`${side}Blade`]) * 33 }));
    };
    const windUp = Math.max(...keys.filter(([at]) => at < hit).map(([at]) => at));
    const travel = Math.max(...tip(windUp).map(({ x, y }, index) => Math.hypot(x - tip(hit)[index].x, y - tip(hit)[index].y)));
    assert.ok(travel > 25, `${id}: a blade travels ${travel.toFixed(0)}px into the hit`);
  }
});

test('every move shows its own pose', () => {
  const setup = arena(STEPS.stormbound, { current: 1 });
  const { player, game } = setup;
  const enemy = foe(setup, 100);
  const { motion } = player.body;
  const seen = [];
  for (let click = 0; click < 4; click++) {
    tap(setup);
    wait(setup, 2 / 60);
    seen.push(motion.action?.id);
    wait(setup, 0.34);
  }
  assert.deepEqual(seen, ['rush', 'left', 'right', 'behind']);
  wait(setup, 1);
  dash(setup);
  wait(setup, 2 / 60);
  assert.equal(motion.action?.id, 'dash');
  wait(setup, 1.5);
  hold(setup);
  wait(setup, 0.5);
  assert.equal(motion.idle, 'charge');
  wait(setup, 1.4);
  release(setup);
  wait(setup, 0.6);
  assert.equal(motion.action?.id, 'land');
  wait(setup, 1);
  guard(setup);
  wait(setup, 2 / 60);
  assert.ok(motion.idle === 'guard' || motion.action?.id === 'guard');
  wait(setup, 2);
  strike(setup, enemy, 'gold');
  wait(setup, 0.02);
  player.spared = false;
  const hurt = [];
  for (let tick = 0; tick < 120; tick++) {
    wait(setup, 1 / 60);
    hurt.push(motion.action?.id);
  }
  assert.ok(player.hp === player.maxHp || hurt.includes('hurt'), 'a hit that costs HP is seen');
  player.hp = 0;
  assert.equal(player.body.shown(game.clock).fall, 1, 'the flame goes out and the blades hang down');
});

const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

test('the chain and the scarf follow late and come to rest', () => {
  const setup = arena(STEPS.umbra);
  const { player } = setup;
  wait(setup, 1);
  const { chain, scarf } = player.body.figure;
  const off = () => ({ chain: gap(chain.pointAt(0.5), player), scarf: gap(scarf.points.at(-1), player) });
  const rest = off();
  player.x += 90;
  player.body.follow(1 / 60, setup.game.clock);
  const late = off();
  assert.ok(late.scarf > rest.scarf + 20 || late.chain > rest.chain + 8, JSON.stringify([rest, late]));
  wait(setup, 1.5);
  const again = off();
  assert.ok(Math.abs(again.chain - rest.chain) < 6 && Math.abs(again.scarf - rest.scarf) < 14, JSON.stringify([rest, again]));
});

for (const [look, path] of Object.entries(STEPS)) {
  test(`every tick of a wild fight can be drawn as ${look}, and the body stays in one piece`, () => {
    const setup = arena(path, { minors: path.length > 1 ? 4 : 0, seed: 41 + path.length, current: 1 });
    const { game, player, state } = setup;
    seedRandom(90 + path.length);
    const random = () => Math.random();
    foe(setup, 120, 0, { stays: false });
    foe(setup, -160, 60, { tier: 'legend', stays: false });
    const moves = [
      () => tap(setup), () => tap(setup), () => tap(setup), () => hold(setup), () => release(setup), () => dash(setup), () => guard(setup),
      () => game.input.pressed.push({ code: 'KeyE', time: game.clock }),
      () => game.input.pressed.push({ code: 'KeyQ', time: game.clock }),
      () => strike(setup, state.enemies[0], ['normal', 'red', 'gold', 'blue'][Math.floor(random() * 4)]),
      () => Object.assign(game.input.mouse, { x: 1280 * random(), y: 720 * random() }),
      () => player.current.set(random()),
      () => { if (player.ultimate) Object.assign(player.ultimate, { charge: 1, readyAt: -Infinity }); },
    ];
    for (let turn = 0; turn < 110; turn++) {
      moves[Math.floor(random() * moves.length)]();
      for (let tick = 0; tick < 4; tick++) {
        run(game, 1 / 60);
        game.render();
        const { body } = player;
        const numbers = [player.x, player.y, body.facing, ...Object.values(body.shown(game.clock)), body.flame, body.open];
        const cloth = JSON.stringify([body.figure.chain.points, body.figure.scarf.points]);
        assert.ok(numbers.every(Number.isFinite) && !cloth.includes('null'), `turn ${turn}`);
        const reach = Math.max(...body.figure.scarf.points.map((point) => gap(point, player)));
        assert.ok(reach < 420, `turn ${turn}: the scarf is ${reach.toFixed(0)}px away`);
      }
      player.hp = player.maxHp;
    }
    release(setup);
    wait(setup, 2);
    assert.ok(player.alive && state.enemies.length === 2);
  });
}
