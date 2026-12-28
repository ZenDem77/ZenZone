import test from 'node:test';
import assert from 'node:assert/strict';
import { newRun, press, run } from './helpers/headless.mjs';
import { CONFIG } from '../data/config.js';
import { CLASSES } from '../data/classes.js';
import { UPGRADE_CRYSTAL } from '../data/items.js';
import { ItemDrop } from '../entities/ItemDrop.js';
import { ClassSystem } from '../systems/ClassSystem.js';
import { DamageSystem } from '../systems/DamageSystem.js';
import { SaveSystem } from '../systems/SaveSystem.js';
import { SnapshotSystem } from '../systems/SnapshotSystem.js';
import { PathText } from '../ui/character/PathText.js';


const arena = (classId, path = [], rank = 0, level = 100) => {
  const game = newRun(classId);
  const state = game.currentState;
  Object.assign(state, { enemies: [], camps: null });
  state.spawner.update = () => {};
  const { player } = state;
  player.levelCap = 100;
  player.level = level;
  player.setPath(path, rank);
  player.hp = player.maxHp;
  return { game, state, player };
};

const withRandom = (value, action) => {
  const original = Math.random;
  Math.random = () => value;
  try {
    return action();
  } finally {
    Math.random = original;
  }
};

const penta = (player) => player.inventory.count(UPGRADE_CRYSTAL.id);

test('only Legends on Challenger and Apex drop a Penta Crystal, by chance or on a guaranteed kill', () => {
  const { game, state } = arena('melee');
  const roll = (tierId) => state.drops.rollCrystal({ tierId, x: 0, y: 0 }, game.run);
  for (const [difficulty, guaranteedAt] of [[2, 10], [3, 8]]) {
    game.run.difficulty = difficulty;
    state.drops.clear();
    withRandom(0.099, () => {
      assert.equal(roll('elite'), false);
      assert.equal(roll('legend'), true);
    });
    withRandom(0.1, () => {
      for (let round = 0; round < 2; round++) {
        for (let kill = 1; kill < guaranteedAt; kill++) assert.equal(roll('legend'), false);
        assert.equal(roll('legend'), true);
      }
    });
    assert.equal(state.drops.drops.length, 3);
  }
});

test('Legends on Casual never drop a Penta Crystal and do not count toward one', () => {
  const { game, state } = arena('melee');
  game.run.difficulty = 1;
  withRandom(0, () => {
    for (let kill = 0; kill < 30; kill++) assert.equal(state.drops.rollCrystal({ tierId: 'legend', x: 0, y: 0 }, game.run), false);
  });
  assert.equal(game.run.legendsSinceCrystal, 0);
});

test('a Penta Crystal never expires, survives a full floor and a saved moment', () => {
  const { state, player } = arena('melee');
  const drop = new ItemDrop(UPGRADE_CRYSTAL, player.x + 2000, player.y);
  drop.age = CONFIG.itemDrops.lifetime * 10;
  state.drops.add(drop);
  state.drops.scatter(5000, player, 1, CONFIG.itemDrops.maxOnScreen * 4);
  assert.ok(state.drops.drops.includes(drop));
  assert.equal(drop.alive, true);
  assert.equal(SnapshotSystem.restoreDrop(SnapshotSystem.captureDrop(drop)).item, UPGRADE_CRYSTAL);
});

test('dying keeps crystals on the ground, the guarantee count and the minor upgrades', () => {
  const { game, state, player } = arena('ranged', ['marksman'], 2, 20);
  player.inventory.add(UPGRADE_CRYSTAL.id);
  game.run.legendsSinceCrystal = 7;
  state.drops.add(new ItemDrop(UPGRADE_CRYSTAL, player.x + 2000, player.y));
  DamageSystem.deal(null, player, { clock: game.clock, flat: 1e9, world: state });
  run(game, 6);
  game.reviveRun();
  assert.equal(penta(game.run.player), 2);
  assert.equal(game.run.legendsSinceCrystal, 7);
  assert.equal(game.run.player.minorRank, 2);
});

test('saves without minor upgrades still load, and bad ranks are cut to what is open', () => {
  const { game } = arena('melee', ['knight'], 0, 20);
  game.saveRun();
  const stored = SaveSystem.parse(SaveSystem.slotKey(1));
  const load = (minorRank) => {
    SaveSystem.write(1, { ...stored, minorRank, legendsSinceCrystal: minorRank });
    return SaveSystem.load(1);
  };
  assert.deepEqual([load(undefined).minorRank, load(undefined).legendsSinceCrystal], [0, 0]);
  assert.equal(load(4).minorRank, 2);
  assert.equal(load(-1).minorRank, 0);
  assert.equal(load('x').minorRank, 0);
});

test('minor upgrades need the path, level, crystal and calm, and come in order', () => {
  const { game, state, player } = arena('melee', [], 0, 100);
  const learn = () => ClassSystem.upgradeMinor(player, state, game.clock);
  player.inventory.add(UPGRADE_CRYSTAL.id, 9);
  assert.equal(learn(), false);
  player.setPath(['knight']);
  player.level = 29;
  assert.equal(learn(), false);
  player.level = 100;
  player.lastCombatAt = game.clock;
  assert.equal(learn(), false);
  player.lastCombatAt = -Infinity;
  assert.deepEqual([learn(), learn(), learn()], [true, true, false]);
  player.setPath(['knight', 'paladin']);
  assert.deepEqual([learn(), learn(), learn()], [true, true, false]);
  assert.equal(penta(player), 5);
  player.setPath(['barbarian', 'berserker']);
  assert.equal(player.minorRank, 4);
  assert.equal(player.pathSkill.settings.stun, 1);
  assert.equal(player.heavy.settings.cooldown, CONFIG.classHeavy.melee.cooldown);
});

