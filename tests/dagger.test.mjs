import test from 'node:test';
import assert from 'node:assert/strict';
import { getClass } from '../data/classes.js';
import { DAGGER_ATTACK } from '../data/dagger/combat.js';
import { Footwork } from '../entities/dagger/Footwork.js';
import { SeededRandom } from '../render/SeededRandom.js';
import { SnapshotSystem } from '../systems/SnapshotSystem.js';
import { TargetLock } from '../systems/TargetLock.js';
import { apexVisit, arenaFight } from './helpers/moonglass.mjs';
import { newRun } from './helpers/headless.mjs';
import { zenRoom } from './helpers/zenRoom.mjs';
import { arena, clicks, dash, foe, grows, guard, near, release, hold, strike, tap, turnBetween, wait } from './helpers/dagger.mjs';

const STRING = [0.4, 0.4, 0.4, 0.7];
const same = (value, wanted, name = '') => assert.ok(near(value, wanted, 1e-4), `${name} ${value} is not ${wanted}`);

test('four clicks deal 0.4, 0.4, 0.4 and 0.7', () => {
  const setup = arena([], { shadows: false });
  const enemy = foe(setup, 90);
  for (const [index, wanted] of STRING.entries()) same(grows(setup, enemy, () => clicks(setup)), wanted, `click ${index + 1}`);
  same(grows(setup, enemy, () => clicks(setup)), 0.4, 'then the string starts over');
});

test('four clicks take four times 0.36s, also when they are pressed early', () => {
  const setup = arena();
  foe(setup, 90);
  const { game, player } = setup;
  const started = game.clock;
  for (let index = 0; index < 4; index++) {
    tap(setup);
    while (player.queued) wait(setup, 1 / 60);
  }
  assert.ok(near(player.nextAttackAt - started, 4 * 0.36, 0.05), `${player.nextAttackAt - started}`);
});

test('the first click flashes up to 180 px', () => {
  const setup = arena();
  const { player } = setup;
  const enemy = foe(setup, 200);
  enemy.x += enemy.radius;
  assert.ok(near(TargetLock.gap(player, enemy), 200));
  same(grows(setup, enemy, () => clicks(setup)), 0.4);
  const far = arena();
  const away = foe(far, 300);
  away.x += away.radius;
  const from = far.player.x;
  same(grows(far, away, () => clicks(far)), 0, 'out of reach');
  assert.ok(far.player.x - from > 150 && far.player.x - from <= 180 + 1e-6, `${far.player.x - from}`);
});

test('others get 50%', () => {
  const setup = arena();
  const enemy = foe(setup, 90);
  const other = foe(setup, 90, 62);
  wait(setup, 0.05);
  assert.equal(setup.player.lock.target, enemy);
  same(grows(setup, other, () => clicks(setup)), 0.4 * 0.5);
});

test('click 4 is gone for 0.12s and nothing hits in that time', () => {
  const setup = arena();
  const { player, game } = setup;
  const enemy = foe(setup, 90);
  clicks(setup, 3);
  tap(setup);
  const { hp } = player;
  let gone = 0;
  while (player.isGone(game.clock)) {
    assert.equal(strike(setup, enemy, 'red').outcome, 'avoided');
    gone++;
    wait(setup, 1 / 60);
  }
  assert.ok(gone >= 5 && gone <= 8, `${gone} ticks`);
  assert.equal(player.hp, hp);
  assert.equal(player.counters.dodges.red, 0);
  wait(setup, 0.1);
  assert.equal(strike(setup, enemy, 'red').outcome, 'hit');
});

test('click 4 ends behind the target', () => {
  const setup = arena();
  const enemy = foe(setup, 90);
  enemy.angle = Math.PI;
  clicks(setup, 3);
  clicks(setup);
  const { player } = setup;
  assert.ok(turnBetween(Math.atan2(player.y - enemy.y, player.x - enemy.x), 0) <= 40);
});

