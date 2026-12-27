import test from 'node:test';
import assert from 'node:assert/strict';
import { newRun, run } from './helpers/headless.mjs';
import { MAGE_LOCK, SHOOTER_LOCK, SUMMONER_LOCK } from '../data/targetLock.js';
import { CLASSES } from '../data/classes.js';
import { ClassSystem } from '../systems/ClassSystem.js';

const TICK = 1 / 60;
const arena = (path = [], rank = 0, classId = 'ranged') => {
  const game = newRun(classId);
  const state = game.currentState;
  Object.assign(state, { enemies: [], camps: null });
  state.spawner.update = () => {};
  Object.assign(state.map, { blocksCircle: () => false, blocksEntity: () => false, resolveCircle() {} });
  const { player } = state;
  player.levelCap = 100;
  player.level = 80;
  if (path.length) player.setPath(path, rank);
  Object.assign(game.input.mouse, { x: 640, y: 660 });
  const foe = (x, y = 0, walk = null) => {
    const enemy = state.spawner.createEnemy('elite', { x: player.x + x, y: player.y + y });
    Object.assign(enemy, { maxHp: 1e12, hp: 1e12, state: 'chasing', recoil() {}, applyKnockback() {}, update(dt) { if (walk) Object.assign(this, { x: this.x + walk.x * dt, y: this.y + walk.y * dt }); } });
    state.enemies.push(enemy);
    return enemy;
  };
  const down = (code) => {
    game.input.keysDown.add(code);
    game.input.pressed.push({ code, time: game.clock });
  };
  const up = (code) => game.input.keysDown.delete(code);
  return { game, state, player, foe, down, up };
};
const click = ({ game }) => {
  game.input.mouse.buttons.add('Mouse0');
  game.input.pressed.push({ code: 'Mouse0', time: game.clock });
  run(game, TICK);
  game.input.mouse.buttons.delete('Mouse0');
};
const down90 = (angle) => Math.abs(angle - Math.PI / 2) < 0.1;

test('a normal arrow flies at the marked enemy with the cursor elsewhere', () => {
  const setup = arena();
  const enemy = setup.foe(250);
  run(setup.game, 0.05);
  assert.equal(setup.player.lock.target, enemy);
  click(setup);
  run(setup.game, 1);
  assert.ok(enemy.hp < enemy.maxHp);
});

test('nobody in reach leaves the aim to the cursor', () => {
  const setup = arena();
  setup.foe(SHOOTER_LOCK.take + 120);
  run(setup.game, 0.05);
  assert.equal(setup.player.lock.target, null);
  assert.ok(down90(setup.player.aimAngle));
});

test('an arrow at the edge of the lock still arrives', () => {
  const setup = arena();
  const enemy = setup.foe(0);
  enemy.x = setup.player.x + SHOOTER_LOCK.take + enemy.radius - 1;
  run(setup.game, 0.05);
  assert.equal(setup.player.lock.target, enemy);
  click(setup);
  run(setup.game, 1);
  assert.ok(enemy.hp < enemy.maxHp);
});

test('arrows are aimed ahead of a walking enemy, but never far ahead and never follow it', () => {
  const setup = arena();
  const { player, game } = setup;
  const enemy = setup.foe(250, -60, { x: 0, y: 130 });
  run(game, 0.4);
  assert.ok(player.aimPoint.y > enemy.y + 10);
  click(setup);
  run(game, 0.8);
  assert.ok(enemy.hp < enemy.maxHp);
  enemy.update = function (dt) { this.y += 2000 * dt * (this.y > player.y ? -1 : 1); };
  for (let i = 0; i < 60; i++) {
    const seen = { x: enemy.x, y: enemy.y };
    run(game, TICK);
    assert.ok(Math.hypot(player.aimPoint.x - seen.x, player.aimPoint.y - seen.y) <= SHOOTER_LOCK.lead.most + 1e-6);
  }
  const still = arena();
  const dodger = still.foe(250);
  run(still.game, 0.1);
  click(still);
  for (let i = 0; i < 60 && still.state.projectiles.length === 0; i++) run(still.game, TICK);
  dodger.y += 200;
  run(still.game, 0.6);
  assert.equal(dodger.hp, dodger.maxHp);
});

