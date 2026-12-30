import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../data/config.js';
import { DAGGER_LIVE_WIRE, DAGGER_SHACKLE } from '../data/dagger/effects.js';
import { DAGGER_LOOPS, DAGGER_SOUNDS } from '../data/dagger/sounds.js';
import { BoltFlash } from '../effects/dagger/BoltFlash.js';
import { FootSparks } from '../effects/dagger/FootSparks.js';
import { SkillCluster } from '../ui/SkillCluster.js';
import { SnapshotSystem } from '../systems/SnapshotSystem.js';
import { run } from './helpers/headless.mjs';
import { zenRoom } from './helpers/zenRoom.mjs';
import { recorder } from './helpers/recorder.mjs';
import { STEPS, arena, clicks, dash, foe, grows, guard, lost, near, sceneEnds, strike, tap, wait } from './helpers/dagger.mjs';

const TICK = 1 / 60;
const PATH = STEPS.stormbound;
const PAUSE = CONFIG.skillCast.windup;
const stormbound = (options) => arena(PATH, options);
const shackle = ({ player }) => player.pathSkill;

const pressE = (setup) => {
  setup.game.input.pressed.push({ code: 'KeyE', time: setup.game.clock });
  wait(setup, TICK);
  sceneEnds(setup);
};

const chain = (setup) => {
  pressE(setup);
  for (let left = 60; !shackle(setup).target && left > 0; left--) wait(setup, TICK);
};

const attacking = (enemy, type, left = 0.6) => Object.assign(enemy, { state: 'windup', attackType: type, attackStyle: 'slash', windupStartedAt: enemy.time, hitAt: enemy.time + left });

const same = (value, wanted, name = '') => assert.ok(near(value, wanted, 1e-3), `${name}: ${value} is not ${wanted}`);

test('the throw deals 0.8 up to 340 px and holds 6s', () => {
  const setup = stormbound();
  const enemy = foe(setup, 330);
  wait(setup, TICK);
  same(grows(setup, enemy, () => chain(setup)), 0.8, 'the throw');
  const { player, game } = setup;
  assert.ok(player.isShackled(enemy));
  assert.ok(near(shackle(setup).left(game.clock), 6, 0.03), `${shackle(setup).left(game.clock)}`);
  wait(setup, 5.9);
  assert.ok(player.isShackled(enemy));
  wait(setup, 0.15);
  assert.ok(!player.isShackled(enemy));
  assert.ok(near(shackle(setup).cooldownRemaining(game.clock), 14 - 6.05, 0.1), `${shackle(setup).cooldownRemaining(game.clock)}`);
});

test('the chained enemy still walks and attacks', () => {
  const setup = stormbound();
  const enemy = foe(setup, 300, 0, { stays: false });
  Object.assign(enemy, { recoil() {} });
  wait(setup, TICK);
  chain(setup);
  const from = { x: enemy.x, y: enemy.y };
  setup.player.x -= 400;
  const states = new Set();
  for (let left = 240; left > 0; left--) {
    wait(setup, TICK);
    states.add(enemy.state);
    if (left === 200) assert.ok(setup.player.isShackled(enemy));
  }
  assert.ok(Math.hypot(enemy.x - from.x, enemy.y - from.y) > 40);
  assert.ok(states.has('windup'));
});

test('with nobody in reach nothing is spent', () => {
  const setup = stormbound();
  foe(setup, 420);
  wait(setup, TICK);
  pressE(setup);
  wait(setup, PAUSE + 0.2);
  assert.ok(!shackle(setup).target);
  assert.ok(shackle(setup).isReady(setup.game.clock));
});

test('while chained the first click reaches 420 px', () => {
  const setup = stormbound({ shadows: false });
  const enemy = foe(setup, 300);
  wait(setup, TICK);
  chain(setup);
  enemy.x = setup.player.x + 410 + enemy.radius;
  same(grows(setup, enemy, () => clicks(setup)), 0.4, 'the first click');
  const free = stormbound({ shadows: false });
  const far = foe(free, 410);
  same(grows(free, far, () => clicks(free)), 0, 'without a chain');
});

