import test from 'node:test';
import assert from 'node:assert/strict';
import { DOMAIN_STEP } from '../data/dagger/domain.js';
import { DashStreak } from '../effects/dagger/DashStreak.js';
import { BoltFlash } from '../effects/dagger/BoltFlash.js';
import { DAGGER_SIGN } from '../data/dagger/signs.js';
import { Comfort } from '../systems/Comfort.js';
import { SnapshotSystem } from '../systems/SnapshotSystem.js';
import { STEPS, arena, foe, grows, hold, lost, near, openDomain, release, send, tap, wait } from './helpers/dagger.mjs';
import { recorder } from './helpers/recorder.mjs';

const TICK = 1 / 60;
const RADIUS = 420;
const spot = ({ x, y }) => ({ x, y });
const apart = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const inside = ({ far = 200, side = 0, ...options } = {}) => {
  const setup = arena(STEPS.umbra, options);
  const enemy = foe(setup, far, side);
  wait(setup, TICK);
  openDomain(setup);
  return { ...setup, enemy };
};
const tapKey = ({ game }, key) => game.input.pressed.push({ code: key === 'L' ? 'Mouse0' : 'KeyE', time: game.clock });
const collect = ({ state }, type) => {
  const found = [];
  const add = state.effects.add.bind(state.effects);
  state.effects.add = (effect) => {
    if (effect instanceof type) found.push(effect);
    return add(effect);
  };
  return found;
};

test('every attack goes through the target to its other side, E stays where it is', () => {
  const setup = inside();
  const { player, enemy } = setup;
  for (let index = 0; index < 10; index++) {
    const from = spot(player);
    send(setup, 'L');
    const across = (from.x - enemy.x) * (player.x - enemy.x) + (from.y - enemy.y) * (player.y - enemy.y);
    assert.ok(across < 0, `dash ${index + 1} ends on the other side`);
    assert.ok(near(apart(player, enemy), enemy.radius + player.radius + DOMAIN_STEP.past, 1), `${apart(player, enemy)}`);
  }
  const still = inside();
  const before = spot(still.player);
  send(still, 'E');
  assert.deepEqual(spot(still.player), before, 'E does not move');
});

test('the player never leaves the domain, not even at an enemy on its edge', () => {
  for (const [far, side] of [[400, 0], [0, 410], [-300, 280]]) {
    const setup = inside({ far, side });
    const { player } = setup;
    if (!setup.enemy.held) continue;
    const { center } = player.domain;
    const middle = spot(center);
    setup.player.lock.take(setup.enemy);
    for (let index = 0; index < 14; index++) {
      tap(setup);
      wait(setup, 0.22);
      assert.ok(player.domain, 'it stays open');
      assert.ok(apart(player, middle) <= RADIUS - player.radius + 1, `${apart(player, middle)}`);
    }
  }
});

test('walls stop no attack: the player stays when there is no room on the other side', () => {
  const setup = inside();
  const { player, enemy, state } = setup;
  state.map.blocksEntity = () => true;
  const before = spot(player);
  assert.ok(grows(setup, enemy, () => send(setup, 'LL')) > 1);
  assert.deepEqual(spot(player), before);
  assert.ok(!player.isGone(setup.game.clock));
});

test('a target on the far side of the domain stays the target', () => {
  const setup = inside({ far: 380 });
  const { player, enemy } = setup;
  const other = foe(setup, -380);
  wait(setup, TICK);
  assert.ok(other.held);
  player.lock.take(enemy);
  send(setup, 'L');
  player.lock.take(other);
  wait(setup, 0.1);
  assert.equal(player.lock.target, other);
  const before = lost(setup, other);
  send(setup, 'L');
  assert.ok(lost(setup, other) > before);
});

test('holding attack is one dash and never a heavy, and a charge from before ends with its links kept', () => {
  const setup = inside({ current: 1 });
  const { player, enemy } = setup;
  hold(setup);
  wait(setup, 1.6);
  assert.ok(near(lost(setup, enemy), 0.6 * 1.15 * 1.2, 0.01), `${lost(setup, enemy)}`);
  assert.ok(!player.heavy.charging);
  release(setup);
  wait(setup, 0.4);
  assert.equal(player.current.share, 1);
  const early = arena(STEPS.umbra, { current: 1 });
  const foeOf = foe(early, 200);
  wait(early, TICK);
  hold(early);
  wait(early, 0.5);
  assert.ok(early.player.heavy.charging);
  openDomain(early);
  assert.ok(!early.player.heavy.charging);
  wait(early, 0.6);
  release(early);
  wait(early, 0.6);
  assert.equal(lost(early, foeOf), 0);
  assert.equal(early.player.current.share, 1);
});

test('the camera rests while the player dashes around one target', () => {
  const setup = inside();
  const { player } = setup;
  send(setup, 'LL');
  let last = spot(player.viewPoint);
  let most = 0;
  for (const key of 'LLELLLELL') {
    send(setup, key, 0.24);
    most = Math.max(most, apart(player.viewPoint, last));
    last = spot(player.viewPoint);
  }
  assert.ok(most < 1, `${most} px`);
});

