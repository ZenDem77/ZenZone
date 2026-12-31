import test from 'node:test';
import assert from 'node:assert/strict';
import { newRun, press, run } from './helpers/headless.mjs';
import { EMBER, TIDE, aim, arena, bolt, foe, heavy, lost, wait } from './helpers/mage.mjs';
import { CLASSES } from '../data/classes.js';
import { CONFIG } from '../data/config.js';
import { DUNGEON_RANKS } from '../data/dungeons.js';
import { CombatSystem } from '../systems/CombatSystem.js';
import { ElementSystem } from '../systems/ElementSystem.js';
import { SnapshotSystem } from '../systems/SnapshotSystem.js';

const near = (actual, expected, message = '') => assert.ok(Math.abs(actual - expected) < 1e-6 * Math.max(1, Math.abs(expected)), `${message} ${actual} != ${expected}`);
const stacks = (enemy, kind) => ElementSystem.stacks(enemy, kind);
const give = (setup, enemy, count) => setup.player.elements.add(enemy, count, setup.state);
const cast = CONFIG.skillCast.windup + 1 / 30;
const skill = (setup, x, y = 0) => {
  const point = setup.state.camera.worldToScreen({ x: setup.player.x + x, y: setup.player.y + y });
  Object.assign(setup.game.input.mouse, point);
  press(setup.game, 'KeyE');
};
const aimed = (setup, x, y = 0) => {
  const { game, player, state } = setup;
  Object.assign(game.input.mouse, state.camera.worldToScreen({ x: player.x + x, y: player.y + y }));
  game.input.keysDown.add('KeyE');
  press(game, 'KeyE');
  run(game, 0.3);
  Object.assign(game.input.mouse, state.camera.worldToScreen({ x: player.x + x, y: player.y + y }));
  game.input.keysDown.delete('KeyE');
  run(game, 1 / 60);
};
const gold = (setup, enemy) => {
  setup.player.defend = { stance: true, elapsed: 0 };
  return CombatSystem.resolveHit(enemy, setup.player, { attackType: 'gold', clock: setup.game.clock, world: setup.state });
};

test('the Mage is fourth, and the special classes come last', () => {
  assert.deepEqual(CLASSES.map(({ name }) => name), ['Swordsman', 'Archer', 'Summoner', 'Mage', 'Ronin', 'Reaper', 'Assassin']);
});

test('each bolt leaves a mark, three at most, and they fade after 4 seconds', () => {
  const setup = arena();
  const enemy = foe(setup, 120);
  for (let shot = 1; shot <= 4; shot++) {
    bolt(setup, 120);
    wait(setup, 0.3);
    near(lost(setup, enemy), shot);
    assert.equal(stacks(enemy, 'mark'), Math.min(3, shot));
  }
  wait(setup, 3.6);
  assert.equal(stacks(enemy, 'mark'), 3);
  wait(setup, 0.5);
  assert.equal(stacks(enemy, 'mark'), 0);
});

test('a bolt stops at the first enemy and flies 260 px', () => {
  const setup = arena();
  const [first, second, far] = [foe(setup, 120), foe(setup, 220), foe(setup, 0, 380)];
  bolt(setup, 120);
  bolt(setup, 0, 380);
  wait(setup, 0.8);
  near(lost(setup, first), 1);
  assert.equal(lost(setup, second), 0);
  assert.equal(lost(setup, far), 0);
});

test('Arcane Burst hits for x0.8 plus x0.55 for each mark it uses up', () => {
  const setup = arena();
  const [marked, bare, outside] = [foe(setup, 200), foe(setup, 200, 70), foe(setup, 200, 190)];
  give(setup, marked, 3);
  give(setup, outside, 2);
  heavy(setup, 200);
  near(lost(setup, marked), 2.45);
  near(lost(setup, bare), 0.8);
  assert.equal(lost(setup, outside), 0);
  assert.equal(stacks(marked, 'mark'), 0);
  assert.equal(stacks(outside, 'mark'), 2);
  heavy(setup, 200, 0, 0);
  near(lost(setup, bare), 1.1);
});

