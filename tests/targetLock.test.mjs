import test from 'node:test';
import assert from 'node:assert/strict';
import { newRun, run } from './helpers/headless.mjs';
import { CLASSES } from '../data/classes.js';
import { TARGET_LOCK } from '../data/targetLock.js';

const arena = (classId) => {
  const game = newRun(classId);
  const state = game.currentState;
  Object.assign(state, { enemies: [], camps: null });
  state.spawner.update = () => {};
  state.map.blocksCircle = () => false;
  state.map.resolveCircle = () => {};
  const { player } = state;
  Object.assign(game.input.mouse, { x: 640, y: 660 });
  const foe = (x, y = 0) => {
    const enemy = state.spawner.createEnemy('elite', { x: player.x + x, y: player.y + y });
    Object.assign(enemy, { maxHp: 1e9, hp: 1e9, state: 'chasing', update() {}, recoil() {} });
    state.enemies.push(enemy);
    return enemy;
  };
  return { game, state, player, foe };
};
const press = ({ game }, code) => game.input.pressed.push({ code, time: game.clock });

for (const classId of ['melee', 'katana', 'scythe']) {
  test(`${classId} turns to the marked enemy and hits it with the cursor elsewhere`, () => {
    const setup = arena(classId);
    const { game, player, foe } = setup;
    const first = foe(100);
    const second = foe(-160);
    run(game, 0.05);
    assert.equal(player.lock.target, first);
    assert.ok(Math.abs(player.aimAngle) < 0.05);
    game.input.mouse.buttons.add('Mouse0');
    press(setup, 'Mouse0');
    run(game, 1 / 60);
    game.input.mouse.buttons.delete('Mouse0');
    run(game, 0.5);
    assert.ok(first.hp < first.maxHp);
    Object.assign(game.input.mouse, { x: 640 + second.x - player.x, y: 360 });
    run(game, TARGET_LOCK.pointFor + 0.1);
    assert.equal(player.lock.target, second);
    second.alive = false;
    run(game, 0.05);
    assert.equal(player.lock.target, first);
    first.x += 1000;
    run(game, 0.05);
    assert.equal(player.lock.target, null);
    Object.assign(game.input.mouse, { x: 640, y: 660 });
    run(game, 0.05);
    assert.ok(Math.abs(player.aimAngle - Math.PI / 2) < 0.2);
  });

  test(`${classId} still dashes toward the cursor, not the marked enemy`, () => {
    const setup = arena(classId);
    setup.foe(100);
    run(setup.game, 0.05);
    press(setup, 'Mouse2');
    run(setup.game, 1 / 60);
    assert.ok(setup.player.dashDirection.y > 0.95);
  });
}

test('every class marks an enemy by itself, and only close-range classes send their heavy at it', () => {
  for (const { id, targetLock } of CLASSES) {
    const { game, player, foe } = arena(id);
    const enemy = foe(150);
    run(game, 0.05);
    assert.equal(player.lock.target, enemy, id);
    assert.ok(Math.abs(player.aimAngle) < 0.05, id);
    assert.equal(Boolean(player.skillAim), ['ranged', 'summon', 'mage'].includes(id));
    assert.ok(targetLock);
  }
});
