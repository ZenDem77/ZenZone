import test from 'node:test';
import assert from 'node:assert/strict';
import { newRun, press, run, storage } from './helpers/headless.mjs';
import { CONFIG } from '../data/config.js';
import { CAMP_RULES, CAMP_TYPES } from '../data/camps.js';
import { getItem } from '../data/items.js';
import { LOADING_TIPS } from '../data/loading.js';
import { DamageSystem } from '../systems/DamageSystem.js';
import { LoadingScreen } from '../ui/LoadingScreen.js';

const onMap = (difficulty) => {
  const game = newRun();
  game.run.difficulty = difficulty;
  game.changeState('Map', { resume: true, rescale: true, player: game.run.player });
  const state = game.currentState;
  Object.defineProperty(state.player, 'maxHp', { value: 1e9 });
  state.player.hp = 1e9;
  return { game, state };
};
const moveTo = (entity, x, y) => Object.assign(entity, { x, y });
const membersOf = (state, camp) => state.enemies.filter((enemy) => enemy.camp === camp.id);
const defeat = (enemies) => enemies.forEach((enemy) => { enemy.hp = 0; enemy.alive = false; });
const openMap = (game) => {
  press(game, CONFIG.worldMap.key);
  game.update();
};
const click = (game, point) => {
  Object.assign(game.input.mouse, point);
  press(game, 'Mouse0');
  game.update();
  game.input.mouse.buttons.clear();
  game.update();
};

test('every camp, waypoint and the entrance can be reached from the start', () => {
  for (const difficulty of [2, 3]) {
    const { state } = onMap(difficulty);
    const { landscape, center } = state.map;
    const goals = [...landscape.camps.map(({ x, y }) => ({ x, y: y + 60 })), ...landscape.waypoints.map(({ x, y }) => ({ x, y: y + CONFIG.landscape.waypoint.arrive })), state.entrance.exitPoint];
    for (const goal of goals) {
      assert.equal(state.map.blocksCircle({ ...goal, radius: 26 }), false, JSON.stringify(goal));
      assert.ok(state.footpaths.findPath(center, goal, 26), JSON.stringify(goal));
    }
    for (const camp of landscape.camps) {
      for (const post of CAMP_TYPES[camp.type].posts) assert.equal(state.map.blocksCircle({ x: camp.x + post.x, y: camp.y + post.y, radius: 26 }), false, camp.id);
    }
  }
});

test('rivers slow you down, bridges and stepping stones do not', () => {
  const { state } = onMap(2);
  for (const river of state.map.landscape.rivers) {
    assert.equal(river.crossings.length, 2);
    for (const crossing of river.crossings) assert.equal(state.water.inWater(crossing), false);
    const middle = river.at(river.length * 0.5);
    assert.equal(state.water.inWater(middle), true);
  }
});

test('an enemy left on the far side of a river walks home', () => {
  const { game, state } = onMap(3);
  const river = state.map.landscape.rivers[1];
  const at = river.at(river.length * 0.36);
  const side = (reach) => ({ x: at.x - at.dy * reach, y: at.y + at.dx * reach });
  const enemy = state.spawner.createEnemy('common', side(190));
  Object.assign(enemy, side(-190), { state: 'returning' });
  state.enemies = [enemy];
  moveTo(state.player, 300, 300);
  run(game, 14);
  assert.equal(enemy.state, 'idle');
  assert.equal(state.water.inWater(enemy), false);
});

test('only the first hit on a sleeping enemy deals the sneak bonus', () => {
  const { game, state } = onMap(2);
  const enemy = membersOf(state, state.camps.camps[0]).find((entry) => entry.isAsleep);
  const plain = DamageSystem.calculate(state.player, enemy, 'normal');
  const hit = () => DamageSystem.deal(state.player, enemy, { clock: game.clock, world: state });
  enemy.hp = enemy.maxHp = 1e6;
  assert.ok(Math.abs(hit() / plain - 1.1) < 1e-9);
  assert.ok(Math.abs(hit() / plain - 1) < 1e-9);
});

test('one awake enemy wakes its camp, sleepers last, but a silent kill wakes nobody', () => {
  const { game, state } = onMap(2);
  const camp = state.camps.camps[0];
  const members = membersOf(state, camp);
  moveTo(state.player, camp.x, camp.y + 420);
  members.forEach((enemy) => { enemy.tier = { ...enemy.tier, detectionRange: 0 }; });
  defeat([members[0]]);
  run(game, 1);
  assert.ok(membersOf(state, camp).every((enemy) => enemy.state === 'idle'));
  members[1].tier = { ...members[1].tier, detectionRange: 3000 };
  run(game, 0.6);
  assert.ok(membersOf(state, camp).some((enemy) => enemy.state === 'idle'));
  const woken = new Set();
  for (let i = 0; i < 120; i++) {
    game.update();
    membersOf(state, camp).filter((enemy) => enemy.state !== 'idle').forEach((enemy) => woken.add(enemy));
  }
  assert.equal(woken.size, members.length - 1);
});

