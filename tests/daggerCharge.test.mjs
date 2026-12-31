import test from 'node:test';
import assert from 'node:assert/strict';
import { arena, foe, hold, lost, near, openDomain, release, STEPS, wait, run } from './helpers/dagger.mjs';
import { recorder } from './helpers/recorder.mjs';
import { CONFIG } from '../data/config.js';
import { DAGGER_HEAVY } from '../data/dagger/combat.js';
import { DAGGER_HEAVY_ART } from '../data/dagger/effects.js';

import { Comfort } from '../systems/Comfort.js';

const { phases } = DAGGER_HEAVY;
const { climb, ring } = DAGGER_HEAVY_ART;
const { echo } = arena(STEPS.shadowbound).player.passive.settings;

const charging = (path = STEPS.umbra) => {
  const setup = arena(path, { current: 1 });
  hold(setup);
  return setup;
};
const until = (setup, seconds) => {
  while (setup.player.heavy.elapsed(setup.game.clock) < seconds) wait(setup, 1 / 60);
};
const ringOf = ({ player }) => player.heavyVisual.ring;

test('one bolt climbs each dagger at the first step, two at the second, and none in between', () => {
  const setup = charging();
  const { body } = setup.player;
  until(setup, phases[1].time - 0.05);
  assert.equal(body.climbing.length, 0);
  until(setup, phases[1].time + 0.02);
  const first = body.climbing;
  assert.equal(first.filter(({ side }) => side === 'right').length, climb.count[1] * climb.parts);
  assert.equal(first.length, climb.count[1] * climb.parts * 2);
  until(setup, phases[2].time - 0.02);
  assert.equal(body.climbing.length, 0, 'the first bolts are gone before the next step');
  until(setup, phases[2].time + 0.02);
  assert.equal(body.climbing.length, climb.count[2] * climb.parts * 2);
  assert.ok(climb.count[1] === 1 && climb.count[2] === 2);
});

test('a ring runs over the ground only at the third step, from where the player stands', () => {
  const setup = charging();
  until(setup, phases[3].time - 0.03);
  assert.equal(ringOf(setup), null);
  until(setup, phases[3].time + 0.02);
  const { x, y } = setup.player;
  assert.ok(near(ringOf(setup).x, x, 2) && near(ringOf(setup).y, y, 2));
  assert.ok(setup.player.body.flare > 0.6, 'the hair does not flare');
  const early = ringOf(setup).radius;
  wait(setup, 0.12);
  assert.ok(ringOf(setup).radius > early);
  wait(setup, ring.duration + ring.fade);
  assert.equal(ringOf(setup), null);
  assert.ok(setup.player.body.flare < 0.2);
});

test('two links never make a ring, and each step shakes a little more', () => {
  const setup = arena(STEPS.umbra, { current: 0.7 });
  const shakes = [];
  setup.state.camera.shake = ({ magnitude }) => shakes.push(magnitude);
  hold(setup);
  wait(setup, 1.4);
  assert.equal(ringOf(setup), null);
  assert.deepEqual(shakes, [1, 2].map((phase) => phases[phase].jolt.magnitude));
  assert.ok(phases[3].jolt.magnitude > phases[2].jolt.magnitude && phases[2].jolt.magnitude > phases[1].jolt.magnitude);
});

test('the ring is softer with Reduced Flashes', () => {
  const setup = charging();
  until(setup, phases[3].time + 0.05);
  const strongest = () => {
    const ctx = recorder();
    const seen = [];
    const watched = new Proxy(ctx, { set: (target, key, value) => { if (key === 'globalAlpha') seen.push(value); target[key] = value; return true; }, get: (target, key) => target[key] });
    setup.player.heavyVisual.renderRing(watched, setup.player);
    return Math.max(...seen);
  };
  const full = strongest();
  Comfort.reduceFlashes = true;
  const soft = strongest();
  Comfort.reduceFlashes = false;
  assert.ok(soft < full, `${soft} ${full}`);
});