test('a dash is one bright bolt with branches and no screen flash, calmer with reduced flashes', () => {
  const setup = inside();
  const streaks = collect(setup, DashStreak);
  const bolts = collect(setup, BoltFlash);
  send(setup, 'LLE');
  assert.equal(streaks.length, 2);
  assert.equal(bolts.length, 0);
  assert.ok(streaks.every((streak) => apart(streak.from, streak.to) > 200));
  const { reduceFlashes } = Comfort;
  try {
    Comfort.reduceFlashes = false;
    const full = streaks[0].strength;
    const [plain] = streaks;
    assert.ok(plain.forks.length >= 2 && plain.again, 'branches and a second flicker');
    Comfort.reduceFlashes = true;
    assert.ok(plain.strength < full);
    streaks.length = 0;
    send(setup, 'L');
    assert.ok(streaks[0].forks.length < plain.forks.length && !streaks[0].again);
  } finally {
    Comfort.reduceFlashes = reduceFlashes;
  }
});

test('the place keeps what was done: a line for every dash, a chain for every E, and more shadows with every combo', () => {
  const setup = inside();
  const { trace } = setup.player.place;
  send(setup, 'LL');
  assert.deepEqual([trace.lines.length, trace.binds.length, trace.shades.length], [2, 0, 0]);
  send(setup, 'LE');
  assert.equal(trace.level, 1);
  const first = [trace.lines.length, trace.shades.length];
  send(setup, 'LELE');
  assert.equal(trace.level, 2);
  assert.ok(trace.binds.length >= 1);
  assert.ok(trace.shades.length > first[1] && trace.lines.length > first[0]);
  send(setup, 'EELL');
  send(setup, 'LLLE');
  assert.equal(trace.level, 4);
  assert.ok(trace.shades.length <= 12 && trace.shades.length >= 8);
  const ctx = recorder();
  setup.player.place.under(ctx);
  setup.player.place.over(ctx);
  assert.ok(ctx.seen.count > 0);
  wait(setup, 7);
  assert.ok(!setup.player.domain);
  assert.deepEqual([trace.lines.length, trace.binds.length, trace.shades.length, trace.level], [0, 0, 0, 0]);
});

test('Gallows lifts the target off the ground for a moment, nothing else does', () => {
  const setup = inside();
  const { player, enemy } = setup;
  const other = foe(setup, -100, 80);
  send(setup, 'LEL');
  assert.equal(player.liftOf(enemy), 0);
  send(setup, 'E', 0.12);
  assert.ok(player.liftOf(enemy) > 20);
  assert.equal(player.liftOf(other), 0);
  wait(setup, 0.8);
  assert.equal(player.liftOf(enemy), 0);
});

test('every finished combo sounds heavier than the last', () => {
  const setup = inside();
  const heard = [];
  setup.game.audio.play = (name, options) => { if (name === 'rowSwell') heard.push(options.gain); };
  send(setup, 'LELELLLEEELL');
  assert.equal(heard.length, 3);
  assert.ok(heard[1] > heard[0] && heard[2] > heard[1]);
});

test('saving after a dash keeps the domain where it was', () => {
  const setup = inside();
  const { player, enemy } = setup;
  const center = spot(player.domain.center);
  send(setup, 'L');
  assert.ok(apart(player, center) > 50);
  const data = JSON.parse(JSON.stringify(SnapshotSystem.capturePlayer(player, setup.game.clock)));
  const later = arena(STEPS.umbra);
  const found = foe(later, 0);
  Object.assign(found, spot(enemy));
  SnapshotSystem.restorePlayer(later.player, data, later.game.clock);
  wait(later, TICK);
  assert.deepEqual(spot(later.player.domain.center), center);
  assert.ok(found.held);
});

test('the name of a combo never slides over the target while the player changes sides', () => {
  const setup = inside();
  const { player, enemy } = setup;
  const { tall } = DAGGER_SIGN.place;
  for (const key of 'LLLEEELLLELELLLEEELL') {
    tapKey(setup, key);
    for (let tick = 0; tick < 15; tick++) {
      wait(setup, TICK);
      if (player.sign.quiet) continue;
      const { x, y } = player.sign.spot(player);
      const over = Math.abs(enemy.x - x) < player.sign.half + enemy.radius && Math.abs(enemy.y - y) < tall + enemy.radius;
      assert.ok(!over, `${Math.round(x - enemy.x)}, ${Math.round(y - enemy.y)}`);
    }
  }
});

test('the links are not drawn while the player is lightning', () => {
  const setup = inside({ current: 1 });
  const { player, game } = setup;
  let drawn = 0;
  player.gauge.render = () => { drawn++; };
  const ctx = recorder();
  tap(setup);
  assert.ok(player.isGone(game.clock));
  player.renderFeedback(ctx, game.clock);
  assert.equal(drawn, 0);
  wait(setup, 0.2);
  drawn = 0;
  player.renderFeedback(ctx, game.clock);
  assert.equal(drawn, 1);
});

test('dashes grow brighter, louder and deeper with every finished combo', () => {
  const setup = inside();
  const streaks = collect(setup, DashStreak);
  const heard = [];
  setup.game.audio.play = (name, options) => { if (name === 'domainCut') heard.push(options); };
  send(setup, 'L');
  const [first] = streaks;
  send(setup, 'LLELELE');
  streaks.length = 0;
  send(setup, 'L');
  assert.ok(streaks[0].forks.length > first.forks.length && streaks[0].size > first.size);
  assert.ok(heard.at(-1).gain > heard[0].gain && heard.at(-1).pitch < heard[0].pitch);
});
