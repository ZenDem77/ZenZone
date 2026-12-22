import test from 'node:test';
import assert from 'node:assert/strict';
import { newRun, run } from './helpers/headless.mjs';
import { CONFIG } from '../data/config.js';
import { WaterRipple } from '../effects/WaterRipple.js';
import { WaterWake } from '../effects/WaterWake.js';
import { WaterBody } from '../render/WaterBody.js';
import { SeededRandom } from '../render/SeededRandom.js';

const pondRun = () => {
  const game = newRun('melee');
  const state = game.currentState;
  state.enemies = [];
  state.spawner.update = () => {};
  const [pond] = state.map.ponds;
  state.player.x = pond.x;
  state.player.y = pond.y;
  const heard = [];
  state.sound = (name, options) => heard.push({ name, ...options });
  state.water.clear();
  return { game, state, pond, heard, water: state.water, player: state.player };
};
const count = (effects, type) => effects.filter((effect) => effect instanceof type).length;
const names = (heard) => heard.map(({ name }) => name);

test('standing still in water makes rings but no wake', () => {
  const { water, player, state } = pondRun();
  for (let i = 0; i < 180; i++) water.update(1 / 60, [player], state);
  assert.equal(count(water.interaction.surface, WaterWake), 0);
  assert.ok(count(water.interaction.surface, WaterRipple) >= 2);
});

test('moving through water leaves a wake, and a dash is heard once', () => {
  const { water, player, state, heard } = pondRun();
  water.update(1 / 60, [player], state);
  for (let i = 0; i < 20; i++) { player.x += 2; water.update(1 / 60, [player], state); }
  assert.ok(count(water.interaction.surface, WaterWake) >= 2);
  for (let i = 0; i < 6; i++) { player.x -= 12; water.update(1 / 60, [player], state); }
  assert.equal(names(heard).filter((name) => name === 'waterRush').length, 1);
});

test('walking in splashes, dashing in plunges, and leaving drips with wet marks', () => {
  for (const [step, sound] of [[2, 'waterSplash'], [12, 'waterPlunge']]) {
    const { water, player, state, pond, heard } = pondRun();
    player.x = pond.x - pond.extent - 30;
    while (!water.inWater(player)) { water.update(1 / 60, [player], state); player.x += step; }
    water.update(1 / 60, [player], state);
    assert.ok(names(heard).includes(sound), sound);
    while (water.inWater(player)) { player.x -= step; water.update(1 / 60, [player], state); }
    for (let i = 0; i < 20; i++) { player.x -= 3; water.update(1 / 60, [player], state); }
    assert.ok(names(heard).includes('waterExit'));
    assert.ok(water.interaction.marks.length >= 2);
  }
});

test('splashes only happen in water, and bigger bodies sound deeper', () => {
  const { water, state, pond, heard } = pondRun();
  assert.equal(water.splash('drop', { x: pond.x + pond.extent + 50, y: pond.y }, state), false);
  assert.equal(heard.length, 0);
  water.splash('fall', pond, state, 15);
  water.splash('fall', pond, state, 45);
  assert.ok(heard[0].pitch > heard[1].pitch);
});

test('water effects stay within their limits, fade out and clear', () => {
  const { water, state, pond } = pondRun();
  for (let i = 0; i < 60; i++) water.splash('blast', pond, state);
  const { maxSurface, maxDroplets } = CONFIG.water.interaction;
  assert.ok(water.interaction.surface.length <= maxSurface && water.interaction.droplets.length <= maxDroplets);
  for (let i = 0; i < 300; i++) water.updateEffects(1 / 60);
  assert.equal(water.interaction.surface.length + water.interaction.droplets.length, 0);
  water.splash('enter', pond, state);
  water.clear();
  assert.equal(water.interaction.surface.length, 0);
});

test('wading fades with depth and never hides anyone on land', () => {
  const { water, player, state, pond } = pondRun();
  let drawn = [];
  const draw = (ctx, entity, blend) => drawn.push(blend);
  player.x = pond.x - pond.extent - 60;
  water.update(1 / 60, [player], state);
  water.renderWade(null, player, draw);
  assert.deepEqual(drawn, []);
  player.x = pond.x;
  water.update(1 / 60, [player], state);
  water.renderWade(null, player, draw);
  for (let i = 0; i < 30; i++) water.update(1 / 60, [player], state);
  water.renderWade(null, player, draw);
  assert.ok(drawn[0] > 0 && drawn[0] < 1);
  assert.equal(drawn[1], 1);
});

test('a pond looks the same every run', () => {
  const { pond } = pondRun();
  const build = () => new WaterBody(pond, new SeededRandom(5), () => null);
  const look = ({ lilyPads, reeds, pebbles, surface }) => JSON.stringify([lilyPads, reeds, pebbles, surface.glints, surface.sparkles]);
  assert.equal(look(build()), look(build()));
});

test('water keeps its movement speeds', () => {
  const { water, player, state } = pondRun();
  for (let i = 0; i < 30; i++) water.update(1 / 60, [player], state);
  assert.ok(Math.abs(water.speedMultiplier(player) - CONFIG.water.waterSpeedMultiplier) < 1e-9);
  assert.equal(water.dashMultiplier(player), CONFIG.water.waterDashMultiplier);
});

test('a run in the pond plays without errors', () => {
  const { game, water } = pondRun();
  run(game, 8);
  assert.ok(water.interaction.surface.length > 0);
});