test('while chained shadows strike twice and attacks fill 1.5 times as much', () => {
  const plain = stormbound();
  const chained = stormbound();
  const [one, two] = [plain, chained].map((setup) => foe(setup, 100));
  wait(plain, TICK);
  wait(chained, TICK);
  chain(chained);
  const strikes = (setup, enemy) => grows(setup, enemy, () => { clicks(setup, 4); wait(setup, 0.7); });
  same(strikes(plain, one), 1.9 + 0.15 * 1.5, 'without a chain');
  same(strikes(chained, two), 1.9 + 0.15 * 1.5 * 2, 'with a chain');
  same(plain.player.current.share, 0.12 + 3 * 0.015, 'the bar without');
  same(chained.player.current.share, (0.12 + 6 * 0.015) * 1.5, 'the bar with');
  const before = chained.player.current.share;
  guard(chained, 0.1);
  strike(chained, two, 'gold');
  same(chained.player.current.share - before, 0.13, 'a perfect parry stays 13%');
});

test('Snap deals 1.3, and 2.6 in the last second', () => {
  for (const [after, wanted] of [[4.9, 1.3], [5.1, 2.6]]) {
    const setup = stormbound();
    const enemy = foe(setup, 250);
    const other = foe(setup, 250, 60);
    wait(setup, TICK);
    chain(setup);
    wait(setup, after);
    const others = lost(setup, other);
    same(grows(setup, enemy, () => { pressE(setup); wait(setup, 0.3); }), wanted, `after ${after}s`);
    assert.equal(lost(setup, other), others, 'only the target');
    assert.ok(!shackle(setup).target);
    assert.ok(Math.hypot(setup.player.x - enemy.x, setup.player.y - enemy.y) < 90, 'the player stands at the enemy');
  }
});

test('when the chain is over, E is resting and nothing hits', () => {
  const setup = stormbound();
  const enemy = foe(setup, 250);
  wait(setup, TICK);
  chain(setup);
  wait(setup, 6.1);
  same(grows(setup, enemy, () => { pressE(setup); wait(setup, 0.8); }), 0);
});

test('the button knows about the chain and its last second', () => {
  const setup = stormbound();
  foe(setup, 250);
  wait(setup, TICK);
  assert.equal(shackle(setup).extraUses(setup.game.clock), null);
  chain(setup);
  const early = shackle(setup).extraUses(setup.game.clock);
  assert.equal(early.count, 1);
  assert.equal(early.left, 1);
  assert.equal(early.late, false);
  assert.ok(early.share > 0.98 && early.share <= 1);
  assert.equal(shackle(setup).cooldownRemaining(setup.game.clock), 0);
  wait(setup, 5.2);
  assert.equal(shackle(setup).extraUses(setup.game.clock).late, true);
});

for (const type of ['red', 'gold']) {
  test(`slipping through a ${type} attack cancels it, stuns 1s, sends the clone and arms Reel In`, () => {
    const setup = stormbound();
    const { player, state, game } = setup;
    const enemy = foe(setup, 150);
    wait(setup, TICK);
    attacking(enemy, type, 0.2);
    const { clock } = game;
    const dealt = grows(setup, enemy, () => pressE(setup));
    same(dealt, 2, 'the slip hits harder than a normal throw, and hits when the scene ends');
    assert.ok(game.clock - clock < 0.06, 'and no time has passed');
    assert.equal(enemy.state, 'staggered');
    assert.ok(near(enemy.staggerDuration, 1));
    assert.equal(player.passive.clones.length, 1);
    assert.equal(player.counters.dodges[type], 1);
    assert.ok(player.isShackled(enemy));
    assert.ok(player.isInvincible(game.clock));
    wait(setup, 0.3);
    player.passive.clear();
    const follow = grows(setup, enemy, () => { clicks(setup, 2); wait(setup, 0.3); });
    same(follow, 0.3 + 3, 'Reel In after a slip in the last moment');
    assert.equal(state.enemies.length, 1);
  });
}