test('Blink moves 160 px the way you walk or away, fills the attacker and readies the heavy attack', () => {
  for (const [input, expected] of [[{ x: 0, y: 1 }, { x: 0, y: 160 }], [{ x: 0, y: 0 }, { x: -160, y: 0 }]]) {
    const setup = arena();
    const { player, state, game } = setup;
    const enemy = foe(setup, 60);
    const from = { x: player.x, y: player.y };
    player.moveInput = input;
    player.dashCharges = 0;
    player.heavy.cooldownEndsAt = game.clock + 4;
    assert.equal(gold(setup, enemy).outcome, 'defended');
    near(player.x - from.x, expected.x);
    near(player.y - from.y, expected.y);
    assert.equal(stacks(enemy, 'mark'), 3);
    assert.equal(player.heavy.isReady(game.clock), true);
    assert.equal(player.dashCharges, 1);
    assert.equal(state.timeScale(game.clock), 1);
    assert.equal(player.isInvincible(game.clock + 0.3), true);
    assert.equal(player.hp, player.maxHp);
  }
});

test('Blink stops at rocks', () => {
  const setup = arena();
  const { player, state } = setup;
  const wall = player.x - 70;
  state.map.blocksEntity = ({ x }) => x < wall;
  gold(setup, foe(setup, 60));
  assert.ok(player.x >= wall && player.x < wall + 12);
});

test('a burn deals x0.1 each second for 3 seconds, and does not keep you in combat', () => {
  const setup = arena(EMBER.slice(0, 1));
  const { player } = setup;
  const enemy = foe(setup, 200);
  give(setup, enemy, 3);
  player.lastCombatAt = -Infinity;
  wait(setup, 0.9);
  assert.equal(lost(setup, enemy), 0);
  wait(setup, 0.2);
  near(lost(setup, enemy), 0.3);
  wait(setup, 2);
  near(lost(setup, enemy), 0.9);
  assert.equal(stacks(enemy, 'burn'), 0);
  assert.equal(player.lastCombatAt, -Infinity);
  bolt(setup, 200);
  wait(setup, 0.4);
  near(lost(setup, enemy), 1.75);
  assert.equal(stacks(enemy, 'burn'), 1);
});

test('lightning explodes burning enemies, jumps to four more, and explosions never set off explosions', () => {
  const setup = arena(EMBER.slice(0, 1));
  const line = [0, 1, 2, 3, 4, 5].map((index) => foe(setup, 200 + index * 200));
  const beside = foe(setup, 200, 105);
  line.forEach((enemy) => give(setup, enemy, 2));
  heavy(setup, 200);
  near(lost(setup, line[0]), 1 + 1.2);
  near(lost(setup, beside), 1 + 0.5);
  assert.equal(lost(setup, line[1]), 0);
  assert.equal(stacks(line[0], 'burn'), 0);
  wait(setup, 0.5);
  line.slice(1, 5).forEach((enemy) => { near(lost(setup, enemy), 1.2); assert.equal(stacks(enemy, 'burn'), 0); });
  assert.equal(lost(setup, line[5]), 0);
  assert.equal(stacks(line[5], 'burn'), 2);
});

test('two burning enemies side by side explode once each', () => {
  const setup = arena(EMBER.slice(0, 1));
  const pair = [foe(setup, 200, -40), foe(setup, 200, 40)];
  pair.forEach((enemy) => give(setup, enemy, 3));
  heavy(setup, 200);
  wait(setup, 0.6);
  pair.forEach((enemy) => near(lost(setup, enemy), 1 + 1.8 + 0.75));
});

