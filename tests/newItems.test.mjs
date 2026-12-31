import test from 'node:test';
import assert from 'node:assert/strict';
import { run } from './helpers/headless.mjs';
import { onMap, until } from './helpers/adventure.mjs';
import { lakeVisit, placeFromShore, wake } from './helpers/kiyo.mjs';
import { BAIT, GATE_KEY, GATE_KEYS, LUCKY_CLOVER, MEAT_BAIT } from '../data/usableItems.js';
import { CONFIG } from '../data/config.js';
import { UPGRADE_CRYSTAL } from '../data/items.js';
import { KIYO_LAKE } from '../data/kiyo/lake.js';
import { EnemyActivity } from '../ai/EnemyActivity.js';
import { DamageSystem } from '../systems/DamageSystem.js';
import { DropSystem } from '../systems/DropSystem.js';
import { ItemUseSystem } from '../systems/ItemUseSystem.js';
import { KeyGates } from '../systems/KeyGates.js';
import { QuestGifts } from '../systems/QuestGifts.js';
import { StatusSystem } from '../systems/StatusSystem.js';
import { GateBoard } from '../world/GateBoard.js';

const legend = { tierId: 'legend', x: 0, y: 0, home: { x: 0, y: 0 }, exp: 10 };
const penta = (state) => state.drops.drops.filter(({ item }) => item === UPGRADE_CRYSTAL).length;
const withRandom = (value, action) => {
  const { random } = Math;
  Math.random = () => value;
  try { return action(); } finally { Math.random = random; }
};
const giveAndUse = (item, state) => {
  state.player.inventory.add(item.id, 1);
  return ItemUseSystem.use(item, state);
};

const openGround = (visit) => {
  const { state, player } = visit;
  for (let x = 700; x < state.map.width - 700; x += 170) {
    for (let y = 700; y < state.map.height - 700; y += 170) {
      const angles = Array.from({ length: 8 }, (_, index) => (index / 8) * Math.PI * 2);
      Object.assign(player, { x, y, aimAngle: 0 });
      const clear = [0, 150, 300, 450].every((reach) => angles.every((angle) => {
        const point = { x: x + Math.cos(angle) * reach, y: y + Math.sin(angle) * reach, radius: 40 };
        return !state.map.blocksEntity(point) && !state.map.ponds.some((pond) => pond.contains(point, 60));
      }));
      if (clear && KeyGates.search(state).reason === null && state.landmarks.camps.every((camp) => Math.hypot(camp.x - x, camp.y - y) > 1000)) {
        state.camera.follow(player, state.map, 0);
        return visit;
      }
    }
  }
  throw new Error('no open ground');
};
const apexGround = (level = 85) => {
  const visit = openGround(lakeVisit({ level }));
  visit.state.spawner.update = () => {};
  return visit;
};
const guest = (state, tier, angle, reach, activity = null) => {
  const { player } = state;
  const enemy = state.spawner.createEnemy(tier, { x: player.x + BAIT.ahead + Math.cos(angle) * reach, y: player.y + Math.sin(angle) * reach });
  enemy.tier = { ...enemy.tier, detectionRange: 60 };
  if (activity) enemy.activity = new EnemyActivity(activity, 0);
  state.enemies.push(enemy);
  return enemy;
};

test('a clover makes the next Legend pay one crystal and leaves the count alone', () => {
  const { game, state } = onMap(3, 80);
  game.run.legendsSinceCrystal = 5;
  assert.equal(giveAndUse(LUCKY_CLOVER, state), true);
  assert.equal(game.run.lucky, true);
  assert.ok(StatusSystem.collect(state.player, state, game.clock).some(({ id }) => id === 'lucky'));
  withRandom(0.99, () => state.rewardKill({ ...legend, tierId: 'elite' }));
  assert.equal(game.run.lucky, true);
  withRandom(0.99, () => state.rewardKill(legend));
  assert.equal(penta(state), 1);
  assert.equal(game.run.lucky, false);
  assert.equal(game.run.legendsSinceCrystal, 5);
  withRandom(0.99, () => state.rewardKill(legend));
  assert.equal(penta(state), 1);
});