test('a pause of 1.2s starts the string over, a dash does not', () => {
  const setup = arena([], { shadows: false });
  const enemy = foe(setup, 90);
  clicks(setup, 3);
  wait(setup, 1.25);
  same(grows(setup, enemy, () => clicks(setup)), 0.4, 'after a pause');
  clicks(setup, 2);
  dash(setup);
  wait(setup, 0.4);
  Object.assign(setup.player, { x: enemy.x - 90, y: enemy.y });
  same(grows(setup, enemy, () => clicks(setup)), 0.7, 'after a dash');
});

test('a held direction picks the side', () => {
  for (const [key, side] of [['KeyS', 1], ['KeyW', -1]]) {
    const setup = arena();
    const { game, player } = setup;
    const enemy = foe(setup, 90);
    clicks(setup);
    game.input.keysDown.add(key);
    const from = tapAndLand(setup);
    assert.equal(Math.sign(from.y - enemy.y), side, `${key}: click 2`);
    game.input.keysDown.delete(key);
    clicks(setup);
    assert.equal(Math.sign(player.y - enemy.y), -side, `${key}: click 3 crosses`);
  }
});

const tapAndLand = (setup) => {
  tap(setup);
  while (setup.player.forcedMove) wait(setup, 1 / 60);
  const { x, y } = setup.player;
  wait(setup, 0.28);
  return { x, y };
};

const inZone = ({ x, y, radius }, zone) => x > zone.x - radius && y > zone.y - radius && x < zone.x + zone.width + radius && y < zone.y + zone.height + radius;

const PLACES = {
  wall: ({ state }, radius) => {
    const rect = state.map.obstacles.find((entry) => entry.x > 400 && entry.y > 400);
    return { x: rect.x - radius - 4, y: rect.y + rect.height / 2 };
  },
  water: ({ state }, radius) => {
    const pond = state.water.ponds.find((entry) => entry.radiusAt && !entry.flows && !entry.lair);
    return { x: pond.x - pond.radiusAt(Math.PI) - radius - 6, y: pond.y };
  },
  village: ({ state }, radius) => {
    const [zone] = state.map.sanctuaries;
    return { x: zone.x - radius - 4, y: zone.y + zone.height / 2 };
  },
  edge: ({ state }, radius) => ({ x: radius + 2, y: state.map.height * 0.4 }),
  pash: ({ state }, radius) => ({ x: state.map.center.x + state.map.floor - radius - 6, y: state.map.center.y }),
};

const realPlace = (name) => {
  if (name === 'village') return apexVisit({ classId: 'dagger' });
  if (name !== 'pash') return arena([], { open: false });
  const { game, state, player } = arenaFight({ classId: 'dagger', id: 'pash' });
  const enemy = Object.assign(state.foe, { maxHp: 1e9, hp: 1e9, dormantUntil: Infinity });
  state.updateArea = () => {};
  return { game, state, player, enemy };
};

test('nobody lands in a wall, in water, in a village or off the map', () => {
  for (const name of Object.keys(PLACES)) {
    const setup = realPlace(name);
    const { state, player, game } = setup;
    const random = new SeededRandom(7);
    const enemy = setup.enemy ?? foe(setup, 0);
    Object.assign(enemy, PLACES[name](setup, enemy.radius));
    const dry = (spot) => !state.map.blocksEntity(spot) && !state.water.inWater(spot) && !state.map.sanctuaries.some((zone) => inZone(spot, zone));
    let hits = 0;
    for (let string = 0; string < 20; string++) {
      let spot = null;
      for (let tries = 0; tries < 200 && !spot; tries++) {
        const angle = random.next() * Math.PI * 2;
        const away = 60 + random.next() * 200;
        const wanted = { x: enemy.x + Math.cos(angle) * away, y: enemy.y + Math.sin(angle) * away, radius: player.radius };
        if (dry(wanted)) spot = wanted;
      }
      assert.ok(spot, `${name}: no free place`);
      Object.assign(player, { x: spot.x, y: spot.y, forcedMove: null });
      player.string.reset();
      enemy.angle = random.next() * Math.PI * 2;
      state.camera.follow(player, state.map, 0);
      for (let click = 0; click < 4; click++) {
        const before = enemy.hp;
        tap(setup);
        for (let tick = 0; tick < 21; tick++) {
          wait(setup, 1 / 60);
          assert.ok(dry(player), `${name}: click ${click + 1} of string ${string} is not on free ground`);
        }
        hits += before > enemy.hp ? 1 : 0;
      }
    }
    assert.equal(game.currentState, state);
    assert.ok(hits >= 60, `${name}: only ${hits} of 80 clicks hit`);
  }
});