const doubled = (minors = 0, path = STEPS.shadowbound) => {
  const setup = arena(path, { minors, current: 1, shadows: false });
  const { player, game, state } = setup;
  const enemy = foe(setup, 120);
  player.passive.settings.share = 0;
  return { ...setup, enemy, send: () => player.passive.send(game.clock, state, { force: true }) };
};
const black = (setup) => {
  setup.player.current.set(1);
  hold(setup);
  wait(setup, phases[3].time + 0.06);
  release(setup);
  wait(setup, 1.6);
};
const answered = ({ player, game }) => {
  for (let left = 240; player.passive.answers.length > 0 && left > 0; left--) run(game, 1 / 60);
};
const dealt = (setup, act) => {
  const before = lost(setup, setup.enemy);
  act();
  return lost(setup, setup.enemy) - before;
};

test('a double answers Black Bolt with a weaker one, and two doubles with two', () => {
  const alone = doubled();
  const plain = dealt(alone, () => black(alone));
  for (const [minors, count] of [[0, 1], [1, 2]]) {
    const setup = doubled(minors);
    setup.send();
    const damage = dealt(setup, () => black(setup));
    assert.ok(near(damage / plain, 1 + echo.share * count, 0.02), `${count}: ${damage / plain}`);
  }
});

test('others in the way of the answer take less than the target', () => {
  const setup = doubled();
  setup.send();
  wait(setup, 0.3);
  const [clone] = setup.player.passive.clones;
  Object.assign(clone, { x: setup.enemy.x, y: setup.enemy.y + 160 });
  const other = foe(setup, 120, { y: setup.enemy.y + 80 });
  Object.assign(other, { x: setup.enemy.x, y: setup.enemy.y + 80 });
  const before = [setup.enemy, other].map((enemy) => lost(setup, enemy));
  setup.player.passive.answer(setup.enemy, phases[3].multiplier, setup.game.clock);
  answered(setup);
  const [main, side] = [setup.enemy, other].map((enemy, index) => lost(setup, enemy) - before[index]);
  assert.ok(main > 0 && side > 0, `${main} ${side}`);
  assert.ok(near(side / main, echo.others, 0.03), `${side / main}`);
  assert.ok(echo.others < 0.5);
});

test('only Black Bolt is answered, and never inside Nowhere to Run', () => {
  const setup = doubled(0, STEPS.umbra);
  const answers = [];
  const { passive } = setup.player;
  const answer = passive.answer.bind(passive);
  passive.answer = (...given) => { answers.push(given); return answer(...given); };
  setup.send();
  for (const links of [1, 2]) {
    setup.player.current.set(links / 3);
    hold(setup);
    wait(setup, phases[links].time + 0.05);
    release(setup);
    wait(setup, 0.7);
  }
  assert.equal(answers.length, 0);
  openDomain(setup);
  setup.send();
  black(setup);
  assert.equal(passive.answers.length, 0);
  assert.equal(answers.length, 0);
});

test('an answer to an enemy that fell or is too far away does nothing', () => {
  const setup = doubled();
  setup.send();
  const { passive } = setup.player;
  passive.answer(setup.enemy, 3.4, setup.game.clock);
  setup.enemy.alive = false;
  answered(setup);
  assert.equal(passive.answers.length, 0);
  assert.ok(CONFIG.loop.timeEpsilon > 0);
});

const answering = (minors = 0) => {
  const setup = doubled(minors);
  const { player, game, state } = setup;
  setup.send();
  wait(setup, 0.5);
  const seen = { sounds: [], zooms: [] };
  game.audio.play = (name) => { seen.sounds.push([name, game.clock]); };
  const punch = state.camera.zoomPunch.bind(state.camera);
  state.camera.zoomPunch = (profile, at) => { seen.zooms.push([profile, at, game.clock]); punch(profile, at); };
  setup.player.current.set(1);
  hold(setup);
  wait(setup, phases[3].time + 0.06);
  release(setup);
  for (let left = 200; player.passive.answers.length === 0 && left > 0; left--) run(game, 1 / 60);
  return { ...setup, seen, struckAt: game.clock };
};