test('a Legend that pays nothing leaves the luck on', () => {
  const { game, state } = onMap(2, 40);
  giveAndUse(LUCKY_CLOVER, state);
  const victim = state.spawner.createEnemy('legend', { x: state.player.x + 300, y: state.player.y });
  victim.killedByExplosion = true;
  victim.alive = false;
  const { deathEffects } = CONFIG;
  const before = deathEffects.explosionKillsGiveExp;
  deathEffects.explosionKillsGiveExp = false;
  state.onEnemyExploded(victim);
  deathEffects.explosionKillsGiveExp = before;
  assert.equal(game.run.lucky, true);
});

test('a second clover and a clover on Casual are never spent', () => {
  const { state, player } = onMap(3, 80);
  assert.equal(giveAndUse(LUCKY_CLOVER, state), true);
  assert.equal(giveAndUse(LUCKY_CLOVER, state), false);
  assert.equal(player.inventory.count(LUCKY_CLOVER.id), 1);
  const casual = onMap(1);
  assert.equal(giveAndUse(LUCKY_CLOVER, casual.state), false);
  assert.equal(casual.player.inventory.count(LUCKY_CLOVER.id), 1);
});

test('luck survives saving and falling', () => {
  const { game, state } = onMap(3, 80);
  giveAndUse(LUCKY_CLOVER, state);
  game.exitRun(true);
  game.continueRun(1);
  assert.equal(game.run.lucky, true);
  const back = game.currentState;
  DamageSystem.deal(null, back.player, { clock: game.clock, flat: 1e9 });
  until(game, () => game.currentState !== back || !back.dying, 1);
  run(game, 6);
  assert.equal(game.run.lucky, true);
});

test('Kiyo pays at most one item, with the agreed chances', () => {
  const { state, game } = onMap(3, 85);
  const point = { x: 0, y: 0 };
  const at = (roll) => {
    state.drops.clear();
    withRandom(roll, () => state.drops.rollOne('kiyo', point, game.run));
    return state.drops.drops.map(({ item }) => item.id);
  };
  assert.deepEqual([0.1, 0.3, 0.5, 0.65, 0.72, 0.8].map(at), [['luckyClover'], ['meatBait'], ['gateKeyB'], ['gateKeyA'], ['gateKeyS'], []]);
});

test('a camp chest gives one key or none, with the agreed chances', () => {
  const { state, game } = onMap(3, 85);
  const keysAt = (roll) => {
    state.drops.clear();
    withRandom(roll, () => state.drops.rollItems('camp', { x: 0, y: 0 }, game.run));
    return state.drops.drops.map(({ item }) => item.id).filter((id) => id.startsWith('gateKey'));
  };
  assert.deepEqual([0.01, 0.14, 0.16, 0.24, 0.26, 0.29, 0.31, 0.9].map(keysAt), [['gateKeyB'], ['gateKeyB'], ['gateKeyA'], ['gateKeyA'], ['gateKeyS'], ['gateKeyS'], [], []]);
});

test('winning against Kiyo rolls for an item each time', () => {
  const visit = lakeVisit();
  const { state } = visit;
  const rolled = [];
  state.drops.rollOne = (source) => rolled.push(source);
  state.lair.log.owed = true;
  run(visit.game, 0.1);
  assert.deepEqual(rolled, ['kiyo']);
});