test('a target that dies in the gap leaves the player on free ground', () => {
  const setup = arena();
  const { player, state } = setup;
  const enemy = foe(setup, 90);
  clicks(setup, 3);
  tap(setup);
  enemy.hp = 0;
  enemy.alive = false;
  wait(setup, 0.4);
  assert.ok(Number.isFinite(player.x) && Number.isFinite(player.y));
  assert.ok(!state.map.blocksEntity(player));
  const next = foe(setup, 80);
  assert.ok(grows(setup, next, () => clicks(setup)) > 0);
});

test('the string never moves the camera by more than 14 px in one step', () => {
  const setup = arena();
  const { state } = setup;
  const enemy = foe(setup, 170);
  wait(setup, 1);
  let last = { x: state.camera.x, y: state.camera.y };
  let most = 0;
  for (let click = 0; click < 12; click++) {
    hold(setup);
    for (let tick = 0; tick < 22; tick++) {
      if (tick === 1) setup.game.input.mouse.buttons.delete('Mouse0');
      wait(setup, 1 / 60);
      most = Math.max(most, Math.hypot(state.camera.x - last.x, state.camera.y - last.y));
      last = { x: state.camera.x, y: state.camera.y };
    }
  }
  release(setup);
  assert.ok(most <= DAGGER_ATTACK.view.most + 1e-6, `${most} px`);
  assert.ok(most > 0 && enemy.hp < enemy.maxHp);
});

const letGo = (setup, seconds) => {
  hold(setup);
  wait(setup, seconds);
  release(setup);
  for (let ticks = 0; setup.player.rush && ticks < 120; ticks++) wait(setup, 1 / 60);
};

test('click 4 fills 12%, and nine of them fill the bar exactly', () => {
  const setup = arena([], { shadows: false });
  foe(setup, 90);
  const { current } = setup.player;
  clicks(setup, 3);
  assert.equal(current.share, 0);
  clicks(setup);
  same(current.share, 0.12);
  current.reset();
  assert.deepEqual(Array.from({ length: 9 }, () => current.gain('last')), [0, 0, 1, 0, 0, 1, 0, 0, 1]);
  assert.equal(current.share, 1);
  assert.equal(current.phase, 3);
  assert.equal(current.full, true);
});

test('a shackled target fills the bar 1.5 times as fast, but a perfect parry does not', () => {
  const { current } = arena().player;
  current.gain('last', { shackled: true });
  same(current.share, 0.18);
  current.gain('perfectParry', { shackled: true });
  same(current.share, 0.31);
});

test('being hit or waiting never empties the bar, dying does', () => {
  const setup = arena([], { current: 0.5 });
  const { player } = setup;
  const enemy = foe(setup, 90);
  for (const type of ['normal', 'red', 'gold', 'blue']) {
    strike(setup, enemy, type);
    player.hp = player.maxHp;
    wait(setup, 2);
  }
  same(player.current.share, 0.5);
  const next = newRun('dagger');
  const before = next.run.player;
  before.current.set(0.5);
  assert.ok(next.saveRun());
  next.reviveRun();
  assert.notEqual(next.run.player, before);
  assert.equal(next.run.player.current.share, 0);
});

test('the heavy spends only the level reached', () => {
  for (const [seconds, damage, left] of [[0.35, 1, 2], [0.55, 2.1, 1], [0.75, 3.4, 0]]) {
    const setup = arena([], { current: 1 });
    const enemy = foe(setup, 150);
    same(grows(setup, enemy, () => letGo(setup, seconds)), damage, `${seconds}s`);
    same(setup.player.current.share, left / 3, `${seconds}s`);
  }
});

