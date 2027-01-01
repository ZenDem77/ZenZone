import test from 'node:test';
import assert from 'node:assert/strict';
import { press, run } from './helpers/headless.mjs';
import { ARENA_BOSSES } from '../data/arenaBosses/index.js';

const REAL = ARENA_BOSSES.map(({ id }) => id);

const { apexVisit, standAt } = await import('./helpers/moonglass.mjs');
const { StandIns } = await import('./helpers/StandIns.mjs');

test('the game offers Master Pash and Yori, not Matt or Frank', () => {
  assert.deepEqual(REAL, ['pash', 'yori']);
});

test('a save with records of Matt and Frank still opens the pool', () => {
  StandIns.leave();
  const visit = apexVisit();
  const { game, state, place } = visit;
  ['matt', 'frank'].forEach((id) => game.run.arena.noteWin(id, { time: 80, stars: [true, true, true] }));
  game.saveRun();
  game.continueRun(1);
  assert.equal(game.run.arena.record('matt').time, 80);
  standAt(visit, place.edge);
  run(game, 0.05);
  state.openBossList('matt');
  game.render();
  assert.deepEqual(state.bossList.entries.map(({ id }) => id), ['pash', 'yori']);
  assert.equal(state.bossList.entry.id, 'pash');
  press(game, 'ArrowRight');
  run(game, 0.03);
  assert.equal(state.bossList.entry.id, 'yori');
  assert.deepEqual(state.map.landscape.props.filter(({ kind }) => kind === 'moonstone').map(({ boss }) => boss), ['pash', 'yori']);
});