test('each minor upgrade changes the numbers in play', () => {
  const build = (classId, path) => arena(classId, path, 4).player;
  const knight = build('melee', ['knight', 'paladin']);
  assert.deepEqual([knight.passive.settings.window, knight.heavy.settings.cooldown, knight.pathSkill.settings.shieldShare, knight.pathSkill.settings.burstMultiplier], [5, 4, 0.25, 2]);
  const barbarian = build('melee', ['barbarian', 'berserker']);
  barbarian.hp = barbarian.maxHp * 0.4;
  assert.ok(Math.abs(barbarian.passive.damageDealt() - 1.3) < 1e-9);
  assert.deepEqual([barbarian.pathSkill.settings.length, barbarian.pathSkill.settings.stun], [380, 1]);
  const marksman = build('ranged', ['marksman', 'deadeye']);
  assert.deepEqual([marksman.passive.settings.bonus, marksman.pathSkill.settings.radius, marksman.pathSkill.settings.slow], [0.22, 170, 0.55]);
  const plain = arena('ranged').player.stat('moveSpeed');
  const windrunner = build('ranged', ['windrunner', 'tempest']);
  assert.ok(Math.abs(windrunner.stat('moveSpeed') - plain * 1.05) < 1e-9);
  windrunner.setPath(['marksman', 'deadeye']);
  assert.equal(windrunner.stat('moveSpeed'), plain);
  assert.equal(CLASSES[0].heavy.cooldown, 5);
});

test('the longer heavy arrow really flies 500 px', () => {
  const reach = (rank) => {
    const { game, state, player } = arena('ranged', ['marksman'], rank);
    state.map.blocksCircle = () => false;
    player.onHeavyRelease(game.clock, state, { fraction: 1, multiplier: 3 });
    const arrow = state.projectiles.at(-1);
    let far = 0;
    for (let i = 0; i < 60; i++) {
      game.update();
      far = Math.max(far, arrow.traveled);
    }
    return far;
  };
  assert.ok(Math.abs(reach(1) - 400) < 1);
  assert.ok(Math.abs(reach(2) - 500) < 1);
});

test('the faster heavy charge still reaches full power', () => {
  const { player } = arena('ranged', ['windrunner'], 2);
  player.heavy.beginCharge(0);
  assert.equal(player.heavy.isFull(0.34), false);
  assert.equal(player.heavy.isFull(0.35), true);
  assert.equal(player.heavy.multiplier(0.35), CONFIG.heavyAttack.maxMultiplier);
});

test('Bloodthirst heals once per heavy attack', () => {
  const { game, state, player } = arena('melee', ['barbarian'], 2);
  player.hp = player.maxHp * 0.5;
  for (const y of [-20, 20]) {
    const enemy = state.spawner.createEnemy('elite', { x: player.x + 110, y: player.y + y });
    state.enemies.push(Object.assign(enemy, { maxHp: 1e9, hp: 1e9, dormantUntil: Infinity }));
  }
  player.aimAngle = 0;
  player.aimPoint = { x: player.x + 200, y: player.y };
  player.onHeavyRelease(game.clock, state, { fraction: 1, multiplier: 3 });
  run(game, 1);
  assert.ok(state.enemies.every((enemy) => enemy.hp < 1e9));
  assert.ok(Math.abs(player.hp / player.maxHp - 0.53) < 1e-9);
});

test('learning a minor upgrade keeps the skill cooldown', () => {
  const { game, state, player } = arena('melee', ['knight', 'paladin'], 2);
  player.inventory.add(UPGRADE_CRYSTAL.id);
  player.pathSkill.readyAt = game.clock + 9;
  assert.equal(ClassSystem.upgradeMinor(player, state, game.clock), true);
  assert.equal(player.pathSkill.cooldownRemaining(game.clock), 9);
});

test('the Class page teaches the next minor upgrade with one click', () => {
  const { game, state, player } = arena('melee', ['knight'], 0, 30);
  player.inventory.add(UPGRADE_CRYSTAL.id);
  press(game, 'KeyC');
  run(game, 0.5);
  const tab = state.characterScreen.activeTab;
  assert.equal(tab.definition.id, 'class');
  const { upgradeButton: button } = tab;
  Object.assign(game.input.mouse, { x: button.x + button.width / 2, y: button.y + button.height / 2 });
  press(game, 'Mouse0');
  game.update();
  assert.equal(player.minorRank, 1);
  assert.equal(penta(player), 0);
});

test('every minor upgrade text fills in its numbers', () => {
  for (const classDef of CLASSES) {
    for (const branch of classDef.paths) {
      assert.equal(branch.minors.length, 4);
      for (const minor of branch.minors) {
        for (const simple of [false, true]) {
          const text = PathText.minor(minor, branch, classDef, simple);
          assert.ok(text.length > 0 && !/[{}]|NaN|undefined/.test(text), text);
        }
      }
    }
  }
});
