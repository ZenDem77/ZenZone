import test from 'node:test';
import assert from 'node:assert/strict';
import { run } from './helpers/headless.mjs';
import { arena, cast, gap, until } from './helpers/zenArena.mjs';
import { ZEN_KITS } from '../data/zen.js';
import { ZEN_FACES } from '../data/zenFaces.js';
import { RECORDINGS } from '../data/recordings.js';
import { SOUNDS } from '../data/sounds.js';
import { Boss } from '../entities/Boss.js';
import { CombatSystem } from '../systems/CombatSystem.js';

const { still, stillCut } = ZEN_KITS[3].moves;
const strike = ({ boss, player, game, state }, attackType = 'normal') => CombatSystem.resolveHit(player, boss, { attackType, clock: game.clock, world: state });
const settled = (visit) => {
  cast(visit, 'still');
  until(visit.game, () => visit.boss.script?.name === 'still');
  run(visit.game, still.hold.grace + 0.05);
};

test('only Apex Zen knows Stillness', () => {
  assert.equal(new Boss(0, 0, 1).moves.still, undefined);
  assert.equal(new Boss(0, 0, 2).moves.still, undefined);
  assert.ok(new Boss(0, 0, 3).skills.still);
});

test('in Stillness Zen stands still with closed eyes, and waiting makes him open up without attacking', () => {
  const visit = arena();
  const { boss, game, player, hits, played } = visit;
  settled(visit);
  const spot = { x: boss.x, y: boss.y, angle: boss.angle };
  player.x += 200;
  run(game, still.hold.time * 0.6);
  assert.deepEqual({ x: boss.x, y: boss.y, angle: boss.angle }, spot);
  assert.equal(boss.expression.choose(player), ZEN_FACES.calling);
  until(game, () => boss.state === 'recovery', 3);
  assert.ok(played.includes('stillOpen'));
  assert.ok(boss.recoveryEndsAt - boss.time >= 2);
  run(game, 1);
  assert.deepEqual(hits, []);
  assert.equal(boss.state, 'recovery');
});

test('hitting him draws an instant counter beside the player, and it never moves once shown', () => {
  for (const type of ['normal', 'heavy', 'skill']) {
    const visit = arena();
    const { boss, game, player, hits, played } = visit;
    settled(visit);
    Object.assign(player, { x: 640, y: 620 });
    strike(visit, type);
    assert.equal(boss.state, 'windup', type);
    assert.equal(boss.moveId, 'stillCut');
    assert.ok(played.includes('stillBreak'));
    const { exit } = boss.skills.step;
    const shown = { ...exit };
    player.x += 60;
    run(game, stillCut.windup * 0.6);
    assert.deepEqual({ ...boss.skills.step.exit }, shown);
    player.x -= 60;
    until(game, () => boss.state !== 'windup', 1);
    assert.ok(gap(boss, shown) < 2);
    assert.equal(hits.length, 1);
  }
});

test('leaving the spot after the counter shows avoids it', () => {
  const visit = arena();
  const { boss, game, player, hits } = visit;
  settled(visit);
  strike(visit);
  Object.assign(player, { x: 160, y: 640 });
  until(game, () => boss.state !== 'windup', 1);
  assert.deepEqual(hits, []);
});

test('beasts, wounds and ultimates do not wake him, and hits while his eyes close do nothing', () => {
  const visit = arena();
  cast(visit, 'still');
  run(visit.game, 0.2);
  strike(visit);
  assert.equal(visit.boss.moveId, 'still');
  until(visit.game, () => visit.boss.script?.name === 'still');
  strike(visit);
  assert.equal(visit.boss.script?.name, 'still');
  run(visit.game, still.hold.grace + 0.05);
  for (const type of ['beast', 'burst', 'ultimate']) {
    strike(visit, type);
    assert.equal(visit.boss.script?.name, 'still', type);
  }
});

test('Zen dying or being settled in Stillness leaves nothing behind', () => {
  const visit = arena();
  const { boss } = visit;
  settled(visit);
  boss.settle();
  assert.equal(boss.script, null);
  assert.equal(boss.weakPoint, null);
  assert.equal(boss.still, false);
});

test('Stillness has its own recorded sounds', () => {
  for (const name of ['stillDraw', 'stillHold', 'stillBreak', 'stillOpen']) {
    assert.ok(SOUNDS[name], name);
    assert.ok(RECORDINGS[name], name);
  }
});

test('his combos use Stillness, and plain slashes are no longer half of them', () => {
  const steps = ZEN_KITS[3].combos.flatMap(({ moves }) => moves).map((step) => step.move ?? step);
  assert.ok(steps.filter((id) => id === 'still').length >= 2);
  assert.ok(steps.filter((id) => id === 'slash').length / steps.length < 0.2, `${steps.filter((id) => id === 'slash').length} of ${steps.length}`);
});

test('a Rally whose orb is wiped away, like by Nowhere to Run, ends instead of freezing Zen', () => {
  const visit = arena();
  const { boss, game, state } = visit;
  cast(visit, 'rally', [340, 240], [900, 500]);
  until(game, () => boss.skills.rally.pending);
  state.projectiles = [];
  run(game, 0.1);
  assert.equal(boss.awaiting, false);
  assert.notEqual(boss.state, 'busy');
});
