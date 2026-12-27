import test from 'node:test';
import assert from 'node:assert/strict';
import { run } from './helpers/headless.mjs';
import { onMap } from './helpers/adventure.mjs';
import { zenRoom } from './helpers/zenRoom.mjs';
import { CONFIG } from '../data/config.js';
import { TOTEM, TOTEM_BREAK } from '../data/items.js';
import { ITEM_TEXT } from '../data/usableItems.js';
import { CalloutText } from '../effects/CalloutText.js';
import { TotemBreak } from '../effects/TotemBreak.js';
import { ItemDrop } from '../entities/ItemDrop.js';
import { CheckpointSystem } from '../systems/CheckpointSystem.js';
import { DamageSystem } from '../systems/DamageSystem.js';
import { SnapshotSystem } from '../systems/SnapshotSystem.js';
import { StatusSystem } from '../systems/StatusSystem.js';

const kill = (game, state, player) => {
  player.guardUntil = -Infinity;
  player.invincibleUntil = -Infinity;
  player.totem.survive(player.hp + 1, game.clock, state);
};
const give = (player, count) => { player.inventory.remove(TOTEM.id, player.inventory.count(TOTEM.id)); player.inventory.add(TOTEM.id, count); };

test('a deadly hit breaks a Totem, leaves 30% HP and a moment of safety, then rests for three minutes', () => {
  const { game, state, player } = onMap(3, 80);
  give(player, 2);
  assert.equal(player.totem.survive(player.hp - 1, game.clock, state), player.hp - 1);
  assert.equal(player.inventory.count(TOTEM.id), 2);
  const shown = [];
  const add = state.effects.add.bind(state.effects);
  state.effects.add = (effect) => { shown.push(effect); add(effect); };
  kill(game, state, player);
  assert.ok(shown.some((effect) => effect instanceof TotemBreak));
  assert.equal(player.hp, player.maxHp * TOTEM_BREAK.share);
  assert.equal(player.guardUntil, game.clock + TOTEM_BREAK.guard);
  assert.equal(player.inventory.count(TOTEM.id), 1);
  game.render();
  const deadly = player.hp + 5;
  assert.equal(player.totem.survive(deadly, game.clock + TOTEM_BREAK.rest - 1, state), deadly);
  assert.ok(StatusSystem.collect(player, state, game.clock).some(({ id }) => id === 'totemRest'));
  assert.equal(player.totem.survive(deadly, game.clock + TOTEM_BREAK.rest, state), 0);
  assert.equal(player.inventory.count(TOTEM.id), 0);
  run(game, 1);
  game.render();
});

test('the damage function lets a Totem save the player', () => {
  const { game, state, player } = onMap(3, 80);
  give(player, 1);
  state.enemies = [];
  player.guardUntil = -Infinity;
  player.invincibleUntil = -Infinity;
  DamageSystem.deal(null, player, { clock: game.clock, flat: 1e9, world: state });
  assert.equal(player.hp, player.maxHp * TOTEM_BREAK.share);
  assert.equal(player.inventory.count(TOTEM.id), 0);
});

test('a Totem works once per boss fight, even while resting, and the fight remembers it', () => {
  const { game, state, boss, player } = zenRoom(3);
  give(player, 3);
  player.totem.readyAt = Infinity;
  kill(game, state, player);
  assert.equal(player.inventory.count(TOTEM.id), 2);
  assert.equal(boss.totemSpent, true);
  assert.equal(SnapshotSystem.captureBoss(boss, game.clock).totemSpent, true);
  const deadly = player.hp + 5;
  assert.equal(player.totem.survive(deadly, game.clock + 9999, state), deadly);
  assert.equal(player.inventory.count(TOTEM.id), 2);
});

test('a fall costs the level even with Totems in the bag', () => {
  const { player } = onMap(3, 88);
  give(player, 2);
  assert.ok(CheckpointSystem.reviveState(player).level < 88);
});

test('a full stack says so once per approach, and the last one picked up shows the limit', () => {
  const { game, state, player } = onMap(3, 80);
  state.enemies = [];
  give(player, TOTEM.stackLimit - 1);
  const said = [];
  const add = state.effects.add.bind(state.effects);
  state.effects.add = (effect) => { if (effect instanceof CalloutText) said.push(effect.text); add(effect); };
  const { drops } = state;
  const place = () => {
    const drop = new ItemDrop(TOTEM, player.x, player.y, 1);
    drop.landed = true;
    drop.age = 1;
    return drop;
  };
  drops.drops.push(place());
  run(game, 1);
  assert.deepEqual(said, [`Totem ${TOTEM.stackLimit}/${TOTEM.stackLimit}`]);
  const drop = place();
  drops.drops.push(drop);
  run(game, 2);
  assert.equal(said.length, 2);
  assert.match(said[1], /^Full 3\/3$/);
  const { x } = player;
  player.x += CONFIG.itemDrops.full.away + 60;
  run(game, 0.1);
  player.x = x;
  run(game, 0.5);
  assert.equal(said.length, 3);
  assert.ok(drops.drops.includes(drop));
  assert.ok(ITEM_TEXT.limit.standard.includes('{limit}'));
});
