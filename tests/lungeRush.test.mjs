import test from 'node:test';
import assert from 'node:assert/strict';
import { onMap } from './helpers/adventure.mjs';
import { bossRoom } from './helpers/bossRoom.mjs';
import { zenRoom } from './helpers/zenRoom.mjs';
import { run } from './helpers/headless.mjs';
import { Enemy } from '../entities/Enemy.js';
import { StatSystem } from '../systems/StatSystem.js';
import { DungeonSpawner } from '../systems/DungeonSpawner.js';
import { ENEMY_TIERS, ENEMY_BEHAVIOR, DUNGEON_BEHAVIORS } from '../data/enemies.js';
import { DUNGEON_BOSSES } from '../data/dungeonBosses.js';
import { CONFIG } from '../data/config.js';

const { rush } = ENEMY_BEHAVIOR.lunge;
const TICK = 1 / 60;
const near = (actual, expected, slack, message = '') => assert.ok(Math.abs(actual - expected) <= slack, `${message} ${actual} != ${expected}`);

const clearing = (state, player) => {
  state.map.obstacles = [];
  state.water.ponds = [];
  Object.assign(player, { x: state.map.width / 2, y: state.map.height / 2 });
};

const meet = (gap, { tier = 'elite', type = 'red', kind = null } = {}) => {
  const { game, state, player } = onMap(2, 40);
  clearing(state, player);
  const enemy = kind
    ? DungeonSpawner.create(kind, { x: 0, y: 0 }, 40, game.run)
    : new Enemy(tier, StatSystem.enemyTier(tier, ENEMY_TIERS[tier], 40, 2), 40, 0, 0);
  enemy.x = player.x - gap - enemy.radius - player.radius;
  enemy.y = player.y;
  enemy.home = { x: enemy.x, y: enemy.y };
  state.enemies = [enemy];
  enemy.brain?.refocus?.(player);
  Object.assign(enemy, { attackType: type, attackStyle: 'lunge' });
  enemy.faceToward(player);
  enemy.beginWindup();
  const from = { x: enemy.x, y: enemy.y };
  return { game, state, player, enemy, from };
};
const step = ({ game }) => run(game, TICK);
const until = (setup, ready, most = 3) => {
  for (let time = 0; time < most && !ready(); time += TICK) step(setup);
  assert.ok(ready(), 'it happened in time');
};
const lock = (setup) => until(setup, () => setup.enemy.aimLocked);
const lane = ({ enemy }) => Math.hypot(enemy.lungeEnd.x - enemy.x, enemy.lungeEnd.y - enemy.y);
const settle = (setup) => until(setup, () => setup.enemy.state !== 'windup');

test('the red warning shows the full lane however close the player stands', () => {
  for (const gap of [0, 30, 100, 160]) {
    const setup = meet(gap);
    lock(setup);
    near(lane(setup), rush.distance, 0.5, `gap ${gap}`);
  }
  assert.equal(rush.distance, 220);
});

test('white lunges still end where the player stands', () => {
  const setup = meet(60, { type: 'normal' });
  lock(setup);
  near(setup.enemy.lungeEnd.x - setup.from.x, 60 + setup.player.radius, 1);
});

test('the rush reaches the player exactly when the ring closes, and stops against them', () => {
  for (const gap of [0, 40, 120, 190]) {
    const setup = meet(gap);
    const { player, enemy } = setup;
    const full = player.hp;
    until(setup, () => player.hp < full);
    near(enemy.time, enemy.hitAt, TICK * 1.5, `gap ${gap}`);
    settle(setup);
    near(Math.hypot(player.x - enemy.x, player.y - enemy.y), player.radius + enemy.radius, 3, `gap ${gap}`);
    assert.equal(enemy.state, 'recovery');
  }
});

test('a player who walks into the rush is not hit before the ring closes', () => {
  const setup = meet(150);
  const { player, enemy } = setup;
  lock(setup);
  const full = player.hp;
  while (enemy.time < enemy.hitAt - TICK * 2) {
    player.x -= 3;
    step(setup);
    assert.equal(player.hp, full);
    assert.ok(player.x > enemy.x, 'the enemy waits against the body');
  }
  until(setup, () => player.hp < full, 0.1);
});

test('a miss carries the enemy past the player to the end of the lane, with a longer rest', () => {
  const setup = meet(40);
  const { player, enemy, from } = setup;
  lock(setup);
  const full = player.hp;
  player.y += 200;
  settle(setup);
  assert.equal(player.hp, full);
  near(enemy.x - from.x, rush.distance, 1);
  near(enemy.y, from.y, 0.5);
  const rest = enemy.brain?.advance() ?? enemy.tier.recovery;
  near(enemy.recoveryEndsAt - enemy.time, rest + rush.turnaround, TICK * 1.5);
});

test('walking straight back no longer helps: the rush catches up inside the lane', () => {
  const setup = meet(20);
  const { player, enemy } = setup;
  lock(setup);
  const full = player.hp;
  player.x += 90;
  until(setup, () => player.hp < full);
  assert.ok(enemy.time > enemy.hitAt);
  assert.ok(enemy.time <= enemy.hitAt + rush.duration);
  settle(setup);
  near(player.x - enemy.x, player.radius + enemy.radius, 3);
});

test('beyond the end of the lane nothing lands', () => {
  const setup = meet(20);
  const { player } = setup;
  lock(setup);
  const full = player.hp;
  player.x += rush.distance + 60;
  settle(setup);
  run(setup.game, 0.2);
  assert.equal(player.hp, full);
});