test('the heavy reaches 100, 180, 260 and 360 px', () => {
  for (const [current, seconds, reach] of [[0, 0.35, 100], [1 / 3, 0.35, 180], [2 / 3, 0.55, 260], [1, 0.75, 360]]) {
    for (const [away, hits] of [[-3, true], [30, false]]) {
      const setup = arena([], { current });
      const enemy = foe(setup, 200);
      setup.player.lock.take(enemy);
      enemy.x = setup.player.x + reach + away + enemy.radius;
      wait(setup, 1 / 60);
      assert.equal(grows(setup, enemy, () => letGo(setup, seconds)) > 0, hits, `${reach} px, ${away}`);
    }
  }
});

test('without a link it deals 0.5', () => {
  const setup = arena();
  const enemy = foe(setup, 90);
  same(grows(setup, enemy, () => letGo(setup, 0.5)), 0.5);
  assert.equal(setup.player.current.share, 0);
});

test('enemies in the way take 50%', () => {
  for (const [current, seconds, damage] of [[1 / 3, 0.35, 1], [2 / 3, 0.55, 2.1], [1, 0.75, 3.4]]) {
    const setup = arena([], { current });
    const enemy = foe(setup, 170);
    setup.player.lock.take(enemy);
    const other = foe(setup, 105, 8);
    wait(setup, 1 / 60);
    const before = other.hp;
    same(grows(setup, enemy, () => letGo(setup, seconds)), damage);
    assert.ok(other.hp < before, `${damage}`);
    const share = (before - other.hp) / (enemy.maxHp - enemy.hp);
    assert.ok(share > 0.15 && share <= 0.5 + 1e-6, `${share}`);
  }
});

test('the heavy breaks a blue attack', () => {
  const setup = arena([], { current: 1 / 3 });
  const enemy = foe(setup, 120);
  Object.assign(enemy, { attackType: 'blue', attackStyle: 'surge' });
  enemy.beginWindup();
  letGo(setup, 0.35);
  assert.equal(enemy.surgesBroken, 1);
});

test('charging slows the walk to 0.45, and a dash keeps the charge', () => {
  const walk = (charging) => {
    const setup = arena([], { current: 1 });
    setup.game.input.keysDown.add('KeyD');
    if (charging) hold(setup);
    wait(setup, 0.35);
    const from = setup.player.x;
    wait(setup, 0.5);
    setup.game.input.keysDown.delete('KeyD');
    return setup.player.x - from;
  };
  same(walk(true) / walk(false), 0.45, 'walk');
  const setup = arena([], { current: 1 });
  const enemy = foe(setup, 300);
  hold(setup);
  wait(setup, 0.4);
  dash(setup);
  assert.equal(setup.player.heavy.charging, true);
  wait(setup, 0.35);
  same(grows(setup, enemy, () => { release(setup); wait(setup, 0.5); }), 3.4, 'after the dash');
});

test('nothing hurts from the letting go of Black Bolt until the landing', () => {
  const setup = arena([], { current: 1 });
  const { player } = setup;
  const enemy = foe(setup, 250);
  hold(setup);
  wait(setup, 0.75);
  const { hp } = player;
  setup.game.input.mouse.buttons.delete('Mouse0');
  wait(setup, 1 / 60);
  let ticks = 0;
  for (; player.rush; ticks++) {
    for (const type of ['red', 'gold', 'blue', 'normal']) assert.equal(strike(setup, enemy, type).outcome, 'ignored');
    wait(setup, 1 / 60);
  }
  assert.ok(ticks >= 4, `${ticks}`);
  assert.equal(player.hp, hp);
  wait(setup, 0.1);
  assert.equal(strike(setup, enemy, 'red').outcome, 'hit');
});

test('a target that dies before Black Bolt falls leaves the player on free ground', () => {
  const setup = arena([], { current: 1 });
  const { player } = setup;
  const enemy = foe(setup, 250);
  hold(setup);
  wait(setup, 0.75);
  setup.game.input.mouse.buttons.delete('Mouse0');
  wait(setup, 1 / 60);
  enemy.hp = 0;
  enemy.alive = false;
  wait(setup, 1);
  assert.equal(player.rush, null);
  assert.ok(Number.isFinite(player.x) && Number.isFinite(player.y));
  assert.equal(player.beyondHarm, false);
});