test('an early slip is a plain dodge, a late one a perfect one', () => {
  const setup = stormbound();
  const enemy = foe(setup, 150);
  wait(setup, TICK);
  attacking(enemy, 'red', 0.8);
  pressE(setup);
  assert.equal(enemy.state, 'staggered');
  wait(setup, 0.3);
  setup.player.passive.clear();
  same(grows(setup, enemy, () => { clicks(setup, 2); wait(setup, 0.3); }), 0.3 + 0.6);
});

test('a slip sends the clone although its 10s are not over', () => {
  const setup = stormbound();
  const { player } = setup;
  const enemy = foe(setup, 150);
  wait(setup, TICK);
  dash(setup);
  strike(setup, enemy, 'red');
  assert.equal(player.passive.clones.length, 1);
  wait(setup, 4.5);
  assert.equal(player.passive.clones.length, 0);
  Object.assign(player, { x: enemy.x - 150, y: enemy.y });
  attacking(enemy, 'gold');
  pressE(setup);
  assert.equal(player.passive.clones.length, 1);
});

test('normal and blue attacks are no reason to slip', () => {
  for (const type of ['normal', 'blue']) {
    const setup = stormbound();
    const enemy = foe(setup, 150);
    wait(setup, TICK);
    attacking(enemy, type, 0.2);
    pressE(setup);
    assert.equal(setup.player.counters.dodges.red + setup.player.counters.dodges.gold, 0);
    assert.equal(setup.player.passive.clones.length, 0, type);
    assert.equal(enemy.state, 'windup', type);
  }
});

test('Zen is held for the full second', () => {
  const room = zenRoom(3, { classId: 'dagger', path: PATH, level: 80 });
  const { game, state, player, boss } = room;
  Object.assign(boss, { dormantUntil: -Infinity, state: 'chasing' });
  boss.brain.restUntil = Infinity;
  Object.assign(player, { x: boss.x - 180, y: boss.y });
  run(game, 0.1);
  boss.perform('redSlash', 0, state);
  run(game, 0.05);
  game.input.pressed.push({ code: 'KeyE', time: game.clock });
  run(game, TICK);
  assert.equal(boss.state, 'staggered');
  sceneEnds({ game, state });
  assert.ok(near(boss.staggerDuration, 1), `${boss.staggerDuration}`);
  assert.ok(player.isShackled(boss));
});

test('only a normal throw has the 0.42s pause', () => {
  const setup = stormbound();
  const { game, state } = setup;
  foe(setup, 200);
  wait(setup, TICK);
  let casts = 0;
  const { startSkillCast } = state;
  state.startSkillCast = (skill) => { casts++; startSkillCast.call(state, skill); };
  chain(setup);
  assert.equal(casts, 1);
  wait(setup, 1);
  pressE(setup);
  assert.equal(casts, 1, 'Snap works at once');
  assert.ok(!shackle(setup).target);
  assert.ok(!game.paused);
});

test('a second enemy cannot be chained', () => {
  const setup = stormbound();
  const enemy = foe(setup, 200);
  wait(setup, TICK);
  chain(setup);
  const other = foe(setup, 120, 40);
  setup.player.lock.take(other);
  pressE(setup);
  wait(setup, 0.3);
  assert.ok(!shackle(setup).target);
  assert.ok(lost(setup, enemy) > 2, 'Snap hits the chained one');
  assert.equal(lost(setup, other), 0);
  assert.ok(!setup.player.isShackled(other));
});

test('when the chained enemy dies, its chain goes to the nearest within 300 px with the full time', () => {
  const setup = stormbound();
  const { player, game, state } = setup;
  const enemy = foe(setup, 200);
  wait(setup, TICK);
  chain(setup);
  wait(setup, 3);
  const close = foe(setup, 380);
  const far = foe(setup, 200, 280);
  enemy.hp = 0;
  enemy.alive = false;
  wait(setup, 0.05);
  assert.ok(player.isShackled(close));
  assert.ok(!player.isShackled(far));
  assert.ok(near(shackle(setup).left(game.clock), 6, 0.06), `${shackle(setup).left(game.clock)}`);
  assert.ok(!state.enemies.includes(enemy));
});