test('keys only drop on Apex, and a key too heavy for the player becomes the next lower one', () => {
  const low = onMap(3, 60);
  for (const [level, keyA, keyS] of [[60, 'B', 'B'], [69, 'B', 'B'], [70, 'A', 'A'], [79, 'A', 'A'], [80, 'A', 'S']]) {
    low.player.level = level;
    assert.equal(DropSystem.suited('gateKeyA', low.game.run), GATE_KEYS[keyA], `A at ${level}`);
    assert.equal(DropSystem.suited('gateKeyS', low.game.run), GATE_KEYS[keyS], `S at ${level}`);
  }
  const { state, game } = onMap(2, 40);
  state.drops.clear();
  withRandom(0, () => state.drops.rollItems('camp', { x: 0, y: 0 }, game.run));
  const ids = state.drops.drops.map(({ item }) => item.id);
  assert.ok(ids.includes('meatBait'));
  assert.ok(!ids.some((id) => id.startsWith('gateKey')));
});

test('quests give the promised items on top of the usual ones', () => {
  const { state } = onMap(3, 80);
  const paid = (id, roll = 0.5) => {
    state.drops.clear();
    withRandom(roll, () => QuestGifts.drop(id, { x: 0, y: 0 }, state));
    return state.drops.drops.map(({ item, count }) => `${count} ${item.id}`);
  };
  assert.deepEqual(paid('bait'), ['1 waystoneShard', '2 meatBait']);
  assert.deepEqual(paid('records'), ['1 gateKeyB']);
  assert.deepEqual(paid('temple'), ['1 gateKeyA']);
  assert.deepEqual(paid('walls', 0.5), ['1 gateKeyA']);
  assert.deepEqual(paid('walls', 0.9), ['1 gateKeyS']);
  assert.deepEqual(paid('caravan'), ['1 waystoneShard']);
  assert.deepEqual(QuestGifts.list('bait').map(({ count }) => count), [1, 2]);
});

test('a key gate leaves the other gates and their countdowns alone', () => {
  const { game, state } = apexGround();
  run(game, 1);
  const { gates } = game.run;
  const before = gates.open.map(({ id }) => id);
  const waiting = gates.waiting.length;
  assert.equal(before.length + waiting, 5);
  assert.equal(giveAndUse(GATE_KEYS.B, state), true);
  const { extra } = gates;
  assert.equal(extra.rank, 'B');
  assert.deepEqual(gates.open.filter((gate) => !gate.extra).map(({ id }) => id), before);
  assert.equal(giveAndUse(GATE_KEYS.B, state), false);
  assert.equal(state.player.inventory.count(GATE_KEYS.B.id), 1);
  gates.enterArea(state.area.id, 3);
  assert.equal(gates.extra, extra);
  const loaded = new GateBoard(JSON.parse(JSON.stringify(gates.serialize())));
  loaded.enterArea(state.area.id, 3);
  assert.equal(loaded.extra.id, extra.id);
  assert.deepEqual(loaded.serialize(), gates.serialize());
  gates.clear(extra.id);
  assert.ok(gates.extra === null);
  assert.equal(gates.waiting.length, waiting);
  assert.deepEqual(gates.open.map(({ id }) => id), before);
});

test('an extra rank A gate does not count as the one that is always open', () => {
  const { game, state } = apexGround();
  const { gates } = game.run;
  gates.open = [];
  giveAndUse(GATE_KEYS.A, state);
  gates.waiting = [0];
  state.gates.openGate(state);
  assert.equal(gates.open.filter(({ rank, extra }) => rank === 'A' && !extra).length, 1);
});

test('nobody is pulled into the gate they just opened, but can walk in later', () => {
  const { game, state, player } = apexGround();
  giveAndUse(GATE_KEYS.S, state);
  const { extra } = game.run.gates;
  const gap = Math.hypot(extra.x - player.x, extra.y - player.y);
  assert.ok(Math.abs(gap - GATE_KEY.distance) < 1);
  run(game, GATE_KEY.turning.crack / 2);
  assert.ok(state.gates.turningAge(extra) > 0.2);
  assert.equal(state.showsLabel(extra), false);
  Object.assign(player, { x: extra.x, y: extra.y });
  run(game, GATE_KEY.turning.crack / 2);
  assert.equal(state.gates.progress(extra), 0);
  Object.assign(player, { x: extra.x + 300, y: extra.y });
  run(game, 3);
  assert.equal(game.currentStateName, 'Map');
  assert.ok(state.gates.turning === null);
  state.areaNotice.clear();
  assert.equal(state.showsLabel(extra), true);
  Object.assign(player, { x: extra.x, y: extra.y });
  until(game, () => game.currentStateName === 'Dungeon', 4);
  assert.equal(game.currentStateName, 'Dungeon');
  assert.equal(game.currentState.gate.id, extra.id);
});

