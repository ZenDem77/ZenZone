import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../data/config.js';
import { Projectile } from '../entities/Projectile.js';
import { GroundHazard } from '../entities/dungeon/GroundHazard.js';
import { CombatSystem } from '../systems/CombatSystem.js';
import { SnapshotSystem } from '../systems/SnapshotSystem.js';
import { press, run } from './helpers/headless.mjs';
import { bossRoom } from './helpers/bossRoom.mjs';
import { lakeVisit, wake } from './helpers/kiyo.mjs';
import { stunned } from './helpers/moonglass.mjs';
import { pashFight, order, stand } from './helpers/pash.mjs';
import { zenRoom } from './helpers/zenRoom.mjs';
import { STEPS, arena, dash, foe, hold, lost, near, openDomain, pressQ, release, tap, wait } from './helpers/dagger.mjs';

const TICK = 1 / 60;
const PATH = STEPS.umbra;
const REACH = 420;
const umbra = (options) => arena(PATH, options);
const same = (value, wanted, name = '', slack = 1e-3) => assert.ok(near(value, wanted, slack), `${name}: ${value} is not ${wanted}`);
const spot = ({ x, y }) => ({ x, y });
const moved = (entity, from) => Math.hypot(entity.x - from.x, entity.y - from.y);
const alive = (setup, x, y = 0, tier = 'elite') => {
  const enemy = foe(setup, x, y, { tier, stays: false });
  Object.assign(enemy, { recoil() {}, angle: Math.atan2(-y, -x) });
  return enemy;
};
const hit = ({ game, state, player }, attacker, attackType) => CombatSystem.resolveHit(attacker, player, { attackType, clock: game.clock, world: state });
const hero = (fight) => {
  fight.player.setPath(PATH, 4);
  fight.player.hp = fight.player.maxHp;
  return fight;
};

const quietFor = ({ game, state }, enemies, seconds, name) => {
  const from = enemies.map(spot);
  for (let left = Math.round(seconds * 60); left > 0; left--) {
    run(game, TICK);
    enemies.forEach((enemy, index) => {
      assert.ok(moved(enemy, from[index]) < 0.5, `${name} moved ${moved(enemy, from[index])}`);
      assert.ok(!['windup', 'busy'].includes(enemy.state), `${name} is in ${enemy.state}`);
      assert.ok(enemy.held, `${name} is held`);
    });
    assert.equal(state.projectiles.filter(({ hits }) => hits === 'player').length, 0, name);
  }
};

test('it needs 42 hits, a target within 340 px, and deals no damage itself', () => {
  const setup = umbra();
  const { player, game } = setup;
  const enemy = foe(setup, 300);
  wait(setup, TICK);
  player.ultimate.gain(41, enemy, game.clock);
  pressQ(setup);
  assert.ok(!player.domain, '41 hits are not enough');
  player.ultimate.gain(1, enemy, game.clock);
  pressQ(setup);
  assert.ok(player.domain, '42 are');
  assert.equal(lost(setup, enemy), 0);
  assert.equal(player.counters.ultimates, 1);
  const far = umbra();
  foe(far, 340 + 60 + 20);
  far.player.ultimate.charge = 1;
  wait(far, TICK);
  pressQ(far);
  assert.ok(!far.player.domain, 'nobody in reach');
  assert.equal(far.player.ultimate.charge, 1, 'nothing is spent');
});

test('everyone inside stands still for 6s and attacks nobody', () => {
  const setup = umbra();
  const enemies = [alive(setup, 200, 40, 'common'), alive(setup, 320, -60), alive(setup, -390, 0, 'common'), alive(setup, 120, 200)];
  wait(setup, 0.4);
  openDomain(setup);
  quietFor(setup, enemies, 5.9, 'an enemy');
  wait(setup, 0.2);
  assert.ok(!setup.player.domain);
  assert.ok(enemies.every(({ held }) => !held));
  const from = spot(enemies[1]);
  Object.assign(setup.player, { x: setup.player.x - 300 });
  wait(setup, 2);
  assert.ok(moved(enemies[1], from) > 20, 'and goes on afterwards');
});