test('with nobody near, the chain waits 3s for someone', () => {
  for (const [after, wanted] of [[2.5, true], [3.4, false]]) {
    const setup = stormbound();
    const { player } = setup;
    const enemy = foe(setup, 200);
    const place = { x: enemy.x, y: enemy.y };
    wait(setup, TICK);
    chain(setup);
    enemy.alive = false;
    wait(setup, after);
    const late = foe(setup, 0);
    Object.assign(late, { x: place.x + 100, y: place.y });
    wait(setup, 0.05);
    assert.equal(player.isShackled(late), wanted, `after ${after}s`);
  }
});

test('without Long Chain a death ends the chain', () => {
  const setup = stormbound();
  setup.player.longChain = null;
  const enemy = foe(setup, 200);
  wait(setup, TICK);
  chain(setup);
  const other = foe(setup, 250);
  enemy.alive = false;
  wait(setup, 0.1);
  assert.ok(!setup.player.isShackled(other));
  assert.ok(!shackle(setup).target);
});

test('if the enemy dives, leaves or is removed, the chain is gone and Snap does nothing', () => {
  const ways = {
    dives: (enemy) => Object.defineProperty(enemy, 'intangible', { get: () => true }),
    leaves: (enemy, { state }) => { state.enemies = state.enemies.filter((other) => other !== enemy); },
  };
  for (const [name, act] of Object.entries(ways)) {
    const setup = stormbound();
    const enemy = foe(setup, 200);
    wait(setup, TICK);
    chain(setup);
    wait(setup, 1);
    act(enemy, setup);
    wait(setup, 0.05);
    assert.ok(!shackle(setup).target, name);
    const from = { x: setup.player.x, y: setup.player.y };
    same(grows(setup, enemy, () => { pressE(setup); wait(setup, 0.6); }), 0, name);
    assert.equal(Math.hypot(setup.player.x - from.x, setup.player.y - from.y), 0, name);
  }
});

test('Live Wire is there only with a full bar', () => {
  const setup = stormbound();
  const { player, game } = setup;
  const calm = player.moveSpeed(game.clock);
  const reach = (full) => {
    const other = stormbound({ current: full ? 1 : 0.99 });
    const from = { x: other.player.x, y: other.player.y };
    dash(other);
    const { dashCharges, dashCooldownEndsAt } = other.player;
    wait(other, 0.3);
    return { far: Math.hypot(other.player.x - from.x, other.player.y - from.y), dashCharges, cooldown: dashCooldownEndsAt - other.game.clock };
  };
  player.current.set(1);
  assert.ok(near(player.moveSpeed(game.clock) / calm, 1.15), `${player.moveSpeed(game.clock) / calm}`);
  player.current.set(0.99);
  assert.equal(player.moveSpeed(game.clock), calm);
  const [with_, without] = [reach(true), reach(false)];
  assert.ok(near(with_.far / without.far, 1.25, 0.01), `${with_.far / without.far}`);
  assert.equal(with_.dashCharges, without.dashCharges);
  assert.ok(near(with_.cooldown, without.cooldown));
  assert.ok(arena(STEPS.shadowbound).player.liveWire, 'from level 20');
  assert.equal(arena([]).player.liveWire, null, 'not before level 20');
  assert.equal(arena(STEPS.shadowbound).player.longChain, null);
});

test('each minor changes exactly its number', () => {
  const read = (minors) => {
    const { player } = stormbound({ minors });
    return { clones: player.passive.settings.clones, bolt: player.heavy.settings.maxMultiplier, lasts: player.pathSkill.settings.lasts, late: player.pathSkill.settings.late };
  };
  assert.deepEqual(read(0), { clones: 1, bolt: 3.4, lasts: 6, late: 2.6 });
  assert.deepEqual(read(1), { clones: 2, bolt: 3.4, lasts: 6, late: 2.6 });
  assert.deepEqual(read(2), { clones: 2, bolt: 4, lasts: 6, late: 2.6 });
  assert.deepEqual(read(3), { clones: 2, bolt: 4, lasts: 8, late: 2.6 });
  assert.deepEqual(read(4), { clones: 2, bolt: 4, lasts: 8, late: 3.6 });
});