test('every place a key gate cannot open has its own reason', () => {
  const visit = apexGround();
  const { state, player, game } = visit;
  const { camps } = state.landmarks;
  const reason = () => ItemUseSystem.reason(GATE_KEYS.A, state)?.standard ?? null;
  assert.equal(reason(), null);
  const spot = { x: player.x, y: player.y };
  Object.assign(player, { x: camps[0].x, y: camps[0].y });
  assert.match(reason(), /camp/);
  const [town] = state.settlements.settlements;
  Object.assign(player, { x: town.x, y: town.zone.y - 200 });
  assert.match(reason(), /town/);
  Object.assign(player, { x: state.entrance.x + 20, y: state.entrance.y });
  assert.match(reason(), /gate/);
  placeFromShore(visit, 40);
  assert.match(reason(), /Stillwater/);
  Object.assign(player, spot);
  player.level = 60;
  assert.match(ItemUseSystem.reason(GATE_KEYS.S, state).standard, /heavy/);
  assert.equal(giveAndUse(GATE_KEYS.S, state), false);
  game.run.difficulty = 2;
  assert.match(reason(), /Apex/);
});

test('five hungry enemies come, eat and walk home, and the rest stay away', () => {
  const { game, state, player } = apexGround();
  const guests = Array.from({ length: 6 }, (_, index) => guest(state, index % 2 ? 'elite' : 'common', index, 300 + index * 10));
  const [homeX, homeY] = [guests[0].x, guests[0].y];
  const sleeper = guest(state, 'common', 0.5, 260, 'sleep');
  const boss = guest(state, 'legend', 2.5, 260);
  const busy = guest(state, 'common', 3.5, 260);
  busy.quest = { id: 'walls', stage: 0, index: 0 };
  state.quests.belongs = () => true;
  assert.equal(giveAndUse(MEAT_BAIT, state), true);
  assert.equal(giveAndUse(MEAT_BAIT, state), false);
  assert.ok(until(game, () => state.bait.guests.length > 0, 2));
  assert.equal(state.bait.guests.length, BAIT.most);
  assert.ok(![sleeper, boss, busy, guests[5]].some((enemy) => state.bait.guests.includes(enemy)));
  player.x -= 200;
  assert.ok(until(game, () => guests.slice(0, 5).every(({ meal }) => meal?.eating), 9));
  assert.equal(state.isFighting(), false);
  assert.ok(guests[0].isOffGuard);
  assert.ok(until(game, () => state.bait.meat === null, 9));
  assert.ok(guests.every(({ meal }) => meal === null));
  assert.ok(until(game, () => guests[0].state === 'idle', 9));
  assert.ok(Math.hypot(guests[0].x - homeX, guests[0].y - homeY) < 30);
  assert.equal(guests[0].strayed, false);
});

test('the first hit at the meat is a sneak attack and wakes everyone there', () => {
  const { game, state, player } = apexGround();
  const guests = [0, 2, 4].map((angle) => guest(state, 'elite', angle, 220));
  giveAndUse(MEAT_BAIT, state);
  player.x -= 200;
  assert.ok(until(game, () => guests.every(({ meal }) => meal?.eating), 9));
  let sneaks = 0;
  state.onSneakHit = () => { sneaks++; };
  DamageSystem.deal(player, guests[0], { clock: game.clock, world: state });
  DamageSystem.deal(player, guests[0], { clock: game.clock, world: state });
  assert.equal(sneaks, 1);
  run(game, 0.1);
  assert.ok(guests.every(({ state: mood }) => !['idle', 'returning'].includes(mood)));
  assert.ok(guests.every(({ meal }) => meal === null));
});

