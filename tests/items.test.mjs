import test from 'node:test';
import assert from 'node:assert/strict';
import { press, run } from './helpers/headless.mjs';
import { onMap, until } from './helpers/adventure.mjs';
import { CAMPFIRE_KIT, FATE_COIN, HUNTERS_WHISTLE, WAYSTONE_SHARD } from '../data/usableItems.js';
import { DamageSystem } from '../systems/DamageSystem.js';
import { ItemUseSystem } from '../systems/ItemUseSystem.js';
import { BlessingPicker } from '../ui/BlessingPicker.js';

const enterDungeon = () => {
  const { game, player } = onMap(3, 80);
  run(game, 3);
  const gate = game.run.gates.open[0];
  game.changeState('Dungeon', { player, gate });
  player.guard(game.clock, Infinity);
  return { game, gate, state: game.currentState, player };
};

test('an item is never spent when it cannot be used', () => {
  const { state, player } = onMap(1);
  const { inventory } = player;
  for (const { id } of [WAYSTONE_SHARD, CAMPFIRE_KIT, FATE_COIN, HUNTERS_WHISTLE]) inventory.add(id, 2);
  state.isFighting = () => true;
  for (const item of [WAYSTONE_SHARD, CAMPFIRE_KIT, FATE_COIN, HUNTERS_WHISTLE]) {
    assert.ok(ItemUseSystem.reason(item, state));
    assert.equal(ItemUseSystem.use(item, state), false);
    assert.equal(inventory.count(item.id), 2);
  }
});

test('no travel item, fire or whistle works in a dungeon', () => {
  const { state, player } = enterDungeon();
  for (const item of [WAYSTONE_SHARD, CAMPFIRE_KIT, HUNTERS_WHISTLE]) {
    player.inventory.add(item.id, 1);
    assert.equal(ItemUseSystem.use(item, state), false);
    assert.equal(player.inventory.count(item.id), 1);
  }
});

test('a waystone survives a reload, brings you back once and then crumbles', () => {
  const { game, state, player } = onMap(1);
  player.inventory.add(WAYSTONE_SHARD.id, 1);
  const spot = { x: Math.round(player.x), y: Math.round(player.y) };
  assert.equal(ItemUseSystem.use(WAYSTONE_SHARD, state), true);
  assert.equal(player.inventory.count(WAYSTONE_SHARD.id), 0);
  game.exitRun(true);
  game.continueRun(1);
  const back = game.currentState;
  assert.deepEqual({ x: back.waystone.x, y: back.waystone.y }, spot);
  back.enemies = [];
  back.player.x += 600;
  back.travelTo('own');
  assert.deepEqual({ x: back.player.x, y: back.player.y }, spot);
  assert.equal(game.run.waystone, null);
});

test('a campfire heals while you stand still beside it', () => {
  const { game, state, player } = onMap(1);
  player.inventory.add(CAMPFIRE_KIT.id, 1);
  assert.equal(ItemUseSystem.use(CAMPFIRE_KIT, state), true);
  state.enemies = [];
  Object.assign(player, { x: state.campfire.x, y: state.campfire.y + 60 });
  player.hp = player.maxHp * 0.2;
  const before = player.hp;
  for (let i = 0; i < 6 * 60; i++) { state.enemies = []; game.update(); }
  assert.ok(player.hp > before + player.maxHp * 0.05);
});

test('a called Legend arrives hunting and never respawns', () => {
  const { game, state, player } = onMap(1);
  player.inventory.add(HUNTERS_WHISTLE.id, 2);
  player.guard(game.clock, Infinity);
  assert.equal(ItemUseSystem.use(HUNTERS_WHISTLE, state), true);
  assert.equal(ItemUseSystem.use(HUNTERS_WHISTLE, state), false);
  assert.ok(until(game, () => state.enemies.some(({ called }) => called), 5));
  const legend = state.enemies.find(({ called }) => called);
  for (let i = 0; i < 3 * 60; i++) { player.guard(game.clock, Infinity); game.update(); }
  assert.ok(state.enemies.includes(legend));
  assert.notEqual(legend.state, 'returning');
  assert.ok(Math.hypot(legend.x - player.x, legend.y - player.y) < 700);
  let queued = 0;
  state.spawner.queueRespawn = (enemy) => { if (enemy === legend) queued++; };
  DamageSystem.deal(null, legend, { clock: game.clock, flat: legend.hp });
  run(game, 1);
  assert.equal(legend.alive, false);
  assert.equal(queued, 0);
});

test('a coin toss changes the blessings once and survives a reload', () => {
  const { game, state, gate, player } = enterDungeon();
  player.inventory.add(FATE_COIN.id, 2);
  state.progress.pending = 1;
  const ids = (offers) => offers.map((offer) => offer.id ?? offer);
  const first = ids(state.blessings.offer(gate.seed));
  assert.equal(state.coinsLeft, 2);
  state.tossCoin();
  const second = ids(state.blessings.offer(gate.seed));
  assert.equal(second.length, first.length);
  assert.ok(second.every((id) => !first.includes(id)));
  assert.equal(state.coinsLeft, 0);
  assert.ok(BlessingPicker.TOSS !== undefined);
  game.exitRun(true);
  game.continueRun(1);
  const back = game.currentState;
  assert.equal(game.currentStateName, 'Dungeon');
  assert.deepEqual(ids(back.blessings.offer(back.gate.seed)), second);
  assert.equal(back.player.inventory.count(FATE_COIN.id), 1);
});