test('0.2s after Black Bolt the camera goes to the double, the game holds its breath, and then it strikes', () => {
  assert.ok(near(echo.after, 0.2));
  const setup = answering();
  const { game, player, enemy, seen, struckAt } = setup;
  const [clone] = player.passive.clones;
  let stood = 0;
  let last = game.clock;
  let hurtAt = null;
  let from = null;
  const before = lost(setup, enemy);
  for (let left = 200; player.passive.answers.length > 0 && left > 0; left--) {
    run(game, 1 / 60);
    if (player.passive.staring && game.clock === last) stood += 1 / 60;
    if (player.passive.staring) from ??= { x: clone.x, y: clone.y };
    if (hurtAt === null && lost(setup, enemy) - before > 0.1) hurtAt = game.clock;
    last = game.clock;
  }
  const close = seen.zooms.find(([, at, clock]) => at && clock >= struckAt + echo.after - 0.02);
  assert.ok(close, 'no close-up');
  assert.ok(near(close[2] - struckAt, echo.after, 0.04), `${close[2] - struckAt}`);
  assert.ok(from && Math.hypot(close[1].x - from.x, close[1].y - from.y) < player.radius * 2, 'it looks at the double');
  assert.ok(near(stood, echo.eye.freeze, 0.05), `${stood}`);
  assert.ok(near(hurtAt - struckAt, echo.after + echo.travel, 0.05), `${hurtAt - struckAt}`);
  for (const name of [echo.eye.sound, echo.sound]) assert.equal(seen.sounds.filter(([sound]) => sound === name).length, 1, name);
});

test('every double dashes through the enemy and ends on the other side', () => {
  for (const minors of [0, 1]) {
    const setup = answering(minors);
    const { game, player, enemy } = setup;
    const { clones } = player.passive;
    assert.equal(clones.length, minors + 1);
    let from = null;
    const between = new Set();
    let widest = Infinity;
    for (let left = 200; player.passive.answers.length > 0 && left > 0; left--) {
      run(game, 1 / 60);
      if (player.passive.staring) from = clones.map(({ x, y }) => ({ x, y }));
      if (clones[0].crossing) between.add(clones[0].x);
    }
    assert.ok(between.size >= 4, 'the dash can be seen');
    clones.forEach((clone, index) => {
      const turn = Math.abs(Math.atan2(clone.y - enemy.y, clone.x - enemy.x) - Math.atan2(from[index].y - enemy.y, from[index].x - enemy.x));
      assert.ok(Math.min(turn, Math.PI * 2 - turn) > Math.PI * 0.75, `${index}: ${turn}`);
      widest = Math.min(widest, Math.hypot(clone.x - from[index].x, clone.y - from[index].y));
    });
    assert.ok(widest > (enemy.radius + player.radius) * 2 + 80, `the dash is only ${widest} px`);
  }
});

test('nothing can hurt the player until a moment after the doubles struck, and then everything can', () => {
  const { game, player } = answering(1);
  for (let left = 200; player.passive.answers.length > 0 && left > 0; left--) {
    assert.ok(player.isInvincible(game.clock));
    run(game, 1 / 60);
  }
  assert.ok(player.isInvincible(game.clock));
  run(game, echo.safe + 0.3);
  assert.ok(!player.isInvincible(game.clock));
});

test('a double whose time is over still finishes its answer', () => {
  const setup = answering();
  const { player, game, enemy } = setup;
  player.passive.until = game.clock + 0.05;
  const before = lost(setup, enemy);
  answered(setup);
  assert.ok(lost(setup, enemy) > before);
  run(game, 0.3);
  assert.equal(player.passive.clones.length, 0);
});

test('without a double, or when the enemy is gone, there is no close-up and no pause', () => {
  const setup = answering();
  setup.enemy.alive = false;
  const count = setup.seen.zooms.length;
  run(setup.game, 0.6);
  assert.equal(setup.player.passive.answers.length, 0);
  assert.equal(setup.seen.zooms.length, count);
  assert.ok(!setup.player.passive.staring);
});