test('a saved chain holds the same enemy with its time left', () => {
  const saved = (away) => {
    const setup = stormbound();
    const enemy = foe(setup, 200);
    wait(setup, TICK);
    chain(setup);
    wait(setup, 2);
    const { player, game } = setup;
    const data = JSON.parse(JSON.stringify(SnapshotSystem.capturePlayer(player, game.clock)));
    const later = stormbound();
    const found = foe(later, 0);
    Object.assign(found, { x: enemy.x + away, y: enemy.y });
    SnapshotSystem.restorePlayer(later.player, data, later.game.clock);
    wait(later, 0.05);
    return { later, found };
  };
  const { later, found } = saved(30);
  assert.ok(later.player.isShackled(found));
  assert.ok(near(shackle(later).left(later.game.clock), 4, 0.1), `${shackle(later).left(later.game.clock)}`);
  const gone = saved(70);
  assert.ok(!gone.later.player.isShackled(gone.found));
  assert.ok(shackle(gone.later).cooldownRemaining(gone.later.game.clock) > 10, 'the cooldown stays');
});

test('E during a heavy crossing is remembered, and a dash does not lose a Snap', () => {
  const setup = stormbound({ current: 0.7 });
  const { player, game } = setup;
  const enemy = foe(setup, 200);
  wait(setup, TICK);
  game.input.mouse.buttons.add('Mouse0');
  game.input.pressed.push({ code: 'Mouse0', time: game.clock });
  wait(setup, 0.9);
  game.input.mouse.buttons.delete('Mouse0');
  wait(setup, TICK);
  assert.ok(player.rush, 'the heavy is on its way');
  pressE(setup);
  wait(setup, PAUSE + 0.6);
  assert.ok(player.isShackled(enemy), 'the chain comes after it');
  const before = lost(setup, enemy);
  pressE(setup);
  dash(setup);
  wait(setup, 0.3);
  same(lost(setup, enemy) - before, 1.3, 'Snap');
});

test('nothing is left of a chain after leaving', () => {
  const setup = stormbound();
  const enemy = foe(setup, 200);
  wait(setup, TICK);
  chain(setup);
  tap(setup);
  setup.player.resetMotion();
  assert.ok(!setup.player.isShackled(enemy));
  assert.ok(!shackle(setup).target);
});

const collect = ({ state }, type) => {
  const started = [];
  const add = state.effects.add.bind(state.effects);
  state.effects.add = (effect) => {
    if (effect instanceof type) started.push(effect);
    return add(effect);
  };
  return started;
};

const listen = ({ game }) => {
  const played = [];
  game.audio.play = (name, options) => { played.push({ name, options, at: game.clock }); };
  return played;
};

const bend = (setup) => {
  const { pointAt } = shackle(setup).art.line();
  const [a, b] = [pointAt(0), pointAt(1)];
  const long = Math.hypot(b.x - a.x, b.y - a.y);
  return Math.max(...[0.25, 0.5, 0.75].map((share) => {
    const { x, y } = pointAt(share);
    return Math.abs((b.x - a.x) * (y - a.y) - (b.y - a.y) * (x - a.x)) / long;
  }));
};