test('Wildfire Heart passes the burns to the two nearest, three with Hungry Flames', () => {
  for (const [minors, count] of [[0, 2], [1, 3]]) {
    const setup = arena(EMBER.slice(0, 1), { minors });
    const dying = foe(setup, 200, 0, { hp: 1 });
    const others = [60, 90, 120, 150].map((y) => foe(setup, 200, y));
    const away = foe(setup, 200, 320);
    give(setup, dying, 2);
    wait(setup, 1.1);
    assert.equal(dying.alive, false);
    assert.deepEqual(others.map((enemy) => stacks(enemy, 'burn')), [0, 1, 2, 3].map((index) => (index < count ? 2 : 0)));
    assert.equal(stacks(away, 'burn'), 0);
  }
});

test('Long Fuse lets lightning jump 300 px', () => {
  for (const [minors, reached] of [[1, false], [2, true]]) {
    const setup = arena(EMBER.slice(0, 1), { minors });
    const [first, second] = [foe(setup, 200), foe(setup, 480)];
    [first, second].forEach((enemy) => give(setup, enemy, 1));
    heavy(setup, 200);
    wait(setup, 0.3);
    assert.equal(lost(setup, second) > 0, reached);
  }
});

test('soaks slow by 10% each, and ice freezes for half a second per soak', () => {
  for (const count of [1, 2, 3]) {
    const setup = arena(TIDE.slice(0, 1));
    const enemy = foe(setup, 200);
    give(setup, enemy, count);
    near(enemy.terrainSpeed(setup.state), 1 - 0.1 * count);
    heavy(setup, 200);
    near(lost(setup, enemy), 1);
    assert.equal(stacks(enemy, 'ice'), count);
    assert.equal(enemy.state, 'staggered');
    near(enemy.staggerDuration, 0.5 * count);
    wait(setup, 0.5 * count - 0.05);
    assert.equal(enemy.state, 'staggered');
    wait(setup, 0.15);
    assert.notEqual(enemy.state, 'staggered');
  }
});

test('the next hit shatters the ice for x2.5 and x0.8 around it, and frees the enemy', () => {
  const setup = arena(TIDE.slice(0, 1));
  const [frozen, beside, away] = [foe(setup, 200), foe(setup, 200, 125), foe(setup, 200, 260)];
  give(setup, frozen, 3);
  heavy(setup, 200);
  const before = [frozen, beside, away].map((enemy) => lost(setup, enemy));
  bolt(setup, 200);
  wait(setup, 0.4);
  near(lost(setup, frozen) - before[0], 0.95 + 2.5);
  near(lost(setup, beside) - before[1], 0.8);
  near(lost(setup, away) - before[2], 0);
  assert.equal(stacks(frozen, 'ice'), 0);
  assert.notEqual(frozen.state, 'staggered');
  assert.equal(stacks(frozen, 'soak'), 1);
});

test('fewer soaks shatter for a third less each, and Sharp Shards reaches 140 px', () => {
  const setup = arena(TIDE.slice(0, 1), { minors: 1 });
  const [frozen, beside] = [foe(setup, 200), foe(setup, 200, 150)];
  give(setup, frozen, 1);
  heavy(setup, 200);
  const before = lost(setup, frozen);
  bolt(setup, 200);
  wait(setup, 0.4);
  near(lost(setup, frozen) - before, 0.95 + 2.5 / 3);
  near(lost(setup, beside), 0.8 / 3);
});

test('a thawed enemy is not held again for 4 seconds, but its ice still shatters', () => {
  const setup = arena(TIDE.slice(0, 1), { minors: 2 });
  const enemy = foe(setup, 200);
  const freeze = () => { give(setup, enemy, 3); heavy(setup, 200); };
  freeze();
  near(enemy.staggerDuration, 2);
  bolt(setup, 200);
  wait(setup, 0.6);
  freeze();
  near(enemy.staggerDuration, CONFIG.combat.hitEffects.heavy.stagger);
  assert.equal(stacks(enemy, 'ice'), 3);
  const before = lost(setup, enemy);
  bolt(setup, 200);
  wait(setup, 0.4);
  near(lost(setup, enemy) - before, 0.95 + 2.5);
  wait(setup, 3.8);
  freeze();
  near(enemy.staggerDuration, 2);
});

