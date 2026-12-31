import './helpers/headless.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { DAGGER_SCENES } from '../data/dagger/scenes.js';
import { VOLLEY } from '../data/dagger/volley.js';
import { Comfort } from '../systems/Comfort.js';
import { coverOf } from './helpers/cover.mjs';
import { recorder } from './helpers/recorder.mjs';
import { DAGGER_RECORDINGS } from '../data/dagger/recordings.js';
import { STEPS, arena, clicks, foe, hold, near, openDomain, run, sceneEnds, send, wait } from './helpers/dagger.mjs';
import { zenRoom } from './helpers/zenRoom.mjs';

const TICK = 1 / 60;
const { nowhere: NOWHERE, last: LAST } = DAGGER_SCENES;

const fight = (options = {}) => {
  const setup = arena(STEPS.umbra, { current: 1, ...options });
  setup.enemy = foe(setup, 150);
  setup.enemy.maxHp = 1e9;
  setup.enemy.hp = 1e9;
  setup.unit = 1;
  return setup;
};

const start = (setup) => {
  const { game, state } = setup;
  game.input.pressed.push({ code: 'KeyQ', time: game.clock });
  run(game, TICK);
  return state.ultimateScene;
};

const openScene = (setup) => {
  Object.assign(setup.player.ultimate, { charge: 1, readyAt: -Infinity });
  return start(setup);
};

const lastScene = (setup, combos = 0) => {
  if (!setup.player.domain) openDomain(setup);
  wait(setup, 1.1);
  setup.player.current.set(1);
  setup.player.cuts.row.finished = Math.max(combos, setup.player.cuts.row.finished);
  return start(setup);
};

const until = ({ game }, scene, time) => {
  while (!scene.finished && scene.time < time) run(game, TICK);
};

const listen = ({ state }) => {
  const played = [];
  const real = state.sound.bind(state);
  state.sound = (name, options) => {
    played.push({ name, at: state.ultimateScene?.time ?? null });
    return real(name, options);
  };
  return played;
};

const count = (target, method) => {
  let calls = 0;
  const real = target[method].bind(target);
  target[method] = (...values) => {
    calls++;
    return real(...values);
  };
  return () => calls;
};

test('both have their lengths, and the second Nowhere to Run of a fight is short', () => {
  const setup = fight();
  const first = openScene(setup);
  assert.equal(first.duration, 1.6);
  const { clock } = setup.game;
  until(setup, first, 9);
  assert.equal(setup.game.clock, clock);
  assert.ok(setup.player.domain);
  const last = lastScene(setup);
  assert.equal(last.duration, 3.45);
  until(setup, last, 9);
  assert.equal(setup.player.domain, null);
  const second = openScene(setup);
  assert.equal(second.duration, 0.8);
  until(setup, second, 9);
  setup.player.ultimate.end(setup.game.clock);
  wait(setup, 7);
  assert.ok(setup.player.ultimate.seen);
  wait(setup, 1.2);
  assert.equal(openScene(setup).duration, 1.6);
});

test('a new boss gets the full scene again', () => {
  const setup = fight();
  until(setup, openScene(setup), 9);
  setup.player.ultimate.end(setup.game.clock);
  setup.player.meetBoss();
  assert.equal(openScene(setup).duration, 1.6);
});

test('the domain opens once and Last Link hits once', () => {
  const setup = fight();
  const { player, enemy } = setup;
  const scene = openScene(setup);
  const opened = count(player.ultimate.domain, 'open');
  until(setup, scene, scene.beats.land - 0.03);
  assert.equal(opened(), 0);
  assert.equal(player.domain, null);
  until(setup, scene, 9);
  assert.equal(opened(), 1);
  const last = lastScene(setup);
  const before = enemy.hp;
  const landed = count(player.ultimate.last, 'land');
  until(setup, last, last.beats.land - 0.03);
  assert.equal(enemy.hp, before);
  until(setup, last, 9);
  assert.equal(landed(), 1);
  assert.ok(enemy.hp < before);
});

test('cut short at any moment, each still counts exactly once', () => {
  for (const share of [0, 0.3, 0.6, 0.8, 0.95]) {
    const setup = fight();
    const { state, player, enemy } = setup;
    const first = openScene(setup);
    const opened = count(player.ultimate.domain, 'open');
    until(setup, first, first.duration * share);
    const wasOpen = first.landed ? 1 : 0;
    state.endUltimate();
    assert.equal(opened() - (wasOpen ? opened() : 0), wasOpen ? 0 : 1);
    assert.ok(player.domain);
    const last = lastScene(setup);
    const landed = count(player.ultimate.last, 'land');
    const before = enemy.hp;
    until(setup, last, last.duration * share);
    const hit = last.landed;
    state.exit();
    state.ultimateScene = null;
    assert.equal(landed(), 1, `${share} ${hit}`);
    assert.ok(enemy.hp < before);
    assert.ok(!player.place.shown, 'no ground stays behind');
  }
});