test('the chain hangs loose, and in the last second it is straight and white', () => {
  const setup = stormbound();
  const { player, game } = setup;
  foe(setup, 200);
  wait(setup, TICK);
  chain(setup);
  wait(setup, 1);
  assert.ok(bend(setup) > 12, `loose: ${bend(setup)}`);
  assert.equal(player.heldSound(game.clock), null);
  const icon = () => new SkillCluster().extraUses(shackle(setup), game.clock);
  assert.equal(icon().closing, undefined);
  wait(setup, 4.3);
  assert.ok(shackle(setup).isLate(game.clock));
  assert.ok(bend(setup) < 2, `straight: ${bend(setup)}`);
  assert.equal(shackle(setup).art.colors().color, DAGGER_SHACKLE.late.color);
  const first = player.heldSound(game.clock);
  assert.equal(first.name, 'shackleWire');
  assert.ok(DAGGER_LOOPS.shackleWire);
  const closing = icon().closing;
  assert.ok(closing > 0.5 && closing < 1, `${closing}`);
  wait(setup, 0.4);
  assert.ok(player.heldSound(game.clock).level > first.level, 'it gets louder');
  assert.ok(icon().closing < closing, 'the ring closes');
  wait(setup, 0.5);
  assert.equal(player.heldSound(game.clock), null);
  assert.equal(icon().closing, undefined);
});

test('the closing ring starts outside the button and ends at its edge', () => {
  const setup = stormbound();
  foe(setup, 200);
  wait(setup, TICK);
  chain(setup);
  const cluster = new SkillCluster();
  const widest = () => {
    const ctx = recorder();
    cluster.render(ctx, setup.player, setup.game.clock);
    return Math.max(...ctx.seen.round.map(({ radius }) => radius));
  };
  const usual = widest();
  wait(setup, 5.1);
  const early = widest();
  wait(setup, 0.7);
  const late = widest();
  assert.ok(early > usual + 6, `${early} is not outside ${usual}`);
  assert.ok(late < early - 6, `${late} did not close`);
});

test('throw, Snap and slip each have their pose, sound and one bolt', () => {
  const setup = stormbound();
  const { player } = setup;
  const enemy = foe(setup, 200);
  wait(setup, TICK);
  const bolts = collect(setup, BoltFlash);
  const played = listen(setup);
  const took = (pose, names) => {
    if (pose !== 'slip') assert.equal(player.body.motion.action?.id, pose);
    for (const name of names) {
      assert.equal(played.filter((sound) => sound.name === name).length, 1, name);
      assert.ok(DAGGER_SOUNDS[name], name);
    }
    wait(setup, 0.3);
    assert.equal(bolts.length, 1, pose);
    bolts.length = 0;
    played.length = 0;
  };
  chain(setup);
  took('shackle', ['shackleThrow', 'shackleLock']);
  pressE(setup);
  took('snap', ['shackleSnap']);
  player.pathSkill.readyAt = -Infinity;
  chain(setup);
  wait(setup, 5.3);
  bolts.length = 0;
  played.length = 0;
  pressE(setup);
  took('snap', ['shackleSnapLate']);
  player.pathSkill.readyAt = -Infinity;
  attacking(enemy, 'red', 0.2);
  pressE(setup);
  took('slip', ['slipStill', 'slipChain', 'slipBreak', 'shackleLock']);
});

test('a chain whose time is over falls and is heard falling', () => {
  const setup = stormbound();
  foe(setup, 200);
  wait(setup, TICK);
  chain(setup);
  const played = listen(setup);
  wait(setup, 5.9);
  assert.equal(played.filter(({ name }) => name === 'shackleGone').length, 0);
  wait(setup, 0.3);
  assert.equal(played.filter(({ name }) => name === 'shackleGone').length, 1);
  assert.ok(shackle(setup).art.pieces.length > 0, 'its links fall');
  wait(setup, 1);
  assert.equal(shackle(setup).art.pieces.length, 0);
});

test('the chain creaks with the steps of the enemy, and only then', () => {
  const setup = stormbound();
  const enemy = foe(setup, 200);
  wait(setup, TICK);
  chain(setup);
  const played = listen(setup);
  const creaks = () => played.filter(({ name }) => name === 'shackleStep');
  wait(setup, 1);
  assert.equal(creaks().length, 0, 'it stands still');
  for (let step = 0; step < 60; step++) {
    enemy.x += 2;
    wait(setup, TICK);
  }
  const { length } = creaks();
  assert.ok(length >= 2 && length <= 5, `${length} creaks for 120 px`);
  assert.ok(creaks().every(({ options }) => options.at === enemy));
});