test('a fight far from the camp leaves it asleep, and one close by does not', () => {
  const { state, game } = apexGround();
  const [camp] = state.camps.camps;
  const far = { x: camp.x + BAIT.campAlarm + 60, y: camp.y };
  const near = { x: camp.x + BAIT.campAlarm - 60, y: camp.y };
  const alarmAt = (point, strayed) => {
    const eater = state.spawner.createEnemy('elite', point);
    const friend = state.spawner.createEnemy('common', camp);
    [eater, friend].forEach((enemy) => { enemy.camp = camp.id; });
    Object.assign(eater, { state: 'chasing', strayed });
    Object.assign(camp, { status: 'held', alarm: null });
    state.enemies = [eater, friend];
    state.camps.updateHeld(1 / 60, camp, state);
    return camp.alarm !== null;
  };
  assert.equal(alarmAt(far, true), false);
  assert.equal(alarmAt(near, true), true);
  assert.equal(alarmAt(far, false), true);
  assert.ok(game);
});

test('saving while they eat keeps who they were and where they live', () => {
  const { game, state, player } = apexGround();
  const enemy = guest(state, 'common', 0, 260, 'chat');
  const home = { ...enemy.home };
  giveAndUse(MEAT_BAIT, state);
  player.x -= 200;
  assert.ok(until(game, () => enemy.meal?.eating, 9));
  const saved = JSON.parse(JSON.stringify(state.snapshotWorld().enemies)).find((entry) => entry.home.x === home.x);
  assert.equal(saved.activity.id, 'chat');
  const loaded = state.spawner.restore(player, { enemies: [saved], pending: [] })[0];
  assert.equal(loaded.state, 'returning');
  assert.deepEqual(loaded.home, home);
});

test('bait nobody wants goes to waste, and one is possible again', () => {
  const { game, state } = apexGround();
  giveAndUse(MEAT_BAIT, state);
  assert.ok(until(game, () => state.bait.meat === null, BAIT.waits + 3));
  assert.equal(ItemUseSystem.reason(MEAT_BAIT, state), null);
});

test('leaving the map while they eat lets everyone go', () => {
  const { game, state, player } = apexGround();
  const enemy = guest(state, 'common', 0, 200);
  giveAndUse(MEAT_BAIT, state);
  player.x -= 200;
  assert.ok(until(game, () => enemy.meal !== null, 3));
  state.bait.reset();
  assert.ok(enemy.meal === null);
  assert.equal(enemy.state, 'returning');
});

test('the meat wakes Kiyo at once, even while she rests, and never twice', () => {
  const visit = lakeVisit();
  const { game, state, player } = visit;
  state.lair.log.rest = KIYO_LAKE.rest;
  placeFromShore(visit, 100);
  player.inventory.add(MEAT_BAIT.id, 3);
  assert.equal(ItemUseSystem.use(MEAT_BAIT, state), true);
  assert.equal(ItemUseSystem.use(MEAT_BAIT, state), false);
  assert.equal(player.inventory.count(MEAT_BAIT.id), 2);
  assert.ok(state.bait.meat === null);
  assert.ok(until(game, () => state.lair.awake, 1.5));
  assert.equal(state.enemies.filter(({ swims }) => swims).length, 2);
  assert.equal(ItemUseSystem.use(MEAT_BAIT, state), false);
  assert.equal(player.inventory.count(MEAT_BAIT.id), 2);
});

test('the lake takes no meat before the first sight or while she is awake', () => {
  const early = lakeVisit({ seen: false });
  placeFromShore(early, 100);
  assert.equal(giveAndUse(MEAT_BAIT, early.state), false);
  const visit = wake(lakeVisit());
  assert.ok(visit.state.lair.awake);
  assert.ok(ItemUseSystem.baitReason(visit.state));
});