for (const id of ['matt', 'frank', 'qyrie', 'terence']) {
  test(`a dungeon boss stands still too: ${id}`, () => {
    const fight = hero(bossRoom(id, { classId: 'dagger', rank: 'A' }));
    const { game, state, player, boss } = fight;
    boss.dormantUntil = -Infinity;
    Object.assign(player, { x: boss.x - 200, y: boss.y });
    run(game, 0.1);
    for (let left = 240; boss.intangible && left > 0; left--) run(game, TICK);
    Object.assign(player, { x: boss.x - 200, y: boss.y });
    run(game, TICK);
    const { hp } = player;
    openDomain(fight);
    assert.ok(player.domain, id);
    quietFor(fight, [boss], 5.8, id);
    assert.equal(player.hp, hp);
    run(game, 0.3);
    assert.ok(!boss.held);
    assert.ok(state.enemies.includes(boss));
  });
}

test('Pash stands still too, with nothing left in the air', () => {
  const fight = pashFight({ classId: 'dagger', path: PATH });
  const { game, boss, player } = fight;
  stand(fight, 260);
  run(game, 0.05);
  order(fight, 'rising');
  run(game, 0.6);
  openDomain(fight);
  assert.equal(boss.hazards.length, 0);
  assert.equal(boss.waiting.length, 0);
  boss.brain.restUntil = 0;
  quietFor(fight, [boss], 5.8, 'Pash');
  assert.equal(player.hp, player.maxHp);
});

test('Kiyo is held with the head above water, and not under it', () => {
  const visit = lakeVisit({ classId: 'dagger', path: PATH });
  const { game, state, player } = visit;
  wake(visit);
  const { head } = state.lair;
  const reach = () => Object.assign(player, { x: head.x + 200, y: head.y });
  for (let left = 600; head.intangible && left > 0; left--) run(game, TICK);
  reach();
  run(game, TICK);
  openDomain(visit);
  assert.ok(player.domain);
  assert.ok(head.held);
  quietFor(visit, [head], 5, 'Kiyo');
  run(game, 1.5);
  assert.ok(!head.held);
  head.perform('erupt', 0, state);
  assert.ok(head.intangible);
  player.ultimate.domain.open(player, game.clock, state);
  run(game, TICK);
  assert.ok(!head.held, 'under water he cannot be held');
});

test('Zen is held for the full 6s', () => {
  const room = zenRoom(3, { classId: 'dagger', path: PATH, level: 80 });
  const { game, player, boss } = room;
  Object.assign(boss, { dormantUntil: -Infinity });
  Object.assign(player, { x: boss.x - 200, y: boss.y });
  boss.brain.restUntil = 0;
  run(game, 0.2);
  openDomain(room);
  assert.ok(boss.held);
  quietFor(room, [boss], 5.9, 'Zen');
  assert.equal(player.hp, player.maxHp);
});

test('attacks that had begun are gone, and a blue one counts as broken', () => {
  const setup = umbra();
  const { state } = setup;
  const red = alive(setup, 200);
  const blue = alive(setup, 200, 120);
  wait(setup, TICK);
  for (const enemy of [red, blue]) enemy.cancelAttack();
  assert.ok(red.forceAttack(state, 'red', 'lunge'));
  assert.ok(blue.forceAttack(state, 'blue', 'surge'));
  wait(setup, 0.1);
  assert.equal(red.state, 'windup');
  assert.ok(blue.surge);
  openDomain(setup);
  assert.equal(red.state, 'chasing');
  assert.equal(blue.surge, null);
  assert.equal(blue.surgesBroken, 1);
  wait(setup, 3);
  assert.equal(setup.player.hp, setup.player.maxHp);
});

