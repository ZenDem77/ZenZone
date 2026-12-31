import test from 'node:test';
import assert from 'node:assert/strict';
import { run } from './helpers/headless.mjs';
import { arena, gap, place, until } from './helpers/zenArena.mjs';
import { zenRoom } from './helpers/zenRoom.mjs';
import { CONFIG } from '../data/config.js';
import { RECORDINGS } from '../data/recordings.js';
import { SOUNDS } from '../data/sounds.js';
import { ALL_FOUR } from '../data/zenAllFour.js';
import { ZEN_LINES } from '../data/zenLines.js';
import { Boss } from '../entities/Boss.js';
import { FriendEcho } from '../entities/zen/FriendEcho.js';
import { CombatSystem } from '../systems/CombatSystem.js';
import { DamageSystem } from '../systems/DamageSystem.js';

const ready = (visit, { used = true, left = ALL_FOUR.when - 0.02 } = {}) => {
  const { boss, state } = visit;
  place(visit);
  state.pleaded = true;
  boss.ultimate.used = used;
  boss.hp = boss.maxHp * left;
};
const begun = (visit) => {
  ready(visit);
  until(visit.game, () => visit.boss.skills.allFour.casting, 3);
};
const echoes = ({ boss }) => boss.hazards.filter((hazard) => hazard instanceof FriendEcho);

test('only Apex Zen can call all four', () => {
  assert.equal(new Boss(0, 0, 2).skills.allFour, undefined);
  assert.ok(new Boss(0, 0, 3).skills.allFour);
});

test('All Four waits for the ultimate and for low HP', () => {
  for (const given of [{ used: false, left: 0.5 }, { left: ALL_FOUR.when + 0.05 }]) {
    const visit = arena();
    ready(visit, given);
    if (!given.used) visit.boss.ultimate.charge = 0;
    run(visit.game, 3);
    assert.equal(visit.boss.skills.allFour.used, false);
  }
});

test('the four friends attack one after another in their order, then Zen strikes himself, once per fight', () => {
  const visit = arena();
  const { boss, game, player, played } = visit;
  begun(visit);
  const seen = [];
  let most = 0;
  until(game, () => {
    for (const echo of echoes(visit)) if (!seen.includes(echo.friend.tierId)) seen.push(echo.friend.tierId);
    most = Math.max(most, echoes(visit).filter((echo) => !echo.landed).length);
    Object.assign(player, { x: 640, y: 430 });
    return boss.moveId === 'fifth';
  }, 25);
  assert.deepEqual(seen, ALL_FOUR.calls.map(({ id }) => id));
  assert.deepEqual(seen, ['matt', 'qyrie', 'terence', 'frank']);
  assert.equal(most, 1);
  assert.equal(boss.attackType, 'gold');
  assert.ok(played.includes('allCall') && played.includes('allGather'));
  until(game, () => boss.state === 'recovery', 3);
  assert.ok(boss.recoveryEndsAt - boss.time >= ALL_FOUR.opening - 0.1);
  boss.brain.restUntil = 0;
  run(game, 4);
  assert.equal(boss.skills.allFour.casting, false);
  assert.equal(boss.skills.allFour.used, true);
});

test('he counts them, and counts himself as the fifth', () => {
  const words = ZEN_LINES.count.map(({ text }) => text.standard);
  assert.equal(words.length, ALL_FOUR.calls.length + 1);
  assert.match(words.at(-1), /Five/);
});

test('nothing stuns or pushes him while he calls them, but he can be hurt and beaten', () => {
  const visit = arena();
  const { boss, game, player, state } = visit;
  begun(visit);
  run(game, 0.5);
  boss.applyStagger(game.clock, 1, { type: 'heavy' });
  assert.equal(boss.skills.allFour.casting, true);
  const { hp } = boss;
  CombatSystem.resolveHit(player, boss, { attackType: 'normal', clock: game.clock, world: state });
  assert.ok(boss.hp < hp);
  boss.ultimate.used = true;
  DamageSystem.deal(null, boss, { clock: game.clock, flat: 1e9, world: state });
  assert.equal(boss.alive, false);
  run(game, 0.05);
  assert.equal(boss.hazards.length, 0);
  assert.equal(boss.skills.allFour.casting, false);
});

test('parrying his last blow stuns him', () => {
  const visit = arena();
  const { boss, game, player } = visit;
  begun(visit);
  let parried = 0;
  player.tryDefend = (attacker) => { parried++; attacker.applyParryStagger(1); return true; };
  until(game, () => boss.moveId === 'fifth', 25);
  assert.ok(gap(boss.skills.step.exit, player) < 200);
  parried = 0;
  until(game, () => boss.state !== 'windup', 3);
  assert.equal(parried, 1);
  assert.equal(boss.state, 'staggered');
});

test('the parry timing of the last blow is measured where it will land', () => {
  const visit = arena();
  const { boss, game, player } = visit;
  begun(visit);
  until(game, () => boss.moveId === 'fifth', 25);
  assert.ok(boss.goldHitIn(player) <= boss.hitAt - boss.time + 0.01);
  Object.assign(player, { x: boss.skills.step.exit.x > 640 ? 60 : 1220, y: 60 });
  assert.equal(boss.goldHitIn(player), Infinity);
});

test('a saved fight remembers that All Four was used', () => {
  for (const used of [true, false]) {
    const { boss, game, state, player } = zenRoom(3);
    boss.skills.allFour.used = used;
    const snapshot = JSON.parse(JSON.stringify(state.snapshot()));
    game.changeState('BossRoom', { player, snapshot });
    assert.equal(game.currentState.boss.skills.allFour.used, used);
  }
});

test('when the player falls, the friends stop', () => {
  const visit = zenRoom(3);
  const { boss, game, player, state } = visit;
  begun(visit);
  run(game, ALL_FOUR.gather + 0.8);
  DamageSystem.deal(boss, player, { clock: game.clock, flat: 1e9, world: state });
  if (player.alive) player.takeDamage(1e9, game.clock);
  run(game, 0.3);
  assert.equal(boss.skills.allFour.casting, false);
  assert.equal(echoes(visit).length, 0);
});

test('All Four has its own recorded sounds', () => {
  for (const name of ['allCall', 'allGather', 'fifthDraw', 'fifthOut']) {
    assert.ok(SOUNDS[name], name);
    assert.ok(RECORDINGS[name], name);
  }
  assert.ok(CONFIG.boss);
});
