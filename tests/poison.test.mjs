import test from 'node:test';
import assert from 'node:assert/strict';
import { run } from './helpers/headless.mjs';
import { onMap } from './helpers/adventure.mjs';
import { TOTEM } from '../data/items.js';
import { POISON } from '../data/kiyo/fight.js';
import { StatusSystem } from '../systems/StatusSystem.js';

const poisoned = (doses, hp = 1) => {
  const visit = onMap(3, 60);
  const { state, player } = visit;
  state.enemies = [];
  state.spawner.update = () => {};
  player.hp = player.maxHp * hp;
  for (let i = 0; i < doses; i++) player.poison.add(visit.game.clock);
  return { ...visit, poison: player.poison };
};

test('three doses at most, each new one starting the 6 seconds again', () => {
  const { game, poison } = poisoned(5);
  assert.equal(poison.doses, 3);
  assert.equal(poison.left, 6);
  run(game, 2);
  assert.ok(Math.abs(poison.left - 4) < 0.02);
  poison.add(game.clock);
  assert.equal(poison.left, 6);
  assert.equal(poison.doses, 3);
});

test('three doses drain 12.6% of max HP over 6 seconds', () => {
  const { game, player, poison } = poisoned(3);
  for (let i = 0; i < 361; i++) poison.update(player, game.clock + i / 60);
  assert.ok(Math.abs((player.maxHp - player.hp) / player.maxHp - 0.126) < 0.001);
  assert.equal(poison.doses, 0);
});

test('poison leaves 1 HP and never spends a Totem', () => {
  const { game, player } = poisoned(3);
  player.inventory.add(TOTEM.id, 1);
  const totems = player.inventory.count(TOTEM.id);
  player.hp = 2;
  run(game, 5);
  assert.equal(player.hp, 1);
  assert.ok(player.alive);
  assert.equal(player.inventory.count(TOTEM.id), totems);
  player.hp = 0.5;
  run(game, 0.5);
  assert.equal(player.hp, 0.5);
});

test('a heal keeps working through poison', () => {
  const { game, player } = poisoned(3, 0.4);
  const before = player.hp;
  player.healSkill.start(game.clock);
  run(game, 0.5);
  assert.ok(player.healSkill.isActive(game.clock));
  run(game, 6);
  assert.ok(player.hp > before);
});

test('dying, travelling and loading clear it', () => {
  const { game, state, player, poison } = poisoned(3);
  state.resetCombat();
  assert.equal(poison.doses, 0);
  poison.add(game.clock);
  game.changeState('Map', { resume: true, player, rescale: true });
  assert.equal(poison.doses, 0);
});

test('the status shows the doses, and the bar and bubbles draw', () => {
  const { game, state, player } = poisoned(2);
  const status = StatusSystem.collect(player, state, game.clock).find(({ id }) => id === 'poison');
  assert.equal(status.count, 2);
  assert.equal(status.duration, POISON.lasts);
  assert.equal(status.values.drainPct, 1.4);
  game.render();
});
