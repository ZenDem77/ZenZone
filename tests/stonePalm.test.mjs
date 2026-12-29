import test from 'node:test';
import assert from 'node:assert/strict';
import { press, run } from './helpers/headless.mjs';
import { arenaFight, until } from './helpers/moonglass.mjs';
import { ARENA_FLOOR } from '../data/arena.js';
import { STONE_PALM } from '../data/pash/palm.js';
import { AMBIENCE, SOUNDS } from '../data/sounds.js';
import { DamageSystem } from '../systems/DamageSystem.js';
import { StonePalm } from '../render/arena/StonePalm.js';

const still = (state) => {
  state.foe.dormantUntil = Infinity;
  state.foe.brain.restUntil = Infinity;
  state.player.guardUntil = Infinity;
};

test('Master Pash fights on the Stone Palm, the others on the plain mirror', () => {
  assert.ok(arenaFight({ id: 'pash' }).state.map.visuals instanceof StonePalm);
  for (const id of ['matt', 'frank']) assert.ok(!(arenaFight({ id }).state.map.visuals instanceof StonePalm), id);
});

test('the fingers never reach over the fighting floor, open or curled', () => {
  const { fingers } = arenaFight({ id: 'pash' }).state.map.visuals;
  for (const curl of [0, 1]) for (let time = 0; time < 14; time += 0.5) {
    fingers.fingers.forEach((finger) => fingers.joints(finger, curl, time, { x: 0, y: 0 }).forEach(({ ground, size }) => {
      assert.ok(Math.hypot(ground.x, ground.y) - size >= ARENA_FLOOR.floor - 2, `${finger.angle} at ${curl}`);
    }));
  }
});

test('the hand closes in his second phase and is open again on a new try', () => {
  const { game, state } = arenaFight({ id: 'pash' });
  still(state);
  run(game, 1);
  assert.equal(state.map.visuals.curl, 0);
  state.foe.phase = 2;
  run(game, STONE_PALM.curl.time + 0.5);
  assert.equal(state.map.visuals.curl, 1);
  state.fight({ intro: false });
  assert.equal(state.map.visuals.curl, 0);
  still(state);
  run(game, 0.5);
  assert.equal(state.map.visuals.curl, 0);
});

test('the closing hand is heard once', () => {
  const { game, state } = arenaFight({ id: 'pash' });
  still(state);
  const heard = [];
  const sound = state.sound.bind(state);
  state.sound = (name, ...rest) => { heard.push(name); return sound(name, ...rest); };
  state.foe.phase = 2;
  run(game, 2);
  assert.equal(heard.filter((name) => name === 'palmCurl').length, 1);
});

test('the Stone Palm has its own wind', () => {
  const { state } = arenaFight({ id: 'pash' });
  assert.equal(state.soundscape, 'stonePalm');
  assert.ok(AMBIENCE.stonePalm);
  assert.ok(SOUNDS.palmCurl);
  assert.ok(SOUNDS.palmGust);
});

test('Again on the result screen starts over with the intro', () => {
  const { game, state, player } = arenaFight({ id: 'pash' });
  player.guardUntil = -Infinity;
  run(game, 0.05);
  DamageSystem.deal(state.foe, player, { attackType: 'red', clock: game.clock, flat: player.maxHp * 9, world: state });
  assert.ok(until(game, () => state.result));
  run(game, 1);
  press(game, 'Enter');
  run(game, 0.03);
  assert.equal(state.result, null);
  assert.equal(state.cinematic, true);
});