test('bosses freeze half as long, wait 10 seconds, and keep their blue ring', () => {
  const setup = arena(TIDE.slice(0, 1));
  const enemy = foe(setup, 200);
  enemy.tierId = 'boss';
  give(setup, enemy, 3);
  heavy(setup, 200);
  near(enemy.staggerDuration, 0.75);
  wait(setup, 6);
  give(setup, enemy, 3);
  heavy(setup, 200);
  near(enemy.staggerDuration, CONFIG.combat.hitEffects.heavy.stagger);
  wait(setup, 5.2);
  const { elements } = setup.player;
  enemy.surge = { strike: () => false, settings: {} };
  give(setup, enemy, 3);
  elements.freeze(enemy, 3, 1.5, setup.game.clock, setup.state);
  assert.notEqual(enemy.state, 'staggered');
  assert.ok(enemy.surge);
});

test('elements end when the weapon is laid down, the area changes or the class changes', () => {
  const setup = arena(EMBER.slice(0, 1));
  const enemy = foe(setup, 200);
  for (const end of [() => setup.player.resetMotion(), () => setup.player.setPath(TIDE.slice(0, 1))]) {
    give(setup, enemy, 2);
    assert.ok(enemy.element);
    end();
    assert.ok(!enemy.element);
  }
});

test('burns, ice and its wait survive a saved moment', () => {
  const setup = arena(TIDE.slice(0, 1));
  const enemy = foe(setup, 200);
  give(setup, enemy, 3);
  heavy(setup, 200);
  wait(setup, 0.5);
  const data = JSON.parse(JSON.stringify(SnapshotSystem.captureEnemy(enemy)));
  const copy = SnapshotSystem.restoreEnemy(foe(setup, 200, 50), data);
  assert.equal(stacks(copy, 'ice'), 3);
  assert.equal(copy.state, 'staggered');
  near(copy.staggerEndsAt - copy.time, enemy.staggerEndsAt - enemy.time);
  near(copy.iceRest, enemy.iceRest);
  for (const bad of [null, 4, { kind: 'mud', stacks: 3, left: 2 }, { kind: 'burn', stacks: 'x', left: 2 }, { kind: 'burn', stacks: 2, left: -1 }]) {
    const other = foe(setup, 100, 50);
    ElementSystem.load(other, bad);
    assert.ok(!other.element);
  }
});

test('Wildfire burns whoever stands in it for 5 seconds', () => {
  const setup = arena(EMBER.slice(0, 2));
  const [inside, end, past] = [foe(setup, 200), foe(setup, 200, 150), foe(setup, 200, 230)];
  skill(setup, 200);
  run(setup.game, cast + 0.6);
  assert.ok(setup.player.pathSkill.wall);
  assert.equal(stacks(inside, 'burn'), 2);
  assert.ok(lost(setup, end) > 0);
  assert.equal(lost(setup, past), 0);
  wait(setup, 5);
  assert.equal(setup.player.pathSkill.wall, null);
  wait(setup, 3.2);
  assert.ok(lost(setup, inside) > 1.5 + 0.1 * 3 * 6 && lost(setup, inside) < 1.5 + 0.1 * 3 * 8.1, `${lost(setup, inside)}`);
});

test('lightning that touches Wildfire blows the whole wall up once for x2, x2.6 with Powder Line', () => {
  for (const [minors, blast] of [[0, 2], [4, 2.6]]) {
    const setup = arena(EMBER.slice(0, 2), { minors });
    skill(setup, 200);
    run(setup.game, cast + 0.1);
    const far = foe(setup, 270, -150);
    heavy(setup, 200, 60);
    assert.equal(setup.player.pathSkill.wall, null);
    near(lost(setup, far), blast);
    heavy(setup, 200, 60);
    near(lost(setup, far), blast);
  }
});