test('hazards of held bosses are gone, and shots vanish at the edge', () => {
  const fight = hero(bossRoom('matt', { classId: 'dagger' }));
  const { game, state, player, boss } = fight;
  boss.dormantUntil = -Infinity;
  Object.assign(player, { x: boss.x - 200, y: boss.y });
  run(game, TICK);
  boss.hazards.push(new GroundHazard(boss, { x: player.x, y: player.y, radius: 200, delay: 0.8, type: 'red', sound: 'rootErupt' }));
  openDomain(fight);
  assert.equal(boss.hazards.length, 0);
  const setup = umbra();
  foe(setup, 200);
  wait(setup, TICK);
  openDomain(setup);
  const { x, y } = setup.player;
  const shot = new Projectile({ x: x - 700, y, angle: 0, speed: 600, radius: 10, lifetime: 5, owner: foe(setup, 900), hits: 'player', color: '#fff', attackType: 'red' });
  setup.state.projectiles.push(shot);
  let nearest = Infinity;
  for (let left = 120; left > 0; left--) {
    wait(setup, TICK);
    if (setup.state.projectiles.includes(shot)) nearest = Math.min(nearest, Math.hypot(shot.x - x, shot.y - y));
  }
  assert.ok(!setup.state.projectiles.includes(shot));
  assert.ok(nearest >= REACH - 1, `${nearest}`);
  assert.equal(setup.player.hp, setup.player.maxHp);
});

test('nothing hurts the player inside', () => {
  const setup = umbra();
  const { player, game, state } = setup;
  const enemy = foe(setup, 200);
  const outside = foe(setup, 900);
  wait(setup, TICK);
  openDomain(setup);
  for (const type of ['normal', 'red', 'gold', 'blue']) {
    for (const from of [enemy, outside]) assert.equal(hit(setup, from, type).outcome, 'ignored', type);
  }
  const hazard = new GroundHazard(outside, { x: player.x, y: player.y, radius: 200, delay: 0.1, type: 'red', sound: 'rootErupt' });
  for (let left = 30; left > 0; left--) hazard.update(TICK, game.clock, state);
  player.poison.add(game.clock);
  player.poison.add(game.clock);
  wait(setup, 3);
  assert.equal(player.hp, player.maxHp);
  assert.ok(!player.isStaggered(game.clock));
  wait(setup, 3.2);
  assert.ok(!player.domain);
  assert.equal(hit(setup, enemy, 'red').outcome, 'hit');
});

test('the player cannot walk, dash or parry, and can attack and charge', () => {
  const setup = umbra({ current: 1 });
  const { player, game } = setup;
  const enemy = foe(setup, 200);
  wait(setup, TICK);
  openDomain(setup);
  const from = spot(player);
  game.input.keysDown.add('KeyD');
  wait(setup, 0.5);
  dash(setup);
  wait(setup, 0.3);
  assert.equal(player.dashCharges, CONFIG.dash.charges);
  press(game, 'Space');
  wait(setup, TICK);
  assert.ok(!player.defend);
  game.input.keysDown.delete('KeyD');
  tap(setup);
  wait(setup, 0.3);
  assert.ok(lost(setup, enemy) > 0, 'a click cuts');
  const before = lost(setup, enemy);
  hold(setup);
  wait(setup, 1.4);
  assert.ok(player.heavy.charging);
  game.input.mouse.buttons.delete('Mouse0');
  wait(setup, 0.4);
  same(lost(setup, enemy) - before, 3.4 * 1.2, 'Black Bolt');
  same(player.current.share, 0, 'three links are spent');
  assert.equal(moved(player, from), 0, 'the player never moves');
});

test('the target takes 20% more, Zen too', () => {
  const setup = umbra();
  const enemy = foe(setup, 200);
  wait(setup, TICK);
  const deals = (fight, target) => {
    const before = lost(fight, target);
    fight.player.pierce(target, 1, {}, fight.game.clock, fight.state);
    return lost(fight, target) - before;
  };
  same(deals(setup, enemy), 1);
  openDomain(setup);
  same(deals(setup, enemy), 1.2);
  const room = zenRoom(3, { classId: 'dagger', path: PATH, level: 80 });
  room.boss.dormantUntil = -Infinity;
  Object.assign(room.player, { x: room.boss.x - 200, y: room.boss.y });
  run(room.game, 0.05);
  const plain = deals(room, room.boss);
  openDomain(room);
  same(deals(room, room.boss) / plain, 1.2, 'Zen');
});