test('the chain never hides the enemy or a warning', () => {
  const setup = stormbound();
  const { player, state, game } = setup;
  const enemy = foe(setup, 200);
  wait(setup, TICK);
  chain(setup);
  wait(setup, 0.3);
  const order = [];
  const note = (owner, method, name) => {
    const draw = owner[method].bind(owner);
    owner[method] = (...values) => {
      order.push(name);
      return draw(...values);
    };
  };
  note(shackle(setup).art, 'render', 'chain');
  note(enemy, 'render', 'enemy');
  note(player, 'render', 'player');
  if (enemy.renderTelegraph) note(enemy, 'renderTelegraph', 'warning');
  attacking(enemy, 'red', 0.5);
  state.render(recorder());
  assert.equal(order.filter((name) => name === 'chain').length, 1);
  assert.equal(order[0], 'chain', order.join(', '));
  assert.ok(game.clock > 0);
});

test('with Long Chain the free end waits on the ground and flies to the next enemy with one bolt', () => {
  const setup = arena(PATH, { minors: 0 });
  const first = foe(setup, 200);
  wait(setup, TICK);
  chain(setup);
  wait(setup, 0.3);
  const { x, y } = first;
  first.hp = 1;
  tap(setup);
  wait(setup, 0.4);
  assert.ok(!first.alive);
  assert.ok(shackle(setup).loose, 'nobody else is there');
  const { pointAt } = shackle(setup).art.line();
  assert.ok(Math.hypot(pointAt(1).x - x, pointAt(1).y - y) < first.radius + 40, 'the end lies where the enemy died');
  const bolts = collect(setup, BoltFlash);
  const played = listen(setup);
  const next = foe(setup, 260);
  wait(setup, 0.4);
  assert.ok(setup.player.isShackled(next));
  assert.equal(bolts.length, 1);
  assert.equal(played.filter(({ name }) => name === 'shackleLock').length, 1);
});

test('Live Wire shows only small sparks at the feet', () => {
  const setup = arena(STEPS.stormbound, { current: 1 });
  const { player, game } = setup;
  const sparks = collect(setup, FootSparks);
  const bolts = collect(setup, BoltFlash);
  wait(setup, 2);
  assert.equal(sparks.length, 0, 'none while standing still');
  game.input.keysDown.add('KeyD');
  wait(setup, 1);
  const walked = sparks.length;
  assert.ok(walked >= 2 && walked <= 8, `${walked}`);
  for (const spark of sparks) {
    assert.ok(Math.hypot(spark.x - player.x, spark.y - player.y) < 300);
    assert.ok(spark.lines.every(({ long }) => long <= DAGGER_LIVE_WIRE.long[1]));
  }
  assert.ok(DAGGER_LIVE_WIRE.long[1] <= 9, 'small');
  player.current.set(0.5);
  wait(setup, 1);
  assert.ok(sparks.length <= walked + 1, 'none without a full bar');
  assert.equal(bolts.length, 0);
});

test('E during the own heavy slips through a red attack at once', () => {
  const setup = stormbound({ current: 0.7 });
  const { player, game } = setup;
  const enemy = foe(setup, 120);
  wait(setup, TICK);
  game.input.mouse.buttons.add('Mouse0');
  game.input.pressed.push({ code: 'Mouse0', time: game.clock });
  wait(setup, 0.9);
  game.input.mouse.buttons.delete('Mouse0');
  wait(setup, TICK);
  assert.ok(player.rush, 'the heavy is on its way');
  attacking(enemy, 'red', 0.1);
  const total = grows(setup, enemy, () => {
    pressE(setup);
    assert.equal(player.counters.dodges.red, 1);
    assert.ok(player.isShackled(enemy));
    assert.notEqual(enemy.state, 'windup');
    wait(setup, 0.3);
  });
  assert.ok(total >= 2 + 2.1 - 0.71, `${total}: the throw and what was left of Surge`);
});