test('the bar survives saving', () => {
  const setup = arena([], { current: 0.41 });
  const { player, game } = setup;
  const saved = JSON.parse(JSON.stringify(SnapshotSystem.capturePlayer(player, game.clock)));
  const fresh = arena().player;
  SnapshotSystem.restorePlayer(fresh, saved, 0);
  same(fresh.current.share, 0.41);
  for (const broken of ['full', null, -3, undefined]) {
    fresh.current.set(0.5);
    SnapshotSystem.restorePlayer(fresh, { ...saved, own: { current: broken } }, 0);
    assert.equal(fresh.current.share, 0, `${broken}`);
  }
  SnapshotSystem.restorePlayer(fresh, { ...saved, own: undefined }, 0);
  assert.equal(fresh.current.share, 0);
});

const parry = (setup, enemy, seconds = 0) => {
  guard(setup, seconds);
  assert.equal(strike(setup, enemy, 'gold').outcome, 'defended');
};

const dodge = (setup, enemy, type) => {
  dash(setup);
  assert.equal(strike(setup, enemy, type).outcome, 'avoided');
  wait(setup, 0.25);
};

const ready = (path, options) => {
  const setup = arena(path, { shadows: false, ...options });
  const enemy = foe(setup, 120);
  enemy.angle = Math.PI;
  return { ...setup, enemy };
};

test('a parry changes the next two clicks', () => {
  const setup = ready();
  const { player, enemy } = setup;
  parry(setup, enemy, 0.25);
  same(grows(setup, enemy, () => clicks(setup)), 0.3, 'the throw');
  same(player.current.share, 0);
  same(grows(setup, enemy, () => clicks(setup)), 0.6, 'the stab');
  same(player.current.share, 0.2);
  assert.ok(turnBetween(Math.atan2(player.y - enemy.y, player.x - enemy.x), 0) <= 40, 'behind the enemy');
  assert.equal(player.string.next(setup.game.clock).id, 'right');
});

test('a perfect parry makes it 3 and a whole link', () => {
  const setup = ready();
  const { player, enemy } = setup;
  parry(setup, enemy, 0.1);
  same(player.current.share, 0.13);
  same(enemy.staggerEndsAt - enemy.time, 1);
  clicks(setup);
  same(grows(setup, enemy, () => clicks(setup)), 3);
  same(player.current.share, 0.13 + 1 / 3);
  const plain = ready();
  parry(plain, plain.enemy, 0.25);
  same(plain.enemy.staggerEndsAt - plain.enemy.time, 0.6);
  same(plain.player.current.share, 0);
});

test('the guard gives a dash back and protects for 0.4s', () => {
  const setup = ready();
  const { player, enemy, game } = setup;
  dash(setup);
  wait(setup, 0.6);
  const { dashCharges } = player;
  parry(setup, enemy, 0.25);
  assert.equal(player.dashCharges, dashCharges + 1);
  same(player.guardUntil - game.clock, 0.4);
});

test('any avoided attack arms Reel In, only a perfect one is worth 3', () => {
  for (const [type, damage, share] of [['normal', 0.6, 0.2], ['red', 3, 1 / 3], ['gold', 3, 1 / 3]]) {
    const setup = ready();
    const { player, enemy } = setup;
    dodge(setup, enemy, type);
    same(grows(setup, enemy, () => clicks(setup)), 0.3, type);
    same(grows(setup, enemy, () => clicks(setup)), damage, type);
    same(player.current.share, share, type);
  }
});

test('Reel In reaches 340 px and pulls the player, not the enemy', () => {
  const setup = ready();
  const { player } = setup;
  const { enemy } = setup;
  dodge(setup, enemy, 'normal');
  enemy.x = player.x + 335 + enemy.radius;
  const from = { x: enemy.x, y: enemy.y };
  player.lock.take(enemy);
  same(grows(setup, enemy, () => clicks(setup, 2)), 0.9);
  assert.deepEqual({ x: enemy.x, y: enemy.y }, from);
  assert.ok(TargetLock.gap(player, enemy) < 60, `${TargetLock.gap(player, enemy)}`);
});