test('who comes up, is called or splits off inside is held at once, who is outside stays outside', () => {
  const setup = umbra();
  const { state, player } = setup;
  foe(setup, 200);
  const under = alive(setup, 250, 100);
  let burrowed = true;
  Object.defineProperty(under, 'intangible', { get: () => burrowed });
  const outside = [alive(setup, 700), alive(setup, -640, 0, 'common'), alive(setup, 0, 560)];
  wait(setup, TICK);
  openDomain(setup);
  assert.ok(!under.held);
  burrowed = false;
  wait(setup, TICK);
  assert.ok(under.held, 'who comes up is held');
  const called = alive(setup, -200, 60);
  wait(setup, TICK);
  assert.ok(called.held, 'who appears inside is held');
  for (let left = 240; left > 0; left--) {
    wait(setup, TICK);
    for (const enemy of outside) {
      assert.ok(!enemy.held);
      assert.ok(Math.hypot(enemy.x - player.x, enemy.y - player.y) >= REACH + enemy.radius - 1, 'nobody comes in');
    }
  }
  assert.ok(state.enemies.length === 6);
});

test('it does not open while Zen prepares Worldfall, and the charge stays', () => {
  const room = zenRoom(3, { classId: 'dagger', path: PATH, level: 80 });
  const { game, state, player, boss } = room;
  boss.dormantUntil = -Infinity;
  Object.assign(player, { x: boss.x - 200, y: boss.y });
  boss.brain.restUntil = Infinity;
  run(game, 0.05);
  boss.hp = boss.maxHp * 0.45;
  boss.ultimate.charge = 1;
  boss.ultimate.ready = true;
  state.warnOfWorldEnd = () => {};
  assert.ok(boss.ultimate.begin(state));
  player.ultimate.charge = 1;
  pressQ(room);
  assert.ok(!player.domain);
  assert.ok(!boss.held);
  assert.equal(player.ultimate.charge, 1);
  assert.equal(player.counters.ultimates, 0);
});

test('Zen does not fall below 5% inside before he used Worldfall', () => {
  const room = zenRoom(3, { classId: 'dagger', path: PATH, level: 80 });
  const { game, state, player, boss } = room;
  Object.defineProperty(state, 'worldEndPromised', { get: () => true });
  Object.defineProperty(state, 'worldEndReady', { get: () => true });
  boss.dormantUntil = -Infinity;
  Object.assign(player, { x: boss.x - 200, y: boss.y });
  boss.brain.restUntil = Infinity;
  run(game, 0.05);
  openDomain(room);
  boss.hp = boss.maxHp * 0.06;
  player.pierce(boss, 500, {}, game.clock, state);
  assert.ok(near(boss.hp, boss.maxHp * 0.05, 1), `${boss.hp / boss.maxHp}`);
  run(game, 1);
  assert.ok(player.domain, 'it stays open');
  assert.ok(!boss.ultimate.casting);
});

test('a phase change and a full break bar wait until it closes', () => {
  const fight = hero(bossRoom('matt', { classId: 'dagger', rank: 'A' }));
  const { game, player, boss } = fight;
  boss.dormantUntil = -Infinity;
  assert.ok(boss.rules.phases > 1);
  Object.assign(player, { x: boss.x - 200, y: boss.y });
  run(game, TICK);
  openDomain(fight);
  boss.hp = boss.maxHp * 0.4;
  boss.gauge.value = 1;
  run(game, 4);
  assert.equal(boss.phase, 1);
  assert.ok(!boss.collapsed);
  run(game, 2.2);
  assert.ok(!player.domain);
  assert.ok(boss.collapsed, 'then he breaks');
  boss.brain.restUntil = 0;
  for (let left = 900; boss.phase === 1 && left > 0; left--) run(game, TICK);
  assert.equal(boss.phase, 2, 'and then he changes');
});

