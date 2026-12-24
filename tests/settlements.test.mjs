import test from 'node:test';
import assert from 'node:assert/strict';
import { newRun, press, run, storage } from './helpers/headless.mjs';
import { CONFIG } from '../data/config.js';
import { RESIDENTS } from '../data/residents.js';
import { RESIDENT_RULES, SETTLEMENTS } from '../data/settlements.js';
import { CombatSystem } from '../systems/CombatSystem.js';
import { Projectile } from '../entities/Projectile.js';

const onApex = (classId = 'melee') => {
  const game = newRun(classId);
  game.run.difficulty = 3;
  game.changeState('Map', { resume: true, rescale: true, player: game.run.player });
  return { game, state: game.currentState };
};
const moveTo = (entity, { x, y }) => Object.assign(entity, { x, y });
const enter = ({ game, state }, index = 0) => {
  const settlement = state.settlements.settlements[index];
  moveTo(state.player, { x: settlement.x + 60, y: settlement.y + 130 });
  run(game, 0.1);
  return settlement;
};
const beside = (state, id) => {
  const resident = state.settlements.residents.find((entry) => entry.id === id);
  moveTo(state.player, { x: resident.x, y: resident.y + 60 });
  return resident;
};

test('only Apex has settlements, and every one has residents', () => {
  const game = newRun();
  assert.equal(game.currentState.settlements, null);
  const { state } = onApex();
  assert.deepEqual(state.settlements.settlements.map(({ id }) => id), Object.keys(SETTLEMENTS));
  assert.equal(state.settlements.residents.length, RESIDENTS.filter(({ after }) => !after).length);
  for (const { id, biome } of [{ id: 'evermoor' }, { id: 'frosthollow', biome: 'snow' }, { id: 'sandrest', biome: 'desert' }]) {
    const place = state.settlements.settlements.find((entry) => entry.id === id);
    assert.equal(state.map.biomeAt(place)?.id, biome);
  }
});

test('residents and their walks never start or stop inside something solid', () => {
  const { state } = onApex();
  for (const resident of state.settlements.residents) {
    const { radius, route, home, settlement } = resident;
    for (const point of [home, ...route]) {
      assert.equal(state.map.blocksCircle({ ...point, radius }), false, `${resident.id} ${point.x - settlement.x},${point.y - settlement.y}`);
      assert.ok(settlement.contains(point));
      assert.ok(state.footpaths.clearPath(home, point, radius) || state.footpaths.findPath(home, point, radius), resident.id);
    }
  }
});

test('every gate is a wide open way in', () => {
  const { state } = onApex();
  for (const { x, y, halfWidth, halfHeight, settings } of state.settlements.settlements) {
    for (const side of settings.gates) {
      const flat = side === 'north' || side === 'south';
      const edge = side === 'north' || side === 'west' ? -1 : 1;
      for (const at of [-40, 0, 40]) {
        const point = flat ? { x: x + at, y: y + edge * halfHeight } : { x: x + edge * halfWidth, y: y + at };
        assert.equal(state.map.blocksCircle({ ...point, radius: 24 }), false, `${settings.name} ${side} ${at}`);
      }
    }
  }
});

test('residents wander and stay home', () => {
  const setup = onApex();
  const settlement = enter(setup);
  const { game, state } = setup;
  moveTo(state.player, { x: settlement.x - 420, y: settlement.y - 350 });
  const wick = state.settlements.residents.find(({ id }) => id === 'wick');
  const from = { ...wick.home };
  let furthest = 0;
  for (let second = 0; second < 40; second++) {
    run(game, 1);
    furthest = Math.max(furthest, Math.hypot(wick.x - from.x, wick.y - from.y));
    for (const resident of state.settlements.residents) assert.ok(resident.settlement.contains(resident), resident.id);
  }
  assert.ok(furthest > 100);
  assert.ok(settlement.contains(state.player));
});

test('enemies, gates and respawns stay out of settlements', () => {
  const { game, state } = onApex();
  const inside = (point) => state.settlements.at(point);
  assert.ok(state.enemies.every((enemy) => !inside(enemy) && !inside(enemy.home)));
  run(game, 0.2);
  assert.ok(game.run.gates.open.length > 0 && game.run.gates.open.every((gate) => !inside(gate)));
  const [place] = state.settlements.settlements;
  const enemy = state.spawner.createEnemy('elite', { x: place.x, y: place.y });
  state.enemies = [enemy];
  moveTo(state.player, { x: 300, y: 300 });
  run(game, 0.5);
  assert.equal(inside(enemy), null);
});

