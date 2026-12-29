import test from 'node:test';
import assert from 'node:assert/strict';
import { newRun, press, run, storage } from './helpers/headless.mjs';
import { ShieldOutline } from '../ui/ShieldOutline.js';
import { CONFIG } from '../data/config.js';
import { CLASSES } from '../data/classes.js';
import { CLASS_CRYSTAL, UPGRADE_CRYSTAL } from '../data/items.js';
import { ClassSystem } from '../systems/ClassSystem.js';
import { CombatSystem } from '../systems/CombatSystem.js';
import { DamageSystem } from '../systems/DamageSystem.js';
import { SaveSystem } from '../systems/SaveSystem.js';
import { SnapshotSystem } from '../systems/SnapshotSystem.js';
import { PathText } from '../ui/character/PathText.js';

const near = (actual, expected, message) => assert.ok(Math.abs(actual - expected) < 1e-6 * Math.max(1, Math.abs(expected)), `${message ?? ''} ${actual} != ${expected}`);

const castTime = CONFIG.skillCast.windup + 1 / 30;

const arena = (classId, path = [], level = 50) => {
  const game = newRun(classId);
  const state = game.currentState;
  Object.assign(state, { enemies: [], camps: null });
  state.spawner.update = () => {};
  state.grantTitles = () => {};
  const { player } = state;
  player.levelCap = 100;
  player.level = level;
  player.setPath(path);
  player.hp = player.maxHp;
  game.input.mouse.x = 1000;
  game.input.mouse.y = 360;
  return { game, state, player };
};

const dummy = (state, x, y = 0, tier = 'elite') => {
  const enemy = state.spawner.createEnemy(tier, { x: state.player.x + x, y: state.player.y + y });
  Object.assign(enemy, { maxHp: 1e9, hp: 1e9, dormantUntil: Infinity, level: state.player.level });
  state.enemies.push(enemy);
  return enemy;
};

const lost = (enemy) => 1e9 - enemy.hp;
const unit = (player, enemy) => DamageSystem.calculate(player, enemy, 'normal');

const beatZen = (game) => {
  game.changeState('BossRoom', { player: game.run.player });
  const room = game.currentState;
  room.intro.finish(false);
  run(game, 0.2);
  room.boss.takeDamage(1e9, game.clock, room.player);
  run(game, 0.2);
  return room;
};

const click = (game, button) => {
  Object.assign(game.input.mouse, { x: button.x + button.width / 2, y: button.y + button.height / 2 });
  press(game, 'Mouse0');
  game.update();
  game.input.mouse.buttons.clear();
};

test('Zen drops one Hexa Crystal per difficulty and none on a rematch', () => {
  const { game, player } = arena('melee');
  const room = beatZen(game);
  assert.equal(ClassSystem.crystals(player), 1);
  assert.ok(room.outro.crystal);
  beatZen(game);
  assert.equal(ClassSystem.crystals(player), 1);
  assert.equal(game.currentState.outro.crystal, null);
  game.run.difficulty = 2;
  beatZen(game);
  assert.equal(ClassSystem.crystals(player), 2);
});

test('older saves receive crystals for the wins they recorded, once', () => {
  const { game } = arena('ranged', [], 15);
  game.run.bossesDefeated = [1];
  game.saveRun();
  const key = SaveSystem.slotKey(1);
  const old = JSON.parse(storage.get(key));
  delete old.crystalsClaimed;
  delete old.classPath;
  storage.set(key, JSON.stringify(old));
  for (let i = 0; i < 2; i++) {
    assert.ok(game.continueRun(1));
    assert.equal(ClassSystem.crystals(game.run.player), 1);
    assert.deepEqual(game.run.player.path, []);
    game.saveRun();
  }
});

test('upgrades need the level, a crystal and calm, then follow one branch', () => {
  const { game, state, player } = arena('melee', [], 19);
  const upgrade = (id) => ClassSystem.upgrade(player, id, state, game.clock);
  assert.equal(upgrade('knight'), false);
  player.level = 20;
  assert.equal(upgrade('knight'), false);
  player.inventory.add(CLASS_CRYSTAL.id, 3);
  player.lastCombatAt = game.clock;
  assert.equal(upgrade('knight'), false);
  player.lastCombatAt = -Infinity;
  assert.equal(upgrade('marksman'), false);
  assert.equal(ClassSystem.crystals(player), 3);
  assert.equal(upgrade('knight'), true);
  assert.equal(player.className, 'Knight');
  assert.equal(upgrade('knight'), false);
  player.level = 50;
  assert.equal(upgrade('barbarian'), false);
  assert.equal(upgrade('knight'), true);
  assert.deepEqual(player.path, ['knight', 'paladin']);
  assert.equal(ClassSystem.canUpgrade(player), false);
  assert.equal(upgrade('barbarian'), false);
  player.inventory.add(UPGRADE_CRYSTAL.id, CONFIG.classUpgrades.switchCost);
  assert.equal(upgrade('barbarian'), true);
  assert.equal(player.className, 'Berserker');
  assert.equal(ClassSystem.crystals(player), 1);
  assert.equal(ClassSystem.minorCrystals(player), 0);
  assert.equal(upgrade('knight'), false);
});

