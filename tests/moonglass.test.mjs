import test from 'node:test';
import assert from 'node:assert/strict';
import { press, run } from './helpers/headless.mjs';
import { apexVisit, standAt } from './helpers/moonglass.mjs';
import { watch } from './helpers/kiyo.mjs';
import { AREAS } from '../data/areas.js';
import { MOONGLASS } from '../data/arena.js';
import { Landscape } from '../world/Landscape.js';
import { TerrainLayout } from '../world/TerrainLayout.js';
import { ArenaLog } from '../world/ArenaLog.js';
import { Run } from '../world/Run.js';
import { SaveSystem } from '../systems/SaveSystem.js';
import { ArenaRoster } from '../systems/ArenaRoster.js';

test('the clearing removes only what stands in it', () => {
  const apex = AREAS[2];
  const build = (area) => {
    const landscape = new Landscape(area);
    const rocks = TerrainLayout.obstacles(area, landscape).filter(({ kind }) => !kind);
    return { trees: landscape.trees, rocks };
  };
  const before = build({ ...apex, landscape: { ...apex.landscape, moonglass: undefined } });
  const after = build(apex);
  const place = (list) => list.map(({ x, y }) => `${x},${y}`);
  assert.deepEqual(place(after.trees), place(before.trees));
  assert.equal(after.rocks.length, before.rocks.length - 2);
  assert.ok(place(after.rocks).every((spot) => place(before.rocks).includes(spot)));
});

test('the way to the pool is open', () => {
  const { state } = apexVisit();
  for (const [x, y] of MOONGLASS.path) assert.equal(state.map.blocksCircle({ x, y, radius: 40 }), false);
});

test('nothing appears at the pool', () => {
  const { state, place } = apexVisit();
  assert.equal(state.spawner.isReserved({ x: MOONGLASS.x, y: MOONGLASS.y }), true);
  assert.equal(place.contains({ x: MOONGLASS.x + 379, y: MOONGLASS.y }), true);
  assert.equal(place.contains({ x: MOONGLASS.x + 381, y: MOONGLASS.y }), false);
});

test('only Apex has a pool, and its waypoint can be travelled to', () => {
  assert.deepEqual(AREAS.map(({ landscape }) => Boolean(landscape?.moonglass)), [false, false, true]);
  const { state } = apexVisit();
  assert.ok(state.waypointMarkers().some(({ id }) => id === 'moonglass'));
  state.travelTo('moonglass');
  assert.equal(state.map.blocksCircle(state.player), false);
});

test('an old save with a gate, an enemy and a quest site at the pool', () => {
  const { game, state, player } = apexVisit();
  const at = { x: MOONGLASS.x, y: MOONGLASS.y };
  Object.assign(player, { x: 7694 + 100, y: 1362 + 45 });
  const { run } = game;
  const gate = run.gates.place({ rank: 'B', theme: 'violet', seed: 5, level: 75, ...at });
  const quest = run.quests.accept('prowler', false);
  quest.site = { ...at };
  state.enemies = [state.spawner.createEnemy('elite', at)];
  game.saveRun();
  assert.equal(game.continueRun(1), true);
  const after = game.currentState;
  const { moonglass } = after.map.landscape;
  assert.equal(moonglass.contains(game.run.gates.find(gate.id)), false);
  assert.equal(after.enemies.some((enemy) => moonglass.contains(enemy)), false);
  game.update();
  const kept = game.run.quests.find('prowler');
  assert.ok(kept?.site);
  assert.equal(moonglass.contains(kept.site), false);
  assert.equal(after.map.blocksCircle(after.player), false);
});

test('stars add up over several fights and the best time stays', () => {
  const log = new ArenaLog();
  assert.deepEqual(log.noteWin('matt', { time: 90, stars: [true, false, false] }), { newStars: [0], bestTime: true });
  assert.deepEqual(log.noteWin('matt', { time: 95, stars: [true, true, false] }), { newStars: [1], bestTime: false });
  assert.deepEqual(log.record('matt'), { stars: [true, true, false], time: 90, stun: 0, rewarded: false, by: null });
  assert.equal(log.noteStun('matt', 500), true);
  assert.equal(log.noteStun('matt', 400), false);
  assert.equal(log.record('matt').stun, 500);
});