test('the safe stun of Moonglass is not longer, and the player stays safe when it ends inside', () => {
  const fight = stunned({ classId: 'dagger', path: PATH, id: 'pash', level: 75 });
  const { game, state, player, boss, stun } = fight;
  player.nextAttackAt = -Infinity;
  const ends = boss.collapseEndsAt;
  for (let left = 1200; ends - boss.time > 2 && left > 0; left--) run(game, TICK);
  openDomain(fight);
  assert.ok(player.domain && stun.active);
  const from = spot(player);
  run(game, 2.1);
  assert.ok(!stun.active, 'it ends on time');
  same(boss.collapseEndsAt, ends, 'the stun is as long as before');
  assert.ok(boss.held);
  run(game, 0.9);
  assert.equal(CombatSystem.resolveHit(boss, player, { attackType: 'red', clock: game.clock, world: state }).outcome, 'ignored');
  assert.equal(moved(player, from), 0, 'nobody is pushed away');
  run(game, 3.4);
  assert.ok(!player.domain);
  assert.ok(!player.beyondHarm);
  player.guardUntil = -Infinity;
  assert.equal(CombatSystem.resolveHit(boss, player, { attackType: 'red', clock: game.clock, world: state }).outcome, 'hit');
});

test('it closes when nobody is left, on death, on leaving, and when the boss dies', () => {
  const closed = ({ player, state }, enemies, name) => {
    assert.ok(!player.domain, name);
    assert.ok([...enemies, ...state.enemies].every(({ held }) => !held), `${name}: nobody is held`);
    assert.ok(player.captor === null, `${name}: the player is free`);
    assert.equal(player.beyondHarm, false, name);
  };
  const open = (...places) => {
    const setup = umbra();
    const enemies = places.map((x) => foe(setup, x));
    wait(setup, TICK);
    openDomain(setup);
    return { setup, enemies };
  };
  const one = open(200, 260);
  one.enemies[0].alive = false;
  wait(one.setup, 0.1);
  assert.ok(one.setup.player.domain, 'one is still there');
  one.enemies[1].alive = false;
  wait(one.setup, 0.05);
  closed(one.setup, one.enemies, 'nobody is left');
  const left = open(200);
  left.setup.player.resetMotion();
  closed(left.setup, left.enemies, 'leaving');
  const died = open(200);
  died.setup.player.hp = 0;
  wait(died.setup, 0.05);
  closed(died.setup, died.enemies, 'death');
  const fight = hero(bossRoom('frank', { classId: 'dagger' }));
  fight.boss.dormantUntil = -Infinity;
  Object.assign(fight.player, { x: fight.boss.x - 200, y: fight.boss.y });
  run(fight.game, TICK);
  openDomain(fight);
  fight.player.pierce(fight.boss, 1e6, {}, fight.game.clock, fight.state);
  run(fight.game, 0.05);
  assert.ok(!fight.boss.alive);
  closed(fight, [fight.boss], 'the boss is dead');
});

test('the cooldown of 30s starts when it closes, and damage inside does not charge', () => {
  const setup = umbra();
  const { player, game } = setup;
  const enemy = foe(setup, 200);
  wait(setup, TICK);
  openDomain(setup);
  player.pierce(enemy, 20, {}, game.clock, setup.state);
  assert.equal(player.ultimate.charge, 0);
  enemy.alive = false;
  wait(setup, 0.05);
  assert.ok(!player.domain);
  same(player.ultimate.cooldownRemaining(game.clock), 30, 'after an early end', 0.1);
  const other = foe(setup, 200);
  wait(setup, TICK);
  player.pierce(other, 1, {}, game.clock, setup.state);
  same(player.ultimate.charge, 1 / 42, 'outside it charges again');
});

test('an open domain survives saving with its time left', () => {
  const setup = umbra();
  const enemy = foe(setup, 200);
  wait(setup, TICK);
  openDomain(setup);
  wait(setup, 2);
  const data = JSON.parse(JSON.stringify(SnapshotSystem.capturePlayer(setup.player, setup.game.clock)));
  const later = umbra();
  const found = foe(later, 0);
  Object.assign(found, { x: enemy.x, y: enemy.y });
  SnapshotSystem.restorePlayer(later.player, data, later.game.clock);
  wait(later, TICK);
  assert.ok(later.player.domain);
  assert.ok(found.held);
  same(later.player.domain.left(later.game.clock), 4, 'the time left', 0.1);
  wait(later, 4.1);
  assert.ok(!later.player.domain && !found.held);
  same(later.player.ultimate.cooldownRemaining(later.game.clock), 30, 'the cooldown', 0.2);
  assert.ok(later.player.captor === null);
});