test('class and crystals survive saving, dying and reviving, and bad paths are dropped', () => {
  const { game, state, player } = arena('ranged', ['windrunner', 'tempest'], 20);
  player.inventory.add(CLASS_CRYSTAL.id);
  player.pathSkill.readyAt = game.clock + 7;
  const copy = SnapshotSystem.capturePlayer(player, game.clock);
  player.pathSkill.readyAt = -Infinity;
  SnapshotSystem.restorePlayer(player, copy, game.clock);
  near(player.pathSkill.cooldownRemaining(game.clock), 7);
  DamageSystem.deal(null, player, { clock: game.clock, flat: 1e9, world: state });
  run(game, 6);
  assert.equal(game.currentStateName, 'End');
  game.reviveRun();
  const revived = game.run.player;
  assert.equal(revived.className, 'Tempest');
  assert.equal(revived.stat('attackSpeed'), 0.5);
  assert.equal(ClassSystem.crystals(revived), 1);
  const [melee] = CLASSES;
  assert.deepEqual(ClassSystem.cleanPath(melee, ['windrunner']), []);
  assert.deepEqual(ClassSystem.cleanPath(melee, ['knight', 'berserker']), ['knight']);
  assert.deepEqual(ClassSystem.cleanPath(melee, 'knight'), []);
});

test('the archer fires every 0.75s, and Zephyr Draw makes it 0.5s only while owned', () => {
  const { player } = arena('ranged');
  assert.equal(player.stat('attackSpeed'), 0.75);
  player.setPath(['windrunner']);
  player.setPath(['windrunner', 'tempest']);
  assert.equal(player.stat('attackSpeed'), 0.5);
  player.setPath(['marksman']);
  assert.equal(player.stat('attackSpeed'), 0.75);
});

test('Oathguard cuts damage and doubles only the next swing after a defense', () => {
  const { game, state, player } = arena('melee');
  const enemy = dummy(state, 90);
  const hurt = (path) => { player.setPath(path); return DamageSystem.deal(enemy, player, { clock: game.clock, world: state }); };
  near(hurt(['knight']), hurt([]) * 0.9);
  player.setPath(['knight']);
  player.passive.onDefense(game.clock, state);
  const swing = () => {
    const before = enemy.hp;
    player.nextAttackAt = -Infinity;
    player.aimAngle = 0;
    player.attack(game.clock, state);
    run(game, 0.3);
    return before - enemy.hp;
  };
  const single = unit(player, enemy);
  near(swing() / single, 2, 'charged');
  near(swing() / single, 1, 'plain');
  player.passive.onDefense(game.clock, state);
  run(game, 3.1);
  near(swing() / single, 1, 'expired');
});

test('Bloodrage grows with missing HP and stops at 30%', () => {
  const { player } = arena('melee', ['barbarian']);
  const at = (share) => { player.hp = player.maxHp * share; return player.passive.damageDealt(); };
  near(at(1), 1);
  near(at(0.65), 1.15);
  near(at(0.3), 1.3);
  near(at(0.05), 1.3);
});

test('Long Shot only helps arrows that hit beyond 200 px', () => {
  const { player } = arena('ranged', ['marksman']);
  const bonus = (x) => player.passive.arrowDamage({ x: 0, y: 0 }, { x, y: 0 });
  assert.equal(bonus(200), 1);
  near(bonus(201), 1.18);
});

test('E does nothing before the second upgrade and respects its cooldown after', () => {
  const { game, player } = arena('melee', ['knight']);
  press(game, 'KeyE');
  run(game, castTime + 0.1);
  player.setPath(['knight', 'paladin']);
  press(game, 'KeyE');
  run(game, castTime + 0.1);
  assert.equal(player.pathSkill.active, true);
  const { readyAt } = player.pathSkill;
  press(game, 'KeyE');
  run(game, castTime + 0.1);
  assert.equal(player.pathSkill.readyAt, readyAt);
});