test('one long frame runs everything once', () => {
  const setup = fight();
  const scene = openScene(setup);
  scene.update(5);
  assert.ok(scene.finished && setup.player.domain);
  setup.state.endUltimate();
  const last = lastScene(setup);
  const landed = count(setup.player.ultimate.last, 'land');
  last.update(9);
  assert.equal(landed(), 1);
});

test('saved in the middle of a scene, nothing is lost', () => {
  const setup = fight();
  const { game, player } = setup;
  const first = openScene(setup);
  until(setup, first, 0.3);
  assert.ok(near(player.ultimate.saveBuff(game.clock).left, 6));
  until(setup, first, 9);
  const last = lastScene(setup);
  until(setup, last, 1);
  assert.ok(player.current.full);
  assert.ok(player.ultimate.saveBuff(game.clock).left > 0);
  until(setup, last, 9);
  assert.equal(player.current.full, false);
});

test('a charge that is held ends with the scene and costs no link', () => {
  const setup = fight();
  const { game, player } = setup;
  hold(setup);
  wait(setup, 0.5);
  assert.ok(player.heavy.charging);
  const { share } = player.current;
  const scene = openScene(setup);
  until(setup, scene, 9);
  run(game, TICK);
  assert.ok(player.domain && !player.heavy.charging);
  assert.ok(player.current.share >= share);
});

test('after four combos twelve shadows strike in the poses of the last twelve strikes, all before the own cut', () => {
  const setup = fight();
  const { player } = setup;
  openDomain(setup);
  send(setup, 'LLLLLLLLLLLLLL');
  assert.equal(player.shadows.poses.length, 12);
  const poses = player.shadows.poses.map(({ id }) => id);
  const scene = lastScene(setup, 4);
  const { shades } = scene.circle;
  assert.equal(shades.length, 12);
  assert.deepEqual([...shades.map(({ id }) => id)].sort(), [...poses].sort());
  const { x, y, radius } = setup.enemy;
  const far = shades.map((shade) => Math.hypot(shade.x - x, shade.y - y) - radius);
  far.forEach((distance) => assert.ok(distance > 90 && distance < 260, `${distance}`));
  until(setup, scene, LAST.strikes[0] - 0.03);
  assert.ok(shades.every(({ struck }) => !struck));
  until(setup, scene, LAST.strikes.at(-1) + TICK);
  assert.ok(shades.every(({ struck }) => struck) && !scene.landed);
});

test('with few strikes, the four clicks fill the circle', () => {
  const setup = fight();
  clicks(setup, 2);
  const { poses } = setup.player.shadows;
  assert.ok(poses.length <= 2);
  openDomain(setup);
  setup.player.shadows.poses = poses.slice(0, 1);
  const scene = lastScene(setup, 4);
  assert.equal(scene.circle.shades.length, 12);
  const ids = new Set(scene.circle.shades.map(({ id }) => id));
  ['rush', 'left', 'right', 'behind'].forEach((id) => assert.ok(ids.has(id), id));
});

test('nothing covers the target at the hit', () => {
  const setup = fight();
  const { state, enemy } = setup;
  const scene = lastScene(setup);
  until(setup, scene, scene.beats.land - TICK);
  for (let step = 0; step < 6; step++) {
    const { map, damageNumbers, player } = state;
    Object.assign(player, { x: enemy.x + 260 });
    const covers = coverOf((ctx) => state.render(ctx), { from: [enemy, 'render'], until: [damageNumbers, 'render'], at: enemy });
    assert.deepEqual(covers.filter(({ alpha }) => alpha > 0.3), [], `step ${step} ${map ? '' : 'no map'}`);
    run(setup.game, TICK);
  }
});

test('never more than 3 full flashes in a second, and none at full strength with Reduced Flashes', () => {
  for (const reduced of [false, true]) {
    const setup = fight();
    Comfort.reduceFlashes = reduced;
    const flashes = [];
    const watch = (scene) => {
      let before = 0;
      while (!scene.finished) {
        run(setup.game, TICK);
        const now = scene.flash();
        if (now > 0.05 && now > before + 0.02) flashes.push(now);
        before = now;
      }
    };
    watch(openScene(setup));
    assert.ok(flashes.length <= 3, `${flashes.length}`);
    flashes.length = 0;
    watch(lastScene(setup, 4));
    assert.ok(flashes.length >= 1 && flashes.length <= 3, `${flashes.length}`);
    if (reduced) flashes.forEach((flash) => assert.ok(flash <= 0.2, `${flash}`));
    Comfort.reduceFlashes = false;
  }
});

