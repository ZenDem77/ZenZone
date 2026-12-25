import test from 'node:test';
import assert from 'node:assert/strict';
import { newRun, run } from './helpers/headless.mjs';
import { AREAS } from '../data/areas.js';
import { CONFIG } from '../data/config.js';
import { COMBAT_FACES, EXPRESSIONS } from '../data/expressions.js';
import { ENEMY_AI } from '../data/enemies.js';
import { ACTIVITIES } from '../data/camps.js';
import { FaceRenderer } from '../render/FaceRenderer.js';
import { WorldPortal } from '../effects/WorldPortal.js';

const duel = (tierId = 'elite', distance = 200) => {
  const game = newRun('ranged');
  const state = game.currentState;
  Object.defineProperty(state.player, 'maxHp', { value: 1e9 });
  state.player.hp = 1e9;
  const { x, y } = state.player;
  const enemy = state.spawner.createEnemy(tierId, { x: x + distance, y });
  enemy.hp = enemy.maxHp = 1e6;
  state.enemies = [enemy];
  return { game, state, enemy };
};
const heavyAt = (game, player) => {
  player.heavyRelease = { time: game.clock, angle: 0, x: player.x, y: player.y, length: 600, halfWidth: 24 };
};

test('only enemies that have noticed the player can dodge a heavy attack', () => {
  for (const tierId of ['elite', 'legend']) {
    for (const state of ['idle', 'returning', 'alerted']) {
      const { game, state: map, enemy } = duel(tierId);
      Math.random = () => 0;
      enemy.state = state;
      enemy.alertEndsAt = Infinity;
      if (state !== 'alerted') enemy.tier = { ...enemy.tier, detectionRange: 0 };
      heavyAt(game, map.player);
      game.update();
      assert.equal(enemy.brain.heavyDodge.active, state === 'alerted', `${tierId} ${state}`);
    }
  }
  assert.ok(!ENEMY_AI.heavyDodge.eligibleStates.some((state) => ENEMY_AI.heavyDodge.unawareStates.includes(state)));
});

test('faces follow what the enemy is doing', () => {
  const { game, state, enemy } = duel('legend');
  const face = () => enemy.expression.id;
  enemy.tier = { ...enemy.tier, detectionRange: 0 };
  run(game, 0.1);
  assert.equal(face(), 'calm');
  enemy.tier = { ...enemy.tier, detectionRange: 600 };
  run(game, 0.4);
  assert.equal(enemy.state, 'alerted');
  assert.equal(face(), 'surprised');
  for (const type of ['normal', 'red', 'gold']) {
    enemy.state = 'chasing';
    enemy.forceAttack(state.player, type, 'lunge');
    game.update();
    assert.equal(face(), COMBAT_FACES.windup[type]);
  }
  enemy.startRecovery();
  game.update();
  assert.equal(face(), 'strike');
  enemy.recoveryEndsAt = Infinity;
  run(game, CONFIG.enemyView.face.strikeTime + 0.05);
  assert.equal(face(), 'spent');
  enemy.takeDamage(1, game.clock);
  game.update();
  assert.equal(face(), 'hurt');
  enemy.applyStagger(game.clock, 1);
  game.update();
  assert.equal(face(), 'dizzy');
});

test('a feint keeps the face of a real attack until it is cancelled', () => {
  const { game, state, enemy } = duel();
  enemy.state = 'chasing';
  enemy.faceToward(state.player);
  Object.assign(enemy, { attackType: 'normal', attackStyle: 'lunge' });
  enemy.beginWindup({ feint: true });
  game.update();
  assert.equal(enemy.expression.id, COMBAT_FACES.windup.normal);
  enemy.feintCancelAt = enemy.time;
  game.update();
  assert.equal(enemy.expression.id, 'smug');
});

test('every face can be drawn and every state has one', () => {
  const noop = () => {};
  const ctx = new Proxy({}, { get: (target, key) => target[key] ?? noop, set: (target, key, value) => { target[key] = value; return true; } });
  for (const id of Object.keys(EXPRESSIONS)) FaceRenderer.render(ctx, id, 0, 0, 12, { time: 1, age: 0.05 });
  const used = Object.values(COMBAT_FACES).flatMap((entry) => (typeof entry === 'string' ? entry : Object.values(entry)));
  for (const id of [...used, ...Object.values(ACTIVITIES).map((activity) => activity.face)]) assert.ok(EXPRESSIONS[id], id);
});

test('Challenger has four roaming legends, and older saves are topped up', () => {
  const roaming = (state) => state.enemies.filter((enemy) => enemy.roaming).length;
  for (const [index, area] of AREAS.entries()) {
    const game = newRun();
    game.run.difficulty = index + 1;
    game.changeState('Map', { resume: true, rescale: true, player: game.run.player });
    const state = game.currentState;
    assert.equal(roaming(state) + state.spawner.pending.length, area.roamingLegends);
    if (index !== 1) continue;
    assert.equal(area.roamingLegends, 4);
    const old = state.enemies.filter((enemy) => enemy.roaming).slice(0, 2);
    state.enemies = state.enemies.filter((enemy) => !old.includes(enemy));
    game.saveRun();
    game.continueRun(1);
    run(game, 0.2);
    assert.equal(roaming(game.currentState), 4);
  }
});

test('the player comes out of the portal and leaves through it', () => {
  const game = newRun();
  game.changeState('BossRoom', { player: game.run.player });
  const room = game.currentState;
  const spot = WorldPortal.spot(room.room);
  assert.equal(room.intro.presence(), 0);
  assert.ok(Math.abs(room.player.y - spot.y) < 1);
  const { gate, enter } = CONFIG.bossIntro;
  assert.ok(gate.openStart + gate.openDuration <= enter.emergeStart + 0.1);
  assert.ok(enter.walkStart + enter.walkDuration <= gate.closeStart);
  room.intro.finish(false);
  assert.equal(room.intro.presence(), 1);
  assert.equal(room.intro.gateOpening(), 0);
  room.boss.takeDamage(1e9, game.clock);
  run(game, 0.05);
  const { outro } = room;
  outro.time = CONFIG.bossOutro.gate.leaveStart + CONFIG.bossOutro.gate.leaveDuration;
  outro.movePlayer();
  assert.equal(outro.presence(), 0);
  assert.ok(outro.gateOpening() > 0.8);
  assert.ok(Math.hypot(room.player.x - spot.x, room.player.y - spot.y) < 1);
});