test('stepping into a settlement ends the chase and stops all harm', () => {
  const setup = onApex();
  const { game, state } = setup;
  const place = state.settlements.settlements[0];
  const outside = { x: place.zone.x - 70, y: place.y };
  const enemy = state.spawner.createEnemy('elite', outside);
  state.enemies = [enemy];
  state.map.resolveCircle(enemy);
  moveTo(state.player, { x: outside.x - 150, y: outside.y });
  run(game, 1);
  assert.notEqual(enemy.state, 'idle');
  moveTo(state.player, { x: place.zone.x + 60, y: place.y });
  run(game, 0.1);
  const { hp } = state.player;
  assert.equal(state.player.sheltered, true);
  assert.equal(CombatSystem.resolveHit(enemy, state.player, { attackType: 'red', clock: game.clock, world: state }).amount, 0);
  state.projectiles.push(new Projectile({ x: place.zone.x + 90, y: place.y, angle: 0, speed: 1, radius: 8, lifetime: 9, owner: enemy, hits: 'player', color: '#fff' }));
  run(game, 0.05);
  assert.equal(state.projectiles.length, 0);
  run(game, 12);
  assert.ok(state.player.hp >= hp);
  assert.equal(enemy.state, 'idle');
});

test('the player can’t attack inside, and can again outside', () => {
  const setup = onApex('ranged');
  const { game, state } = setup;
  const place = enter(setup, 1);
  Object.assign(game.input.mouse, { x: 700, y: 60 });
  const { nextAttackAt } = state.player;
  press(game, 'Mouse0');
  run(game, 0.5);
  game.input.mouse.buttons.clear();
  run(game, 0.1);
  assert.equal(state.player.nextAttackAt, nextAttackAt);
  moveTo(state.player, { x: place.zone.x + place.zone.width + 200, y: place.y });
  run(game, 0.1);
  assert.equal(state.player.sheltered, false);
  press(game, 'Mouse0');
  run(game, 0.05);
  game.input.mouse.buttons.clear();
  run(game, 0.1);
  assert.ok(state.player.nextAttackAt > nextAttackAt);
});

test('talking pauses the game, reads every page once, then uses the short line', () => {
  const setup = onApex();
  const { game, state } = setup;
  enter(setup);
  const resident = beside(state, 'maren');
  run(game, 0.05);
  const say = () => { press(game, RESIDENT_RULES.key); game.update(); };
  say();
  assert.equal(state.talk.active && state.paused, true);
  const { clock } = game;
  for (const _ of resident.spec.lines) {
    assert.equal(state.talk.active, true);
    say();
    say();
  }
  assert.equal(game.clock > clock, false);
  assert.equal(state.talk.active || state.paused, false);
  say();
  assert.deepEqual(state.talk.pages, [resident.spec.again]);
  press(game, 'Escape');
  game.update();
  assert.equal(state.talk.active || state.paused, false);
});

test('clicking a resident talks to them instead of attacking', () => {
  const setup = onApex();
  const { game, state } = setup;
  enter(setup);
  const resident = beside(state, 'maren');
  run(game, 0.05);
  Object.assign(game.input.mouse, state.camera.worldToScreen?.(resident) ?? { x: 640 + resident.x - state.camera.x, y: 360 + resident.y - state.camera.y });
  assert.equal(state.hovered, resident);
  press(game, 'Mouse0');
  game.update();
  assert.equal(state.talk.resident, resident);
});

test('visited places and met residents survive saving, and old saves are moved out of the way', () => {
  const setup = onApex();
  const { game, state } = setup;
  const place = enter(setup);
  beside(state, 'maren');
  run(game, 0.05);
  press(game, RESIDENT_RULES.key);
  game.update();
  state.talk.close();
  state.paused = false;
  assert.equal(game.saveRun(), true);
  const key = `${CONFIG.save.slotKeyPrefix}1`;
  const data = JSON.parse(storage.get(key));
  assert.ok(data.gates.open.length > 0);
  Object.assign(data.gates.open[0], { x: place.x, y: place.y });
  const spot = { x: place.x + 10, y: place.y + 200 };
  Object.assign(data.snapshot.map.enemies[0], spot, { home: spot });
  Object.assign(data.snapshot.player, { x: place.x, y: place.y - 240 });
  storage.set(key, JSON.stringify(data));
  assert.equal(game.continueRun(1), true);
  const loaded = game.currentState;
  const known = loaded.mapMarkers().filter(({ type, known: seen }) => type === 'settlement' && seen).map(({ id }) => id);
  assert.deepEqual(known, [place.id]);
  assert.equal(game.run.discoveries.has('residents', loaded.area.id, 'maren'), true);
  assert.ok(game.run.gates.open.every((gate) => !loaded.settlements.at(gate)));
  assert.ok(loaded.enemies.every((enemy) => !loaded.settlements.at(enemy) && !loaded.settlements.at(enemy.home)));
  assert.equal(loaded.map.blocksCircle(loaded.player), false);
});