test('the blue outline follows the shield, counts two together and goes away with them', () => {
  const { player } = arena('melee', ['knight', 'paladin', 'dawnbringer'], 80);
  const outline = new ShieldOutline({ centerX: 0, y: 0, width: 100, height: 20 });
  const settle = () => { for (let i = 0; i < 60; i++) outline.update(1 / 60, player.shieldTotal()); };
  const close = (a, b) => assert.ok(Math.abs(a - b) < 0.01, `${a} is not ${b}`);
  settle();
  assert.equal(outline.opacity, 0);
  Object.assign(player.pathSkill, { active: true, shield: 100, maxShield: 200 });
  settle();
  close(outline.shown, 0.5);
  Object.assign(player.ultimate, { shield: 300, maxShield: 300 });
  settle();
  close(outline.shown, 0.8);
  player.pathSkill.reset();
  settle();
  close(outline.shown, 0.6);
  player.ultimate.reset();
  settle();
  assert.equal(outline.opacity, 0);
});

test('Aegis absorbs a fifth of max HP, passes the rest on, and bursts once', () => {
  const { game, state, player } = arena('melee', ['knight', 'paladin']);
  const enemy = dummy(state, 120);
  press(game, 'KeyE');
  run(game, castTime + 0.05);
  const hit = (flat) => DamageSystem.deal(null, player, { clock: game.clock, flat, world: state });
  const shield = player.maxHp * 0.2;
  assert.equal(hit(shield / 2), 0);
  assert.equal(player.hp, player.maxHp);
  near(hit(shield), shield / 2);
  run(game, 0.2);
  near(lost(enemy), unit(player, enemy) * 1.5);
  run(game, 6);
  near(lost(enemy), unit(player, enemy) * 1.5);
});

test('Earthsplitter hits everyone on the line once and stuns Zen for half as long', () => {
  const { game, state, player } = arena('melee', ['barbarian', 'berserker']);
  const inside = [dummy(state, 100), dummy(state, 290)];
  const outside = [dummy(state, 200, 130), dummy(state, -120), dummy(state, 420)];
  inside.forEach((enemy) => { enemy.dormantUntil = -Infinity; enemy.tier = { ...enemy.tier, moveSpeed: 0 }; });
  press(game, 'KeyE');
  run(game, castTime + 0.3);
  inside.forEach((enemy) => { near(lost(enemy), unit(player, enemy) * 2.5); assert.equal(enemy.state, 'staggered'); });
  outside.forEach((enemy) => assert.equal(lost(enemy), 0));
  assert.equal(inside[0].staggerDuration, 0.7);
  game.changeState('BossRoom', { player });
  assert.equal(game.currentState.boss.controlShare, 0.5);
});

test('Starfall deals x3 in total and slows only while enemies are inside', () => {
  const { game, state, player } = arena('ranged', ['marksman', 'deadeye']);
  const enemy = dummy(state, 300);
  enemy.dormantUntil = -Infinity;
  enemy.tier = { ...enemy.tier, moveSpeed: 0 };
  const point = state.camera.worldToScreen(enemy);
  Object.assign(game.input.mouse, { x: point.x, y: point.y });
  press(game, 'KeyE');
  run(game, castTime + 1);
  near(enemy.terrainSpeed(state), state.water.speedMultiplier(enemy) * 0.6);
  run(game, 3);
  near(lost(enemy) / unit(player, enemy), 3);
  near(enemy.terrainSpeed(state), state.water.speedMultiplier(enemy));
});

test('Gale Step blinks, refills dashes and speeds you up for 4 seconds', () => {
  const { game, state, player } = arena('ranged', ['windrunner', 'tempest']);
  player.dashCharges = 0;
  player.dashCooldownEndsAt = game.clock + 5;
  const from = { x: player.x, y: player.y };
  const normal = player.moveSpeed(game.clock);
  const free = Math.min(250, player.freeDistance({ x: 1, y: 0 }, 250, state));
  press(game, 'KeyE');
  run(game, castTime + 1 / 60);
  assert.ok(Math.abs(Math.hypot(player.x - from.x, player.y - from.y) - free) < 12);
  assert.equal(player.dashCharges, CONFIG.dash.charges);
  near(player.moveSpeed(game.clock), normal * 1.25);
  run(game, 4.1);
  near(player.moveSpeed(game.clock), normal);
});