test('Undertow pulls enemies together for x2 and leaves 3 soaks, but never moves a boss', () => {
  const setup = arena(TIDE.slice(0, 2));
  const [small, boss] = [foe(setup, 340), foe(setup, 200, 140)];
  boss.tierId = 'boss';
  Object.defineProperty(boss, 'controlShare', { value: 0.5 });
  const spot = { x: boss.x, y: boss.y };
  aimed(setup, 200);
  run(setup.game, cast + 2.6);
  near(lost(setup, small), 2);
  near(lost(setup, boss), 2);
  assert.ok(Math.hypot(small.x - setup.player.x - 200, small.y - setup.player.y) < 60);
  assert.deepEqual({ x: boss.x, y: boss.y }, spot);
  assert.deepEqual([stacks(small, 'soak'), stacks(boss, 'soak')], [3, 3]);
});

test('the fire wall and the whirlpool survive a saved moment', () => {
  for (const [path, key] of [[EMBER, 'wall'], [TIDE, 'pool']]) {
    const setup = arena(path.slice(0, 2));
    const { player, game } = setup;
    skill(setup, 200);
    run(game, cast + 1);
    const before = player.pathSkill[key];
    const copy = JSON.parse(JSON.stringify(SnapshotSystem.capturePlayer(player, game.clock)));
    player.resetMotion();
    assert.equal(player.pathSkill[key], null);
    SnapshotSystem.restorePlayer(player, copy, game.clock);
    const after = player.pathSkill[key];
    near(after.x, before.x);
    near(after.startedAt, before.startedAt);
    if (key === 'pool') assert.equal(after.done, before.done);
    player.resetMotion();
    SnapshotSystem.restorePlayer(player, { ...copy, buffs: { pathSkill: { left: 2, place: { x: 'no' } } } }, game.clock);
    assert.equal(player.pathSkill[key], null);
  }
});

test('survivors of Cinderfall keep 3 burns for 6 seconds that lightning does not use up', () => {
  const setup = arena(EMBER);
  const enemy = foe(setup, 200);
  const { player, state, game } = setup;
  player.ultimate.aim(state);
  player.ultimate.land(game.clock, state);
  near(lost(setup, enemy), 10);
  heavy(setup, 200);
  assert.equal(stacks(enemy, 'burn'), 3);
  near(lost(setup, enemy), 10 + 1 + 1.8);
  wait(setup, 5.9);
  assert.equal(stacks(enemy, 'burn'), 3);
  wait(setup, 0.2);
  assert.equal(stacks(enemy, 'burn'), 0);
});

test('Stillwater hits a 760 px lane and freezes survivors even right after a thaw', () => {
  const setup = arena(TIDE);
  const { player, state, game } = setup;
  const [close, end, aside] = [foe(setup, 100), foe(setup, 740, 150), foe(setup, 300, 240)];
  close.iceRest = 4;
  aim(setup, 200);
  player.ultimate.aim(state);
  player.ultimate.land(game.clock, state);
  [close, end].forEach((enemy) => { near(lost(setup, enemy), 10); near(enemy.staggerDuration, 1.5); assert.equal(stacks(enemy, 'ice'), 3); });
  assert.equal(lost(setup, aside), 0);
});