test('the heavy arrow goes to the cursor, and holding it never switches the mark', () => {
  const setup = arena();
  const { game, player, state } = setup;
  const first = setup.foe(200);
  setup.foe(0, 280);
  Object.assign(game.input.mouse, { x: 340, y: 360 });
  run(game, 0.05);
  assert.equal(player.lock.target, first);
  game.input.mouse.buttons.add('Mouse0');
  game.input.pressed.push({ code: 'Mouse0', time: game.clock });
  run(game, 0.3);
  assert.ok(player.heavy.charging);
  Object.assign(game.input.mouse, { x: 640, y: 660 });
  run(game, 0.5);
  assert.ok(down90(player.aimAngle));
  assert.equal(player.lock.target, first);
  game.input.mouse.buttons.delete('Mouse0');
  run(game, TICK);
  assert.ok(down90(state.projectiles.at(-1).angle));
});

test('a quick E lands on the marked enemy, a held E on the cursor when let go', () => {
  const setup = arena(['marksman', 'deadeye'], 4);
  const { game, player } = setup;
  const enemy = setup.foe(260);
  run(game, 0.05);
  setup.down('KeyE');
  run(game, 0.08);
  assert.equal(player.pathSkill.zone, null);
  setup.up('KeyE');
  run(game, 0.6);
  assert.ok(Math.hypot(player.pathSkill.zone.x - enemy.x, player.pathSkill.zone.y - enemy.y) < 5);
  player.pathSkill.reset();
  player.pathSkill.readyAt = -Infinity;
  setup.down('KeyE');
  run(game, 0.5);
  assert.equal(player.pathSkill.zone, null);
  assert.ok(player.skillAim.byHand);
  setup.up('KeyE');
  run(game, 0.6);
  const { zone } = player.pathSkill;
  assert.ok(zone.y - player.y > 150 && Math.abs(zone.x - player.x) < 30);
  assert.equal(player.handAiming, false);
});

test('a quick Q fires Zero Star at the marked enemy, a held Q toward the cursor', () => {
  for (const held of [false, true]) {
    const setup = arena(['marksman', 'deadeye', 'astralHunter'], 4);
    const { game, player } = setup;
    const [marked, below] = [setup.foe(250), setup.foe(0, 600)];
    player.ultimate.charge = 1;
    run(game, 0.05);
    setup.down('KeyQ');
    run(game, held ? 0.4 : 0.05);
    assert.equal(player.ultimate.charged, true);
    setup.up('KeyQ');
    run(game, TICK);
    assert.deepEqual(player.ultimate.targets, [held ? below : marked]);
  }
});

test('a dash, a stun or a pause drops a held skill without using it', () => {
  for (const stop of [
    ({ game }) => game.input.pressed.push({ code: 'Mouse2', time: game.clock }),
    ({ game, player }) => { player.isStaggered = (clock) => clock < game.clock + 1; },
    ({ game }) => { game.input.suppressHeld(); },
  ]) {
    const setup = arena(['marksman', 'deadeye'], 4);
    setup.foe(260);
    run(setup.game, 0.05);
    setup.down('KeyE');
    run(setup.game, 0.4);
    assert.ok(setup.player.skillAim.active);
    stop(setup);
    run(setup.game, TICK * 2);
    setup.up('KeyE');
    run(setup.game, 0.5);
    assert.equal(setup.player.skillAim.active, false);
    assert.equal(setup.player.pathSkill.zone, null);
    assert.ok(setup.player.pathSkill.isReady(setup.game.clock));
  }
});

test('skills that need no aim still work the moment the key goes down', () => {
  const setup = arena(['windrunner'], 2);
  const next = setup.player.classDef.paths.find(({ id }) => id === 'windrunner').next.id;
  setup.player.setPath(['windrunner', next], 4);
  setup.down('KeyE');
  run(setup.game, 0.5);
  assert.ok(setup.player.pathSkill.isFast(setup.game.clock));
});