test('the Class page asks twice, spends the crystal and saves', () => {
  const { game, state, player } = arena('melee', [], 20);
  player.inventory.add(CLASS_CRYSTAL.id);
  press(game, 'KeyC');
  run(game, 0.5);
  const screen = state.characterScreen;
  assert.equal(screen.activeTab.definition.id, 'class');
  const tab = screen.activeTab;
  const point = (key) => ({ ...tab.nodes(screen.contentRect, player).find((node) => node.key === key), width: 0, height: 0 });
  click(game, point('berserker'));
  assert.equal(tab.selected, null);
  assert.equal(tab.previewId(), 'berserker');
  click(game, point('barbarian'));
  assert.equal(tab.selected, 'barbarian');
  Object.assign(game.input.mouse, { x: 0, y: 0 });
  game.update();
  assert.equal(tab.previewId(), 'barbarian');
  click(game, tab.upgradeButton);
  assert.deepEqual(player.path, []);
  click(game, tab.upgradeButton);
  assert.deepEqual(player.path, ['barbarian']);
  assert.deepEqual(SaveSystem.load(1).classPath, ['barbarian']);
});

test('the X closes the character screen from any page', () => {
  const { game, state } = arena('melee');
  press(game, 'KeyC');
  run(game, 0.5);
  assert.equal(state.characterScreen.phase, 'open');
  click(game, state.characterScreen.closeButton);
  run(game, 0.3);
  assert.equal(state.paused, false);
  assert.equal(state.characterScreen.active, false);
});

test('every passive and skill text fills in its numbers', () => {
  for (const classDef of CLASSES) {
    for (const branch of classDef.paths) {
      for (const ability of [branch.passive, branch.next.skill, branch.finals[0].ultimate]) {
        for (const simple of [false, true]) {
          const text = PathText.describe(ability, classDef, simple);
          assert.ok(text.length > 0 && !/[{}]|NaN|undefined/.test(text), text);
        }
      }
    }
  }
  assert.equal(CombatSystem.hitSound({}, 'skill'), 'hit');
});

test('Gale Step lets arrows pierce one extra enemy and charging keeps full speed, only while it is active', () => {
  const { game, state, player } = arena('ranged', ['windrunner', 'tempest']);
  const shoot = () => {
    const line = [110, 170, 230].map((x) => {
      const enemy = state.spawner.createEnemy('elite', { x: player.x + x, y: player.y });
      return Object.assign(enemy, { maxHp: 1e9, hp: 1e9, dormantUntil: Infinity });
    });
    state.enemies = line;
    state.projectiles = [];
    Object.assign(game.input.mouse, state.camera.worldToScreen({ x: player.x + 300, y: player.y }));
    player.aimAngle = 0;
    player.bow.isReadyToRelease = () => true;
    player.updateWeapon(game.clock, state);
    delete player.bow.isReadyToRelease;
    for (let i = 0; i < 60; i++) state.projectiles.forEach((arrow) => arrow.alive && arrow.update(1 / 60, game.clock, state));
    return line.filter((enemy) => enemy.hp < 1e9).length;
  };
  const chargeShare = () => {
    const free = player.moveSpeed(game.clock);
    Object.defineProperty(player.heavy, 'charging', { value: true, configurable: true });
    const charging = player.moveSpeed(game.clock);
    delete player.heavy.charging;
    return charging / free;
  };
  state.map.blocksCircle = () => false;
  assert.equal(shoot(), 1);
  near(chargeShare(), CONFIG.heavyAttack.heavyChargeMoveMultiplier);
  player.pathSkill.fastUntil = game.clock + 1;
  assert.equal(shoot(), 2);
  near((1e9 - state.enemies[1].hp) / (1e9 - state.enemies[0].hp), 0.6);
  near(chargeShare(), 1);
});

test('E holds the fight still for its cast, then fires once and keeps keys pressed meanwhile', () => {
  const { game, state, player } = arena('melee', ['knight', 'paladin']);
  press(game, 'KeyE');
  run(game, 1 / 60);
  const { clock } = game;
  assert.ok(state.skillCast);
  run(game, CONFIG.skillCast.windup / 2);
  assert.equal(game.clock, clock);
  assert.equal(player.pathSkill.active, false);
  const { dashCharges } = player;
  press(game, 'Mouse2');
  game.input.keysDown.add('KeyD');
  run(game, CONFIG.skillCast.windup / 2 + 1 / 30);
  assert.equal(player.pathSkill.active, true);
  assert.equal(player.dashCharges, dashCharges - 1);
  run(game, CONFIG.skillCast.release);
  assert.equal(state.skillCast, null);
});