test('an invincible player is passed once and not hit again behind', () => {
  const setup = meet(40);
  const { game, player, enemy, from } = setup;
  lock(setup);
  until(setup, () => enemy.time >= enemy.hitAt - 0.05);
  const spot = { x: player.x, y: player.y };
  player.invincibleUntil = game.clock + 0.1;
  player.noteDash(game.clock, player);
  const full = player.hp;
  settle(setup);
  assert.equal(player.hp, full);
  near(enemy.x - from.x, rush.distance, 1);
  assert.ok(Math.hypot(player.x - spot.x, player.y - spot.y) < enemy.radius + player.radius + 40, 'the passing body does not carry the player along');
});

test('the aim never turns once the warning shows', () => {
  const setup = meet(120);
  const { player, enemy } = setup;
  until(setup, () => enemy.isFlashing());
  const { angle } = enemy;
  const end = { ...enemy.lungeEnd };
  while (enemy.state === 'windup') {
    player.y += 4;
    step(setup);
    if (enemy.state === 'windup') assert.deepEqual([enemy.angle, enemy.lungeEnd.x, enemy.lungeEnd.y], [angle, end.x, end.y]);
  }
});

test('a charge from far away keeps its line too, although the rush starts early', () => {
  const { game, state, player, boss } = bossRoom('matt');
  state.map.obstacles = [];
  Object.assign(boss, { x: 160, y: 360 });
  Object.assign(player, { x: 860, y: 360 });
  boss.perform('charge', 0, state);
  until({ game }, () => boss.isFlashing());
  const { angle } = boss;
  const end = { ...boss.lungeEnd };
  while (boss.state === 'windup') {
    player.y += 3;
    run(game, TICK);
    if (boss.state === 'windup') assert.deepEqual([boss.angle, boss.lungeEnd.x, boss.lungeEnd.y], [angle, end.x, end.y]);
  }
});

test('a wall shortens the lane, and the warning says so', () => {
  const setup = meet(20);
  const { state, player, enemy, from } = setup;
  state.map.obstacles = [{ x: from.x + enemy.radius + 130, y: from.y - 200, width: 60, height: 400 }];
  lock(setup);
  near(lane(setup), 130, CONFIG.feel.forcedMoveProbeStep + 1);
  player.y += 200;
  settle(setup);
  near(enemy.x - from.x, 130, CONFIG.feel.forcedMoveProbeStep + 1);
});

test('a parried or stunned enemy drops its rush', () => {
  const setup = meet(100);
  const { enemy } = setup;
  lock(setup);
  enemy.startStun(1);
  enemy.planAttack();
  const spot = enemy.x;
  run(setup.game, 0.6);
  near(enemy.x, spot, 1);
});

test('elites, legends, shieldbearers, Matt and early Zen have the rush; Kiyo and white lunges do not', () => {
  assert.equal(DUNGEON_BEHAVIORS.shieldbearer.lunge.rush.distance, 190);
  assert.equal(CONFIG.boss.behavior.lunge.rush.distance, 360);
  assert.equal(DUNGEON_BOSSES.matt.moves.charge.rush.distance, 760);
  for (const [kind, distance] of [['shieldbearer', 190], ['splitter', 220]]) {
    const setup = meet(10, { kind });
    lock(setup);
    near(lane(setup), distance, 0.5, kind);
  }
  const legend = meet(10, { tier: 'legend' });
  lock(legend);
  near(lane(legend), rush.distance, 0.5);
});

test('Zen on Casual and Challenger rushes the full 360 px, or to the wall', () => {
  for (const difficulty of [1, 2]) {
    const setup = zenRoom(difficulty);
    const { game, state, player, boss } = setup;
    Object.assign(boss, { x: 300, y: 360 });
    Object.assign(player, { x: 300 + boss.radius + player.radius + 20, y: 360 });
    boss.brain.history = [];
    boss.perform('redLunge', 0, state);
    until({ game }, () => boss.aimLocked);
    near(Math.hypot(boss.lungeEnd.x - boss.x, boss.lungeEnd.y - boss.y), 360, 1);
    const full = player.hp;
    until({ game }, () => player.hp < full);
    near(boss.time, boss.hitAt, TICK * 1.5);
    until({ game }, () => boss.state !== 'windup');
    near(Math.hypot(player.x - boss.x, player.y - boss.y), player.radius + boss.radius, 4);
  }
});

test('Matt charges past a player who steps aside, and still crashes into a pillar', () => {
  for (const pillar of [false, true]) {
    const { game, state, player, boss } = bossRoom('matt');
    const { map } = state;
    const y = map.height / 2;
    map.obstacles = pillar ? [{ x: 560, y: y - 150, width: 80, height: 300 }] : [];
    Object.assign(boss, { x: 160, y });
    Object.assign(player, { x: 330, y });
    boss.brain.history = [];
    boss.faceToward(player);
    boss.perform('charge', 0, state);
    until({ game }, () => boss.aimLocked);
    player.y += 260;
    const full = player.hp;
    until({ game }, () => boss.state !== 'windup');
    assert.equal(player.hp, full);
    assert.equal(boss.state, pillar ? 'staggered' : 'recovery');
    if (!pillar) near(Math.hypot(boss.x - 160, boss.y - y), 760, 2);
  }
});