test('an enemy behind a wall is only marked when nobody else is in sight', () => {
  const setup = arena();
  const { game, player, state } = setup;
  state.map.blocksCircle = ({ x, y }) => Math.abs(x - (player.x + 90)) < 15 && Math.abs(y - player.y) < 60;
  const hidden = setup.foe(150);
  run(game, 0.05);
  assert.equal(player.lock.target, hidden);
  const open = setup.foe(-280);
  run(game, SHOOTER_LOCK.sight.hiddenFor + 0.2);
  assert.equal(player.lock.target, open);
});

const SHOOTERS = CLASSES.filter(({ targetLock }) => targetLock.aim);
const BUILDS = SHOOTERS.flatMap(({ id, paths }) => paths.flatMap((branch) => ClassSystem.fullPaths(branch, 3).map((path) => [id, path])));

test('bolts reach an enemy at the edge of the lock, and beyond it the aim stays on the cursor', () => {
  for (const [classId, lock] of [['summon', SUMMONER_LOCK], ['mage', MAGE_LOCK]]) {
    const setup = arena([], 0, classId);
    const { game, player } = setup;
    const enemy = setup.foe(0);
    enemy.x = player.x + lock.leave + enemy.radius + 20;
    run(game, 0.05);
    assert.equal(player.lock.target, null);
    assert.ok(down90(player.aimAngle));
    enemy.x = player.x + lock.take + enemy.radius - 1;
    run(game, 0.05);
    assert.equal(player.lock.target, enemy);
    click(setup);
    run(game, 1);
    assert.ok(enemy.hp < enemy.maxHp, classId);
  }
});

test('longer shots mark enemies farther away', () => {
  const setup = arena([], 0, 'mage');
  const { game, player } = setup;
  const enemy = setup.foe(420);
  run(game, 0.05);
  assert.equal(player.lock.target, null);
  player.captor = { grips: false };
  run(game, 0.05);
  assert.equal(player.lock.target, enemy);
});

test('the heavy attack of every shooter lands at the cursor', () => {
  for (const [classId, path] of BUILDS) {
    const setup = arena(path, 4, classId);
    const { game, player } = setup;
    setup.foe(150);
    run(game, 0.05);
    game.input.mouse.buttons.add('Mouse0');
    game.input.pressed.push({ code: 'Mouse0', time: game.clock });
    run(game, 0.6);
    game.input.mouse.buttons.delete('Mouse0');
    run(game, TICK);
    assert.ok(Math.abs(player.heavyRelease.angle - Math.PI / 2) < 0.1, path.join());
  }
});

test('every aimed skill and ultimate goes to the marked enemy on a quick press and to the cursor when held', () => {
  for (const [classId, path] of BUILDS) {
    for (const [slot, key] of [['pathSkill', 'KeyE'], ['ultimate', 'KeyQ']]) {
      for (const held of [false, true]) {
        const setup = arena(path, 4, classId);
        const { game, player, state } = setup;
        const skill = player[slot];
        assert.equal(Boolean(skill.settings.aimed), Boolean(skill.settings.castRange || skill.settings.length), skill.settings.name);
        if (!skill.settings.aimed) continue;
        setup.foe(180);
        player.ultimate.charge = 1;
        run(game, 0.05);
        setup.down(key);
        run(game, held ? 0.4 : 0.05);
        assert.equal(player.skillAim.byHand, held);
        game.render();
        const shape = skill.aimShape(state);
        const at = shape.length && !shape.across ? { x: Math.cos(player.aimAngle), y: Math.sin(player.aimAngle) } : { x: shape.x - player.x, y: shape.y - player.y };
        assert.ok(held ? at.y > Math.abs(at.x) * 5 : at.x > Math.abs(at.y) * 5, `${skill.settings.name} ${held}`);
        setup.up(key);
        run(game, TICK);
        assert.equal(slot === 'ultimate' ? Boolean(state.ultimateScene) || held : Boolean(skill.pending), true, skill.settings.name);
      }
    }
  }
});

test('a blink without a direction key goes toward the cursor, not into the marked enemy', () => {
  const setup = arena(['windrunner', 'tempest'], 4);
  const { game, player } = setup;
  const from = { x: player.x, y: player.y };
  setup.foe(300);
  run(game, 0.05);
  setup.down('KeyE');
  run(game, 0.5);
  assert.ok(player.y - from.y > 100 && Math.abs(player.x - from.x) < 40);
});