test('elements survive a reload inside a dungeon, in a room and on its boss', () => {
  for (const atBoss of [false, true]) {
    const game = newRun('mage');
    const { player } = game.run;
    game.run.difficulty = 3;
    player.levelCap = 100;
    player.level = 80;
    player.setPath(TIDE.slice(0, 1));
    player.hp = player.maxHp;
    game.changeState('Map', { resume: true, player, rescale: true });
    run(game, 0.5);
    const [gate] = game.run.gates.open;
    const { rooms } = DUNGEON_RANKS[gate.rank];
    if (atBoss) gate.progress = { ...gate.progress, floor: rooms, picks: Array(rooms + 1).fill(0) };
    game.changeState('Dungeon', { player, gate });
    game.currentState.intro?.skip();
    player.guard(game.clock, Infinity);
    run(game, 0.5);
    player.elements.add(game.currentState.enemies[0], 3, game.currentState);
    run(game, 0.2);
    game.exitRun(true);
    assert.equal(game.continueRun(1), true);
    assert.equal(game.currentStateName, 'Dungeon');
    const [enemy] = game.currentState.enemies;
    assert.equal(stacks(enemy, 'soak'), 3, atBoss ? 'boss' : 'room');
    near(enemy.element.left, 3.8);
  }
});

test('an enemy that avoids the ice keeps its soaks and their slow', () => {
  const setup = arena(TIDE.slice(0, 1));
  const enemy = foe(setup, 200);
  give(setup, enemy, 3);
  wait(setup, 1);
  const { left } = enemy.element;
  enemy.isInvincible = () => true;
  heavy(setup, 200);
  assert.equal(stacks(enemy, 'soak'), 3);
  near(enemy.terrainSpeed(setup.state), 0.7);
  near(enemy.slow.until - enemy.time, left);
});

test('soaked enemies are still slow after a saved moment', () => {
  const setup = arena(TIDE.slice(0, 1));
  const enemy = foe(setup, 200);
  give(setup, enemy, 2);
  wait(setup, 1);
  const copy = SnapshotSystem.restoreEnemy(foe(setup, 200, 50), JSON.parse(JSON.stringify(SnapshotSystem.captureEnemy(enemy))));
  near(copy.terrainSpeed(setup.state), 0.8);
  near(copy.slow.until - copy.time, enemy.element.left);
});

test('loaded stacks of the other path fade at once', () => {
  const setup = arena(TIDE.slice(0, 1));
  const enemy = foe(setup, 200);
  ElementSystem.load(enemy, { kind: 'burn', stacks: 3, left: 3 });
  const { hp } = enemy;
  wait(setup, 1.5);
  assert.ok(!enemy.element);
  assert.equal(enemy.hp, hp);
  const frozen = foe(setup, 100);
  ElementSystem.load(frozen, { kind: 'ice', stacks: 3, left: 3 });
  wait(setup, 0.1);
  assert.equal(stacks(frozen, 'ice'), 3);
});

test('a reload does not make the fire wall burn early', () => {
  const setup = arena(EMBER.slice(0, 2));
  const { player, game } = setup;
  const enemy = foe(setup, 200);
  skill(setup, 200);
  run(game, cast + 0.7);
  const wait = player.pathSkill.wall.nextAt - game.clock;
  assert.ok(wait > 0.05);
  const copy = JSON.parse(JSON.stringify(SnapshotSystem.capturePlayer(player, game.clock)));
  player.pathSkill.reset();
  SnapshotSystem.restorePlayer(player, copy, game.clock);
  near(player.pathSkill.wall.nextAt - game.clock, wait);
  const { hp } = enemy;
  run(game, 1 / 60);
  assert.equal(enemy.hp, hp);
});

test('the fire wall, the whirlpool and running lightning end on death', () => {
  for (const [path, key] of [[EMBER, 'wall'], [TIDE, 'pool']]) {
    const setup = arena(path.slice(0, 2));
    const { player, state, game } = setup;
    const enemies = [foe(setup, 200), foe(setup, 350)];
    aimed(setup, -300);
    run(game, cast + 0.2);
    enemies.forEach((enemy) => give(setup, enemy, 3));
    heavy(setup, 200);
    assert.ok(player.pathSkill[key]);
    if (key === 'wall') assert.equal(player.spell.chains.length, 1);
    player.hp = 0;
    state.startDying();
    assert.equal(player.pathSkill[key], null);
    assert.equal(player.spell.chains?.length ?? 0, 0);
    enemies.forEach((enemy) => assert.ok(!enemy.element));
  }
});