test('a cleared camp opens its chest once, then refills only when you are far away', () => {
  const { game, state } = onMap(2);
  const [camp] = state.camps.camps;
  const members = membersOf(state, camp);
  const total = members.reduce((sum, enemy) => sum + enemy.exp, 0);
  moveTo(state.player, camp.x, camp.y + 500);
  defeat(members);
  run(game, 0.1);
  assert.equal(camp.status, 'cleared');
  assert.equal(state.spawner.pending.length, 0);
  state.drops.clear();
  const scattered = [];
  const add = state.drops.add.bind(state.drops);
  state.drops.add = (drop) => { scattered.push([drop.item.id, drop.count]); add(drop); };
  moveTo(state.player, camp.x + CAMP_RULES.chest.x, camp.y + CAMP_RULES.chest.y + 30);
  run(game, 0.5);
  assert.equal(camp.status, 'opened');
  const exp = scattered.reduce((sum, [id, count]) => sum + getItem(id).exp * count, 0);
  const smallest = Math.min(...scattered.map(([id]) => getItem(id).exp).filter((worth) => worth > 0));
  assert.ok(Math.abs(exp - total * CAMP_RULES.chest.expShare) <= smallest, `${exp} of ${total}`);
  assert.ok(scattered.length <= CAMP_RULES.chest.maxPieces);
  camp.timer = CAMP_RULES.refillTime;
  run(game, 0.1);
  assert.equal(camp.status, 'opened');
  moveTo(state.player, camp.x - CAMP_RULES.refillDistance - 200, camp.y);
  run(game, 0.1);
  assert.equal(camp.status, 'held');
  assert.equal(membersOf(state, camp).length, members.length);
});

test('camps, sleepers, waypoints and the pin survive saving and loading', () => {
  const { game, state } = onMap(3);
  const [first, second] = state.camps.camps;
  defeat(membersOf(state, first));
  const waypoint = state.map.landscape.waypoints[0];
  moveTo(state.player, waypoint.x, waypoint.y + 50);
  run(game, 0.2);
  state.setPin({ x: 500, y: 600 });
  const asleep = state.enemies.filter((enemy) => enemy.isAsleep).length;
  assert.ok(asleep > 10);
  assert.equal(game.saveRun(), true);
  game.continueRun(1);
  const loaded = game.currentState;
  assert.equal(loaded.camps.camps[0].status, 'cleared');
  assert.equal(loaded.camps.camps[1].status, 'held');
  assert.equal(membersOf(loaded, second).length, CAMP_TYPES[second.type].posts.length);
  assert.equal(loaded.enemies.filter((enemy) => enemy.isAsleep).length, asleep);
  assert.deepEqual(loaded.pin, { x: 500, y: 600 });
  const unlocked = () => game.currentState.mapMarkers().filter((marker) => marker.unlocked).map((marker) => marker.id);
  assert.deepEqual(unlocked(), [waypoint.id]);
  game.recordDeath();
  game.reviveRun();
  assert.deepEqual(unlocked(), [waypoint.id]);
});

test('broken discoveries in a save are ignored', () => {
  const { game } = onMap(2);
  game.saveRun();
  const key = `${CONFIG.save.slotKeyPrefix}1`;
  const data = JSON.parse(storage.get(key));
  data.discoveries = { waypoints: 'x', camps: [4, null], pins: { amberfall: { x: 'a' } } };
  data.snapshot.map.camps = [{ id: 'maple-nap', status: 'odd', timer: 'x' }];
  storage.set(key, JSON.stringify(data));
  assert.equal(game.continueRun(1), true);
  run(game, 0.2);
  assert.equal(game.currentState.pin, null);
});

test('M pauses the game and opens the map, and M or Escape closes it', () => {
  for (const difficulty of [1, 3]) {
    const { game, state } = onMap(difficulty);
    for (const closer of [CONFIG.worldMap.key, 'Escape']) {
      openMap(game);
      assert.equal(state.worldMap.active && state.paused, true);
      const { clock } = game;
      run(game, 0.5);
      assert.equal(game.clock, clock);
      press(game, closer);
      game.update();
      assert.equal(state.worldMap.active || state.paused, false);
    }
  }
});

test('clicking the minimap opens the map without attacking', () => {
  const { game, state } = onMap(1);
  Object.assign(game.input.mouse, { x: state.minimap.centerX, y: state.minimap.centerY });
  press(game, 'Mouse0');
  game.update();
  assert.equal(state.worldMap.active, true);
  game.input.mouse.buttons.clear();
  press(game, 'Escape');
  run(game, 0.2);
  assert.equal(state.player.nextAttackAt <= game.clock, true);
});