test('Reel In does not move Zen either, and a perfect parry holds him for the full second', () => {
  const room = zenRoom(3, { classId: 'dagger', path: [] });
  const { player, boss, game } = room;
  boss.brain.think = () => {};
  Object.assign(boss, { update() {} });
  Object.assign(player, { x: boss.x - 250, y: boss.y });
  player.shadows.leave = () => {};
  player.string.arm('reel', { perfect: true, target: boss }, game.clock);
  const from = { x: boss.x, y: boss.y };
  clicks(room, 2);
  assert.deepEqual({ x: boss.x, y: boss.y }, from);
  assert.ok(TargetLock.gap(player, boss) < 60);
  parry(room, boss, 0.1);
  same(boss.staggerEndsAt - boss.time, 1);
});

test('the follow-up is gone after 2s, and a second success starts it again', () => {
  const late = ready();
  parry(late, late.enemy, 0.25);
  wait(late, 2.05);
  same(grows(late, late.enemy, () => clicks(late)), 0.4);
  const again = ready();
  parry(again, again.enemy, 0.25);
  clicks(again);
  parry(again, again.enemy, 0.25);
  same(grows(again, again.enemy, () => clicks(again)), 0.3, 'the throw again');
  same(grows(again, again.enemy, () => clicks(again)), 0.6);
});

test('a plain success never takes a waiting perfect one away', () => {
  const setup = ready();
  const { enemy } = setup;
  dodge(setup, enemy, 'red');
  strike(setup, enemy, 'normal');
  setup.player.hp = setup.player.maxHp;
  dodge(setup, enemy, 'normal');
  clicks(setup);
  same(grows(setup, enemy, () => clicks(setup)), 3);
});

test('follow-ups hit only the target', () => {
  const setup = ready();
  const { enemy } = setup;
  const other = foe(setup, 125, 45);
  parry(setup, enemy, 0.1);
  same(grows(setup, other, () => clicks(setup, 2)), 0);
});

test('if the enemy is gone before click 2, the string goes on with click 3 on the next target', () => {
  const setup = ready();
  const { enemy, player } = setup;
  parry(setup, enemy, 0.1);
  clicks(setup);
  Object.assign(enemy, { hp: 0, alive: false });
  const next = foe(setup, 70);
  assert.equal(player.current.share, 0.13);
  same(grows(setup, next, () => clicks(setup)), 0.4);
  assert.equal(player.string.index, 3);
});

test('clicks 2 to 4 leave a shadow that repeats 15% after 0.25s', () => {
  const setup = arena();
  const { player } = setup;
  const enemy = foe(setup, 90);
  same(grows(setup, enemy, () => clicks(setup)), 0.4, 'click 1');
  for (const base of [0.4, 0.4, 0.7]) {
    tap(setup);
    wait(setup, 0.18);
    assert.equal(player.shadows.list.length, 1);
    const early = grows(setup, enemy, () => wait(setup, 0.02));
    same(early, 0, 'not before its time');
    same(grows(setup, enemy, () => wait(setup, 0.12)), base * 0.15, `${base}`);
    wait(setup, 0.03);
  }
  same(player.current.share, 0.12 + 3 * 0.015);
});

test('there are never more than two shadows, and a shadow never breaks a blue attack', () => {
  const setup = arena();
  const { player, game, state } = setup;
  const enemy = foe(setup, 90);
  for (let index = 0; index < 5; index++) player.shadows.leave({ id: 'left', multiplier: 1 }, player, enemy, game.clock, 2);
  assert.equal(player.shadows.list.length, 2);
  Object.assign(enemy, { attackType: 'blue', attackStyle: 'surge' });
  enemy.beginWindup();
  player.shadows.update(game.clock + 5, state);
  player.shadows.update(game.clock + 5, state);
  assert.equal(enemy.surgesBroken, 0);
  assert.ok(enemy.surge);
});

