import test from 'node:test';
import assert from 'node:assert/strict';
import { run } from './helpers/headless.mjs';
import { apexVisit, arenaFight, standAt, until } from './helpers/moonglass.mjs';
import { ARENA_PASH } from '../data/arenaBosses/pash.js';
import { StandIns } from './helpers/StandIns.mjs';
import { TOTEM } from '../data/items.js';
import { CLASSES } from '../data/classes.js';
import { ArenaReward } from '../systems/ArenaReward.js';
import { ArenaLog } from '../world/ArenaLog.js';
import { bossDuel } from '../tools/balance/bossDuel.mjs';
import { ClassSystem } from '../systems/ClassSystem.js';

const calm = (options) => {
  const fight = arenaFight({ id: 'pash', level: 75, ...options });
  fight.state.foe.update = () => {};
  fight.player.guardUntil = -Infinity;
  return fight;
};
const winNow = ({ game, state }) => {
  Object.assign(state.foe, { hp: 0, alive: false });
  assert.ok(until(game, () => state.result, 20));
};
const heard = (state) => {
  const names = [];
  const { sound } = state;
  state.sound = (name, options) => {
    names.push(name);
    sound.call(state, name, options);
  };
  return names;
};

test('his stars are the breath, the Hundred Fists and 150 seconds', () => {
  assert.deepEqual(ARENA_PASH.stars.map(({ kind, need }) => [kind, need]), [['breath', undefined], ['unhit', 'storm'], ['time', 150]]);
});

test('the first star says which attack it means', () => {
  for (const text of Object.values(ARENA_PASH.stars[0].text)) assert.match(text, /blue/);
});

test('a finished Deep Breath fails its star, also when it hits nothing', () => {
  for (const sheltered of [false, true]) {
    const { game, state } = calm();
    assert.equal(state.stars.status()[0], 'open');
    Object.defineProperty(state.player, 'sheltered', { value: sheltered, configurable: true });
    state.startBreath = () => {};
    state.foe.releaseSurge(game.clock, state);
    assert.deepEqual([state.stars.status()[0], state.stars.result(true)[0]], ['failed', false]);
  }
});

test('a broken Deep Breath keeps the star', () => {
  const { game, state } = arenaFight({ id: 'pash', level: 75 });
  const { foe } = state;
  foe.dormantUntil = -Infinity;
  foe.perform('surge', 0, state);
  assert.ok(until(game, () => foe.surge, 3));
  for (let hit = 0; hit < 5; hit++) {
    foe.strikeSurge('normal', game.clock, state);
    run(game, 0.3);
  }
  assert.equal(foe.surge, null);
  run(game, 4);
  assert.equal(state.stars.status()[0], 'open');
});

test('only a touch of the Hundred Fists fails the second star', () => {
  const { state } = calm();
  state.noteBossHit('long');
  assert.equal(state.stars.status()[1], 'open');
  state.noteBossHit('storm');
  assert.equal(state.stars.status()[1], 'failed');
});

test('the first three stars give one Totem, once, and it survives a reload on the result screen', () => {
  const fight = calm();
  const { game, state, player } = fight;
  const names = heard(state);
  winNow(fight);
  assert.deepEqual([player.inventory.count(TOTEM.id), state.result.reward], [1, 'given']);
  assert.ok(!names.includes('totemGain'));
  run(game, 5);
  assert.equal(names.filter((name) => name === 'totemGain').length, 1);
  game.render();
  state.fight({ intro: false });
  state.foe.update = () => {};
  winNow(fight);
  assert.deepEqual([player.inventory.count(TOTEM.id), state.result.reward], [1, null]);
  game.continueRun(1);
  assert.equal(game.run.player.inventory.count(TOTEM.id), 1);
  assert.equal(game.run.arena.record('pash').rewarded, true);
});

test('stars from different fights add up to the Totem', () => {
  const fight = calm();
  const { state, player, game } = fight;
  game.run.arena.noteWin('pash', { time: 80, stars: [false, false, true] });
  state.time = 200;
  winNow(fight);
  assert.deepEqual([player.inventory.count(TOTEM.id), state.result.reward], [1, 'given']);
});

test('with a full bag the Totem waits, and comes when the player looks into the water with room', () => {
  const fight = calm({ before: ({ player }) => player.inventory.add(TOTEM.id, 3) });
  const { game, state, player } = fight;
  winNow(fight);
  assert.deepEqual([player.inventory.count(TOTEM.id), state.result.reward, game.run.arena.record('pash').rewarded], [3, 'full', false]);
  game.render();
  state.leave();
  until(game, () => !game.currentState.cinematic);
  const map = game.currentState;
  map.openBossList('pash');
  assert.equal(player.inventory.count(TOTEM.id), 3);
  assert.equal(ArenaReward.state(ARENA_PASH, game.run.arena), 'waiting');
  game.render();
  map.bossList.close();
  player.inventory.remove(TOTEM.id);
  map.openBossList('pash');
  map.openBossList('pash');
  assert.equal(player.inventory.count(TOTEM.id), 3);
  assert.equal(ArenaReward.state(ARENA_PASH, game.run.arena), 'given');
  game.render();
  game.continueRun(1);
  assert.equal(game.run.player.inventory.count(TOTEM.id), 3);
  assert.equal(game.run.arena.record('pash').rewarded, true);
});

test('a boss without a reward gives nothing, and the list still draws', () => {
  const visit = apexVisit();
  standAt(visit, visit.place.edge);
  visit.game.run.arena.noteWin('matt', { time: 80, stars: [true, true, true] });
  visit.state.openBossList('matt');
  visit.game.render();
  assert.equal(ArenaReward.state(StandIns.get('matt'), visit.game.run.arena), null);
  assert.equal(visit.player.inventory.count(TOTEM.id), 0);
});

test('stars earned under the old placeholder conditions are cleared, times and stuns stay', () => {
  const old = new ArenaLog({ seen: true, visited: true, bosses: { pash: { stars: [true, true, true], time: 70, stun: 500, rewarded: true } } });
  assert.deepEqual(old.record('pash'), { stars: [false, false, false], time: 70, stun: 500, rewarded: false, by: null });
  old.noteWin('pash', { time: 60, stars: [true, false, false] });
  assert.deepEqual(new ArenaLog(old.serialize()).record('pash').stars, [true, false, false]);
});

for (const { id, paths } of CLASSES) {
  test(`the ${id} can earn every star of Master Pash`, () => {
    const earned = [false, false, false];
    for (let seed = 1; seed <= 8 && !earned.every(Boolean); seed++) {
      const { stars } = bossDuel({ classId: id, path: ClassSystem.fullPath(paths[seed % paths.length], 3), foe: 'arenaPash', seed, skill: 'mastered', level: 90, careful: true, limit: 200 });
      stars.forEach((has, index) => { earned[index] ||= has; });
    }
    assert.deepEqual(earned, [true, true, true]);
  });
}