test('waypoints take you there once awake, but not during a fight', () => {
  const { game, state } = onMap(3);
  const { worldMap } = state;
  const waypoint = state.map.landscape.waypoints[0];
  state.enemies = [state.spawner.createEnemy('common', { x: 600, y: 600 })];
  openMap(game);
  click(game, worldMap.toScreen(waypoint));
  assert.equal(worldMap.selected.id, waypoint.id);
  assert.equal(worldMap.hasAction, false);
  worldMap.close();
  state.paused = false;
  game.run.discoveries.add('waypoints', state.area.id, waypoint.id);
  const travel = () => {
    openMap(game);
    click(game, worldMap.toScreen(waypoint));
    worldMap.actionButton.y = 280;
    click(game, { x: worldMap.actionButton.x + 20, y: 290 });
  };
  const from = { x: state.player.x, y: state.player.y };
  state.enemies[0].state = 'staggered';
  state.enemies[0].staggerEndsAt = Infinity;
  travel();
  assert.equal(worldMap.warning, true);
  assert.deepEqual({ x: state.player.x, y: state.player.y }, from);
  worldMap.close();
  state.paused = false;
  state.enemies[0].state = 'idle';
  travel();
  assert.equal(state.paused, false);
  assert.ok(Math.hypot(state.player.x - waypoint.x, state.player.y - waypoint.y) < 80);
});

test('dragging moves the map, clicking empty ground sets a pin', () => {
  const { game, state } = onMap(3);
  const { worldMap } = state;
  openMap(game);
  const before = { ...worldMap.center };
  Object.assign(game.input.mouse, { x: 700, y: 400 });
  press(game, 'Mouse0');
  game.update();
  Object.assign(game.input.mouse, { x: 600, y: 350 });
  game.update();
  game.input.mouse.buttons.clear();
  game.update();
  assert.ok(worldMap.center.x > before.x && worldMap.center.y > before.y);
  assert.equal(state.pin, null);
  click(game, { x: 610, y: 610 });
  const at = worldMap.toWorld({ x: 610, y: 610 });
  assert.ok(Math.hypot(state.pin.x - at.x, state.pin.y - at.y) < 2);
});

test('the loading screen builds the whole map, holds the game, then lets go', () => {
  const game = newRun();
  game.run.difficulty = 2;
  game.loading.instant = false;
  game.changeState('Map', { resume: true, rescale: true, player: game.run.player });
  const state = game.currentState;
  assert.equal(state.map.isBuilt, false);
  assert.equal(game.loading.covers, true);
  const { clock } = game;
  let frames = 0;
  while (game.loading.active && frames < 600) {
    if (game.loading.covers) game.loading.work();
    game.update();
    game.render();
    frames++;
  }
  assert.ok(frames / 60 >= CONFIG.loading.minTime && frames < 600);
  assert.equal(state.map.isBuilt, true);
  assert.equal(game.clock, clock);
  run(game, 0.1);
  assert.ok(game.clock > clock);
});

test('tips about Zen show only on the way into his room, and all of them get a turn', () => {
  const screen = new LoadingScreen();
  const shown = (place, difficulty) => new Set(Array.from({ length: LOADING_TIPS.length }, () => screen.nextTip(place, difficulty)));
  const { game } = onMap(3);
  game.changeState('BossRoom', { player: game.run.player });
  assert.equal(game.currentState.loadInfo().place, 'boss');
  for (const difficulty of [2, 3]) {
    const known = LOADING_TIPS.filter(({ from }) => from <= difficulty);
    assert.deepEqual(shown('boss', difficulty), new Set(known.filter(({ at }) => at === 'boss')));
    assert.deepEqual(shown('map', difficulty), new Set(known.filter(({ at }) => !at)));
  }
  assert.ok([...shown('boss', 1)].every(({ at }) => !at));
});

test('birds take off when you come close and come back later', () => {
  const { game, state } = onMap(2);
  const [flock] = state.wildlife.flocks;
  state.enemies = [];
  moveTo(state.player, flock.x + 400, flock.y);
  run(game, 0.2);
  assert.equal(flock.away, 0);
  moveTo(state.player, flock.x + 60, flock.y);
  run(game, 1);
  assert.ok(flock.birds.every((bird) => bird.airborne && bird.height > 0));
  moveTo(state.player, flock.x < 2800 ? 5000 : 500, 2000);
  run(game, CONFIG.wildlife.flock.returnAfter);
  assert.ok(flock.birds.every((bird) => !bird.airborne));
});

test('Casual keeps its calm meadow: no camps, sleepers or wildlife', () => {
  const { currentState } = newRun();
  assert.equal(currentState.camps, null);
  assert.equal(currentState.wildlife, null);
  assert.ok(currentState.enemies.every((enemy) => !enemy.activity && !enemy.camp));
});

test('campfires never look like red or gold attack cues', () => {
  const rgb = (hex) => [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16));
  const { fire } = CONFIG.landscape.camp;
  for (const color of [...fire.flames.map((flame) => flame.color), fire.ember, fire.light.color]) {
    for (const cue of Object.values(CONFIG.theme.telegraph)) {
      const distance = Math.hypot(...rgb(color).map((value, index) => value - rgb(cue)[index]));
      assert.ok(distance > 90, `${color} vs ${cue}: ${distance}`);
    }
  }
});