test('a shadow whose enemy is gone burns out without hitting anyone', () => {
  const setup = arena();
  const enemy = foe(setup, 90);
  clicks(setup);
  tap(setup);
  wait(setup, 0.17);
  Object.assign(enemy, { hp: 0, alive: false });
  const other = foe(setup, 60, 20);
  same(grows(setup, other, () => wait(setup, 0.5)), 0);
  assert.equal(setup.player.shadows.list.length, 0);
});

const surging = () => {
  const setup = ready([], { current: 0.7 });
  hold(setup);
  wait(setup, 0.9);
  release(setup);
  assert.ok(setup.player.rush, 'Surge is on its way');
  return setup;
};

test('a dash during the own heavy comes at once, avoids the hit, and the paid cuts still land', () => {
  const setup = surging();
  const { player, enemy, game } = setup;
  wait(setup, 0.05);
  const total = grows(setup, enemy, () => {
    dash(setup);
    assert.ok(player.isDashing(game.clock), 'the dash comes in the same tick');
    assert.equal(strike(setup, enemy, 'red').outcome, 'avoided');
    wait(setup, 0.6);
  });
  same(total, 2.1, 'Surge');
  assert.equal(player.rush, null);
  assert.ok(Math.hypot(player.x - enemy.x, player.y - enemy.y) > 60, 'the dash carries the player away');
});

test('the guard and the heal work during the own heavy', () => {
  const guarded = surging();
  guard(guarded);
  assert.equal(strike(guarded, guarded.enemy, 'gold').outcome, 'defended');
  const hurt = surging();
  hurt.player.hp = hurt.player.maxHp * 0.5;
  hurt.game.input.pressed.push({ code: 'KeyZ', time: hurt.game.clock });
  wait(hurt, 1 / 60);
  assert.ok(hurt.player.healSkill.isActive(hurt.game.clock));
});

test('a dash during Black Bolt waits for the landing, because nothing can hurt until then', () => {
  const setup = ready([], { current: 1 });
  const { player, enemy, game } = setup;
  hold(setup);
  wait(setup, 1.7);
  const total = grows(setup, enemy, () => {
    release(setup);
    assert.ok(player.rush?.safe);
    dash(setup);
    let landed = null;
    for (let ticks = 0; ticks < 60 && !player.isDashing(game.clock); ticks++) {
      landed ??= player.rush ? null : ticks;
      wait(setup, 1 / 60);
    }
    assert.ok(player.isDashing(game.clock), 'the dash is not lost');
    wait(setup, 0.3);
  });
  same(total, 3.4, 'Black Bolt');
});

test('someone who stands at the edge of a village can step away with a click', () => {
  const setup = realPlace('village');
  const { state, player } = setup;
  const [zone] = state.map.sanctuaries;
  for (const depth of [2, 8, 16]) {
    Object.assign(player, { x: zone.x - player.radius + depth, y: zone.y + zone.height / 2, forcedMove: null });
    player.string.reset();
    player.nextAttackAt = -Infinity;
    state.camera.follow(player, state.map, 0);
    state.enemies = [];
    const enemy = foe(setup, -170);
    wait(setup, 1 / 60);
    assert.ok(!player.sheltered, 'not in the village yet');
    const from = player.x;
    const before = enemy.hp;
    clicks(setup);
    assert.ok(from - player.x > 60, `${depth} px over the line: moved ${from - player.x} px`);
    assert.ok(enemy.hp < before, `${depth} px over the line: the click hits`);
  }
});

test('a step along a village never leads deeper into it', () => {
  const setup = realPlace('village');
  const { state, player } = setup;
  const [zone] = state.map.sanctuaries;
  Object.assign(player, { x: zone.x - player.radius + 8, y: zone.y + zone.height / 2 });
  for (const [x, y] of [[60, 0], [40, 40], [0, 60]]) {
    const spot = Footwork.ahead(player, Math.atan2(y, x), Math.hypot(x, y), state);
    assert.ok(spot.x <= player.x + 1e-6, `${x}, ${y}: ${spot.x - player.x} px deeper`);
  }
});