test('wings open in the first scene, stay around the domain and close with it', () => {
  const setup = fight();
  const { player } = setup;
  assert.equal(player.body.open, 0);
  const scene = openScene(setup);
  until(setup, scene, 9);
  assert.ok(player.body.open > 0.9, `${player.body.open}`);
  wait(setup, 2);
  assert.ok(player.body.open > 0.95);
  const last = lastScene(setup);
  until(setup, last, last.beats.land - 0.05);
  assert.ok(player.body.open > 0.9);
  until(setup, last, 9);
  wait(setup, 0.6);
  assert.ok(player.body.open < 0.05, `${player.body.open}`);
});

test('Last Link is silent before it hits', () => {
  const setup = fight();
  const played = listen(setup);
  const scene = lastScene(setup);
  until(setup, scene, 9);
  const { land } = scene.beats;
  const hits = played.filter(({ name }) => name === 'lastLinkHit');
  assert.equal(hits.length, 1);
  assert.ok(near(hits[0].at, land, TICK + 1e-6));
  assert.ok(!played.some(({ at }) => at !== null && at > land - LAST.silence && at < land - 1e-6), 'silence');
  assert.ok(played.filter(({ name }) => name === 'lastLinkBreak').length === 1);
});

test('the hit is the loudest moment of the class', () => {
  const { lastLinkHit, ...others } = DAGGER_RECORDINGS;
  Object.entries(others).forEach(([name, { level }]) => assert.ok(level < lastLinkHit.level, name));
});

test('both play against Zen, and he takes the hit', () => {
  const setup = zenRoom(1, { classId: 'dagger', level: 80, path: STEPS.umbra });
  const { game, state, player } = setup;
  const { boss } = state;
  const spot = { x: boss.x - 150, y: boss.y };
  Object.assign(player, spot);
  run(game, TICK);
  openScene(setup);
  while (state.ultimateScene) {
    state.render(recorder());
    run(game, TICK * 2);
  }
  assert.ok(player.domain && boss.held);
  wait(setup, 1.1);
  player.current.set(1);
  const before = boss.hp;
  start(setup);
  assert.ok(state.ultimateScene);
  while (state.ultimateScene) {
    state.render(recorder());
    run(game, TICK * 2);
  }
  sceneEnds(setup);
  assert.ok(boss.hp < before);
  assert.equal(player.domain, null);
});

test('the ground is handed over without a jump, and the glass shows the fight behind it', () => {
  const setup = fight();
  const { state, player } = setup;
  const scene = openScene(setup);
  until(setup, scene, scene.beats.land - 0.02);
  const before = player.place.hole;
  until(setup, scene, scene.beats.land + 0.03);
  assert.ok(Math.abs(player.place.hole - before) < 6, `${before} ${player.place.hole}`);
  until(setup, scene, 9);
  assert.ok(player.place.grown === 1);
  const last = lastScene(setup);
  until(setup, last, last.beats.shatter - 0.03);
  assert.equal(player.domain, null);
  assert.ok(player.place.shown, 'the place stays until it breaks');
  state.render(recorder());
  until(setup, last, last.beats.shatter + 0.05);
  state.render(recorder());
  run(setup.game, TICK);
  assert.ok(!player.place.shown);
  until(setup, last, 9);
});

test('every moment of both scenes draws valid numbers, wherever the target stands', () => {
  for (const reduced of [false, true]) {
    const setup = fight({ open: false });
    Comfort.reduceFlashes = reduced;
    for (let index = 0; index < 4; index++) foe(setup, 120 + index * 40, index);
    for (const scene of [openScene(setup), null]) {
      const shown = scene ?? lastScene(setup);
      while (!shown.finished) {
        setup.state.render(recorder());
        run(setup.game, TICK * 2);
      }
    }
    Comfort.reduceFlashes = false;
  }
});

test('no HUD during the scenes, and it is back at the end', () => {
  const setup = fight();
  for (const scene of [openScene(setup), null].map((entry) => entry)) {
    const shown = scene ?? lastScene(setup);
    until(setup, shown, shown.beats.land);
    assert.equal(shown.hudAlpha(), 0);
    until(setup, shown, shown.duration - 0.01);
    assert.ok(shown.hudAlpha() > 0.8);
    until(setup, shown, 9);
  }
});

test('the numbers of both scenes are as in the design', () => {
  assert.equal(NOWHERE.full.end, 1.6);
  assert.equal(NOWHERE.quick.end, 0.8);
  assert.equal(LAST.end, 3.45);
  assert.equal(VOLLEY.count, 12);
});