test('a class change while it is open lets everyone go', () => {
  const setup = umbra();
  const enemy = foe(setup, 200);
  wait(setup, TICK);
  openDomain(setup);
  setup.player.setPath(PATH, 4);
  assert.ok(setup.player.domain, 'a small upgrade keeps it open');
  setup.player.setPath(STEPS.stormbound, 2);
  assert.ok(!enemy.held);
  assert.ok(setup.player.captor === null);
  assert.equal(setup.player.beyondHarm, false);
});

test('a second enemy can become the target inside, nobody outside can', () => {
  const setup = umbra();
  const { player, game, state } = setup;
  const enemy = foe(setup, 150);
  const other = foe(setup, -380);
  const outside = foe(setup, 500);
  wait(setup, TICK);
  openDomain(setup);
  assert.ok(player.lock.target === enemy);
  player.lock.pick(player, other, state);
  wait(setup, TICK);
  assert.ok(player.lock.target === other);
  player.lock.pick(player, outside, state);
  wait(setup, TICK);
  assert.ok(player.lock.target !== outside);
  Object.assign(game.input.mouse, state.camera.worldToScreen(outside));
  wait(setup, 0.5);
  assert.ok(player.lock.target !== outside, 'pointing at it does nothing');
});

test('a strong attack inside finds nobody to hit when the only enemy cannot be touched', () => {
  const setup = umbra();
  const { player } = setup;
  const enemy = foe(setup, 150);
  wait(setup, TICK);
  openDomain(setup);
  wait(setup, 0.3);
  Object.defineProperty(enemy, 'intangible', { value: true });
  hold(setup);
  wait(setup, 0.6);
  release(setup);
  assert.ok(player.domain);
  assert.ok(!player.lock.target);
  assert.equal(lost(setup, enemy), 0);
});

test('after another scene let the player go, the domain holds them again', () => {
  const setup = umbra();
  const { player } = setup;
  foe(setup, 150);
  wait(setup, TICK);
  openDomain(setup);
  const scene = {};
  player.seize(scene);
  wait(setup, TICK);
  assert.ok(player.captor === scene, 'never taken from a running scene');
  player.letGo(scene);
  wait(setup, TICK);
  assert.ok(player.captor === player.domain);
  const { x, y } = player;
  setup.game.input.keysDown.add('KeyD');
  wait(setup, 0.3);
  assert.deepEqual(spot(player), { x, y });
});

test('loading holds an enemy again that stood on the very edge', () => {
  const setup = umbra();
  const enemy = foe(setup, 200);
  wait(setup, TICK);
  openDomain(setup);
  const data = JSON.parse(JSON.stringify(SnapshotSystem.capturePlayer(setup.player, setup.game.clock)));
  const later = umbra();
  const found = foe(later, 0);
  const far = foe(later, 0);
  Object.assign(found, { x: setup.player.x + REACH + enemy.radius + 6, y: setup.player.y });
  Object.assign(far, { x: setup.player.x - REACH - enemy.radius - 40, y: setup.player.y });
  SnapshotSystem.restorePlayer(later.player, data, later.game.clock);
  wait(later, TICK);
  assert.ok(later.player.domain, 'one step away does not end it');
  assert.ok(found.held);
  assert.ok(!far.held);
});

test('whoever is carried out of the domain by another scene ends it', () => {
  const setup = umbra();
  const { player } = setup;
  const enemy = foe(setup, 150);
  wait(setup, TICK);
  openDomain(setup);
  player.x += REACH + 60;
  wait(setup, TICK);
  assert.ok(!player.domain);
  assert.ok(!enemy.held);
  assert.ok(player.captor === null);
});
