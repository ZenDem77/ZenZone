import test from 'node:test';
import assert from 'node:assert/strict';
import { DEATH, LAUGHING, PSYCHO, arena, chain, foe, tap, wait } from './helpers/reaper.mjs';
import { REAPER_EXTRAS } from '../data/reaper/extras.js';
import { CombatSystem } from '../systems/CombatSystem.js';
import { SnapshotSystem } from '../systems/SnapshotSystem.js';

const { share, most, lasts } = REAPER_EXTRAS.worseAndWorse;
const heard = ({ state }) => {
  const names = [];
  const { sound } = state;
  state.sound = (name, options) => { names.push(name); return sound.call(state, name, options); };
  return names;
};
const build = (setup, count) => { for (let i = 0; i < count; i++) setup.player.worseAndWorse.onFinish(setup.game.clock, setup.state); };
const hit = ({ game, state, player }, enemy, type) => {
  player.invincibleUntil = -Infinity;
  return CombatSystem.resolveHit(enemy, player, { attackType: type, clock: game.clock, world: state });
};
const cuts = (setup, enemy, keys) => {
  const taken = [];
  const { landStrike } = setup.player;
  setup.player.landStrike = (...args) => {
    const before = enemy.hp;
    landStrike.apply(setup.player, args);
    taken.push(before - enemy.hp);
  };
  chain(setup, keys);
  setup.player.landStrike = landStrike;
  return taken;
};

test('only the last cut of a combo grows, by the same share for each combo before it, up to the limit', () => {
  const played = (count) => {
    const setup = arena(DEATH);
    const enemy = foe(setup, 90);
    build(setup, count);
    return cuts(setup, enemy, 'LLLEEE');
  };
  const plain = played(0);
  for (const [count, stacks] of [[1, 1], [4, 4], [most, most], [most + 5, most]]) {
    const grown = played(count);
    grown.slice(0, -1).forEach((damage, index) => assert.ok(Math.abs(damage / plain[index] - 1) < 0.01, `cut ${index} at ${count}`));
    assert.ok(Math.abs(grown.at(-1) / plain.at(-1) - (1 + share * stacks)) < 0.01, `${grown.at(-1) / plain.at(-1)} at ${count}`);
  }
});

test('real combos in a row count up, and the name and the bar show the same number', () => {
  const setup = arena(DEATH);
  foe(setup, 90);
  chain(setup, 'LLEE');
  chain(setup, 'LLEEE');
  const { player } = setup;
  assert.equal(player.worseAndWorse.count, 2);
  assert.equal(player.sign.word.count, 2);
  assert.equal(player.stacks.tally, 2);
});

test('red, gold and blue hits end it, normal hits do not', () => {
  for (const [type, left] of [['normal', 4], ['red', 0], ['gold', 0], ['blue', 0]]) {
    const setup = arena(DEATH);
    const enemy = foe(setup, 90);
    build(setup, 4);
    const names = heard(setup);
    hit(setup, enemy, type);
    assert.equal(setup.player.worseAndWorse.count, left, type);
    assert.equal(names.includes('streakLost'), left === 0, type);
    if (left === 0) assert.deepEqual([setup.player.sign.word.text, setup.player.sign.word.count], ['Lost', 4], type);
  }
});

test('a hit ends it during Agony Divine too', () => {
  const setup = arena(DEATH);
  const enemy = foe(setup, 90);
  setup.player.ultimate.land(setup.game.clock, setup.state);
  setup.player.guardUntil = -Infinity;
  build(setup, 3);
  hit(setup, enemy, 'red');
  assert.equal(setup.player.worseAndWorse.count, 0);
});

test('a dropped combo ends it and says how many are gone', () => {
  const setup = arena(DEATH);
  foe(setup, 90);
  build(setup, 3);
  chain(setup, 'LLE');
  for (let i = 0; i < 90 && setup.player.chain.open; i++) wait(setup, 1 / 60);
  assert.equal(setup.player.worseAndWorse.count, 0);
  assert.deepEqual([setup.player.sign.word?.text, setup.player.sign.word?.count], ['Dropped', 3]);
});

test('it runs out quietly when no combo is finished in time', () => {
  const setup = arena(DEATH);
  build(setup, 3);
  const names = heard(setup);
  wait(setup, lasts - 0.1);
  assert.equal(setup.player.worseAndWorse.count, 3);
  wait(setup, 0.2);
  assert.equal(setup.player.worseAndWorse.count, 0);
  assert.ok(!names.includes('streakLost'));
});

test('each step has its sound and the last one its own, only once', () => {
  const setup = arena(DEATH);
  const names = heard(setup);
  build(setup, most + 3);
  assert.equal(names.filter((name) => name === 'streakUp').length, most - 2);
  assert.equal(names.filter((name) => name === 'streakFull').length, 1);
});

test('it comes with the second class upgrade and survives a save', () => {
  assert.equal(arena(LAUGHING).player.worseAndWorse, null);
  const setup = arena(PSYCHO);
  build(setup, 5);
  const saved = JSON.parse(JSON.stringify(SnapshotSystem.capturePlayer(setup.player, setup.game.clock)));
  const other = arena(PSYCHO);
  SnapshotSystem.restorePlayer(other.player, saved, other.game.clock);
  assert.equal(other.player.worseAndWorse.count, 5);
  other.player.worseAndWorse.load({ left: 99, count: 500 }, other.game.clock);
  assert.equal(other.player.worseAndWorse.count, most);
  other.player.worseAndWorse.reset();
  other.player.worseAndWorse.load({ left: 'x', count: 2.5 }, other.game.clock);
  assert.equal(other.player.worseAndWorse.count, 0);
});