test('broken arena data is cleaned', () => {
  for (const data of [undefined, null, 5, 'x', { seen: 1, bosses: [] }, { bosses: { matt: 3 } }, { bosses: { matt: { stars: 'yes', time: -4, stun: NaN, rewarded: 2 } } }]) {
    const log = new ArenaLog(data);
    assert.equal(log.seen, false);
    assert.deepEqual(log.record('matt'), { stars: [false, false, false], time: null, stun: 0, rewarded: false, by: null });
  }
});

test('a save keeps the arena log, also after a fall elsewhere and for a boss that left the list', () => {
  const { game } = apexVisit({ seen: true });
  game.run.arena.noteWin('matt', { time: 61.5, stars: [true, false, true] });
  game.run.arena.noteWin('goneBoss', { time: 20, stars: [true, true, true] });
  const kept = game.run.arena.serialize();
  game.saveRun();
  assert.deepEqual(SaveSystem.load(1).arena, kept);
  assert.equal(game.continueRun(1), true);
  assert.deepEqual(game.run.arena.serialize(), kept);
  game.recordDeath();
  game.reviveRun();
  assert.deepEqual(game.run.arena.serialize(), kept);
  assert.deepEqual(Run.restore({ ...SaveSystem.load(1), arena: undefined }, 1).arena.serialize(), new ArenaLog().serialize());
});

test('F opens the boss list only at the pool and only out of a fight', () => {
  const { game, state, player } = apexVisit();
  press(game, 'KeyF');
  run(game, 0.02);
  assert.equal(state.bossListOpen, false);
  Object.assign(player, state.map.landscape.moonglass.edge);
  run(game, 0.1);
  assert.equal(state.bossListOpen, false);
  state.isFighting = () => true;
  press(game, 'KeyF');
  run(game, 0.02);
  assert.equal(state.bossListOpen, false);
  delete state.isFighting;
  press(game, 'KeyF');
  run(game, 0.02);
  assert.equal(state.bossListOpen, true);
});

test('walking on the pool does not slow the player', () => {
  const { game, state, player, place } = apexVisit();
  Object.assign(player, { x: MOONGLASS.x, y: MOONGLASS.y });
  run(game, 0.1);
  assert.equal(place.onWater(player), true);
  assert.equal(state.moonglass.near, true);
  assert.equal(state.water.ponds.some((pond) => pond.contains(player)), false);
});

test('one stone stands at the pool for every boss on the list', () => {
  const { state } = apexVisit();
  const stones = state.map.landscape.props.filter(({ kind }) => kind === 'moonstone');
  assert.deepEqual(stones.map(({ boss }) => boss), ArenaRoster.shown().map(({ id }) => id));
});

test('no rain falls on the pool', () => {
  const { state, place } = apexVisit();
  const { weatherView } = state;
  assert.equal(weatherView.isDry({ x: place.x, y: place.y }), true);
  assert.equal(weatherView.isDry({ x: place.x + place.pool + 5, y: place.y }), false);
});

test('the first sight plays once, whole, and is saved', () => {
  const visit = apexVisit({ seen: false });
  const { game, state, place } = visit;
  standAt(visit, place.edge);
  run(game, 0.1);
  assert.ok(state.cinematic);
  assert.equal(state.hushed, true);
  const { hp } = state.player;
  press(game, 'Enter');
  watch({ state }, 8.7);
  assert.ok(state.cinematic);
  watch({ state }, 0.5);
  assert.equal(Boolean(state.cinematic), false);
  assert.equal(state.player.hp, hp);
  assert.equal(game.run.arena.seen, true);
  assert.equal(SaveSystem.load(1).arena.seen, true);
  run(game, 0.2);
  assert.equal(Boolean(state.cinematic), false);
});

test('the first sight waits for a fight to end', () => {
  const visit = apexVisit({ seen: false });
  visit.state.isFighting = () => true;
  standAt(visit, visit.place.edge);
  run(visit.game, 0.1);
  assert.equal(Boolean(visit.state.cinematic), false);
  delete visit.state.isFighting;
  run(visit.game, 0.1);
  assert.equal(Boolean(visit.state.cinematic), true);
});

test('the reflection follows a quarter of a second late', () => {
  const visit = apexVisit();
  standAt(visit, visit.place.edge);
  run(visit.game, 0.5);
  const before = { x: visit.player.x, y: visit.player.y };
  visit.player.x += 60;
  run(visit.game, 0.15);
  assert.ok(Math.abs(visit.state.moonglass.late.x - before.x) < 1);
  run(visit.game, 0.2);
  assert.ok(Math.abs(visit.state.moonglass.late.x - visit.player.x) < 1);
});
