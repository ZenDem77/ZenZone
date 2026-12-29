import test from 'node:test';
import assert from 'node:assert/strict';
import { run } from './helpers/headless.mjs';
import { arenaFight } from './helpers/moonglass.mjs';
import { MOVE_SIGN } from '../data/arena.js';
import { ARENA_BOSSES } from '../data/arenaBosses/index.js';
import { CONFIG } from '../data/config.js';
import { MoveSign } from '../effects/MoveSign.js';

const COLORS = { surge: 'blue', long: 'red', mountain: 'gold', palm: 'red', storm: 'red', step: 'gold' };
const fight = (move) => {
  const visit = arenaFight({ id: 'pash', level: 75 });
  const { game, state, player } = visit;
  const { foe } = state;
  Object.assign(foe, { dormantUntil: -Infinity });
  foe.brain.restUntil = Infinity;
  player.guardUntil = Infinity;
  run(game, 0.1);
  foe.perform(move, 0, state);
  run(game, 0.1);
  return visit;
};

test('every move of a boss with a reward has a name in both text styles', () => {
  for (const { id: boss } of ARENA_BOSSES.filter(({ reward }) => reward)) {
    const { moves } = arenaFight({ id: boss, level: 75 }).state.foe;
    for (const [id, { name }] of Object.entries(moves)) assert.ok(name?.standard && name?.simple, `${boss} ${id}`);
  }
});

for (const [move, color] of Object.entries(COLORS)) {
  test(`${move} shows its name in ${color} before it fires`, () => {
    const { state } = fight(move);
    const { shown } = state.moveSign;
    assert.equal(shown?.name, state.foe.moves[move].name);
    assert.equal(shown.color, CONFIG.theme.telegraph[color]);
    assert.ok(state.moveSign.opacity(state.foe) > 0.5);
    state.render(state.game.ctx);
  });
}

test('the name fades after the attack fired, and the next one replaces it', () => {
  const { game, state } = fight('long');
  const { foe, moveSign } = state;
  run(game, foe.moves.long.windup + MOVE_SIGN.least + MOVE_SIGN.leave);
  assert.equal(moveSign.opacity(foe), 0);
  foe.perform('mountain', 0, state);
  run(game, 0.1);
  assert.equal(moveSign.shown.name, foe.moves.mountain.name);
});

test('the name of a broken attack fades at once', () => {
  const { game, state } = fight('surge');
  const { foe, moveSign } = state;
  run(game, MOVE_SIGN.least);
  assert.equal(moveSign.opacity(foe), 1);
  for (let hit = 0; hit < 2; hit++) {
    foe.strikeSurge('heavy', game.clock, state);
    run(game, 0.6);
  }
  assert.equal(foe.announced, null);
  run(game, MOVE_SIGN.leave + 0.1);
  assert.equal(moveSign.opacity(foe), 0);
});

test('a stun, a defeat and a retry take the name away at once', () => {
  const { game, state } = fight('mountain');
  state.foe.collapse(state);
  run(game, 0.05);
  assert.equal(state.moveSign.opacity(state.foe), 0);
  const other = fight('mountain').state;
  other.foe.alive = false;
  assert.equal(other.moveSign.opacity(other.foe), 0);
  const again = fight('mountain').state;
  again.retry();
  assert.equal(again.moveSign.shown, null);
});

test('the name stays on the screen when the boss is near its edge', () => {
  const view = { left: 0, right: 1000, top: 0, bottom: 600 };
  const boss = { x: 990, y: 130, radius: 40 };
  const spot = MoveSign.place(boss, view, 80);
  assert.ok(spot.x + 80 <= view.right);
  assert.ok(spot.y > boss.y + boss.radius, 'below him, never over his face');
  assert.ok(MoveSign.place({ ...boss, y: 400 }, view, 80).y < 400 - boss.radius);
});
