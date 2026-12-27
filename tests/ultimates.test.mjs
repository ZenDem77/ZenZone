import test from 'node:test';
import assert from 'node:assert/strict';
import { newRun, press, run } from './helpers/headless.mjs';
import { ImpactFrames } from '../cinematics/ultimates/ImpactFrames.js';
import { CONFIG } from '../data/config.js';
import { CLASSES } from '../data/classes.js';
import { CLASS_CRYSTAL, UPGRADE_CRYSTAL } from '../data/items.js';
import { ClassSystem } from '../systems/ClassSystem.js';
import { Comfort } from '../systems/Comfort.js';
import { DamageSystem } from '../systems/DamageSystem.js';
import { SnapshotSystem } from '../systems/SnapshotSystem.js';
import { StatusSystem } from '../systems/StatusSystem.js';

const HP = 1e9;
const near = (actual, expected, message) => assert.ok(Math.abs(actual - expected) < 1e-6 * Math.max(1, Math.abs(expected)), `${message ?? ''} ${actual} != ${expected}`);
const pathOf = (branch) => ClassSystem.fullPath(branch, 3);
const branches = CLASSES.flatMap((classDef) => classDef.paths.map((branch) => ({ classDef, branch })));

const arena = (id) => {
  const { classDef, branch } = branches.find((entry) => entry.branch.finals[0].id === id);
  const game = newRun(classDef.id);
  const state = game.currentState;
  Object.assign(state, { enemies: [], camps: null });
  state.spawner.update = () => {};
  state.grantTitles = () => {};
  const { player } = state;
  player.levelCap = 100;
  player.level = 80;
  player.setPath(pathOf(branch));
  player.hp = player.maxHp;
  return { game, state, player };
};

const dummy = (state, x, y = 0) => {
  const enemy = state.spawner.createEnemy('elite', { x: state.player.x + x, y: state.player.y + y });
  Object.assign(enemy, { maxHp: HP, hp: HP, dormantUntil: Infinity, level: state.player.level });
  state.enemies.push(enemy);
  return enemy;
};

const cast = (game, state, x = 200) => {
  const { player } = state;
  Object.assign(game.input.mouse, state.camera.worldToScreen({ x: player.x + x, y: player.y }));
  player.ultimate.charge = 1;
  press(game, 'KeyQ');
  game.update();
};

const finish = (game, state) => {
  for (let i = 0; i < 600 && state.ultimateScene; i++) { game.update(); game.render(); }
  assert.ok(state.ultimateScene === null);
};

const withFinal = (final, action) => {
  const original = CONFIG.classUpgrades.final;
  CONFIG.classUpgrades.final = final;
  try {
    return action();
  } finally {
    CONFIG.classUpgrades.final = original;
  }
};

test('the final class stays closed until its rule is set, then needs that level and price', () => {
  const { game, state, player } = arena('dawnbringer');
  player.setPath(['knight', 'paladin']);
  player.inventory.add(UPGRADE_CRYSTAL.id, 3);
  withFinal(null, () => {
    assert.equal(ClassSystem.requirement(player).reason, 'closed');
    assert.equal(ClassSystem.canUpgrade(player), false);
    assert.equal(ClassSystem.upgrade(player, 'knight', state, game.clock), false);
  });
  withFinal({ level: 90, item: UPGRADE_CRYSTAL.id, cost: 2 }, () => {
    assert.equal(ClassSystem.upgrade(player, 'knight', state, game.clock), false);
    player.level = 90;
    assert.equal(ClassSystem.upgrade(player, 'knight', state, game.clock), true);
  });
  assert.equal(player.className, 'Dawnbringer');
  assert.equal(ClassSystem.minorCrystals(player), 1);
  assert.equal(ClassSystem.requirement(player).reason, 'needs');
});

test('switching paths as a final class leads to the other final class', () => {
  const { player } = arena('stormlord');
  assert.deepEqual(ClassSystem.options(player), [['marksman', 'deadeye', 'astralHunter']]);
  assert.deepEqual(ClassSystem.cleanPath(player.classDef, ['windrunner', 'tempest', 'astralHunter']), ['windrunner', 'tempest']);
});

test('Q needs a full charge and the cooldown, and spends the charge', () => {
  const { game, state, player } = arena('warbringer');
  dummy(state, 200);
  press(game, 'KeyQ');
  game.update();
  assert.ok(state.ultimateScene === null);
  cast(game, state);
  assert.ok(state.ultimateScene);
  assert.equal(player.ultimate.charge, 0);
  finish(game, state);
  cast(game, state);
  assert.ok(state.ultimateScene === null);
  run(game, player.ultimate.settings.cooldown);
  cast(game, state);
  assert.ok(state.ultimateScene);
});

test('hits, parries and perfect dodges charge it, extra targets count for less, the ultimate for nothing', () => {
  const { game, state, player } = arena('dawnbringer');
  const [first, second] = [dummy(state, 100), dummy(state, 120)];
  const { ultimate } = player;
  const { chargeHits } = ultimate.settings;
  const hit = (target, attackType = 'normal') => {
    const before = ultimate.charge;
    DamageSystem.deal(player, target, { attackType, clock: game.clock, world: state });
    return (ultimate.charge - before) * chargeHits;
  };
  near(hit(first), 1);
  near(hit(second), CONFIG.ultimate.groupCharge.share);
  near(hit(first), 1);
  assert.equal(hit(first, 'ultimate'), 0);
  const before = ultimate.charge;
  player.lastDashAt = game.clock;
  player.invincibleUntil = game.clock + 1;
  player.onDashAvoid('red', game.clock, state);
  near(ultimate.charge - before, CONFIG.ultimate.defenseCharge);
});

test('every ultimate freezes the fight for over 2 seconds, lands once for x10, and guards you after', () => {
  for (const { branch } of branches.filter((entry) => !entry.branch.finals[0].ultimate.scene)) {
    const { game, state, player } = arena(branch.finals[0].id);
    const enemy = dummy(state, 200);
    const unit = DamageSystem.calculate(player, enemy, 'normal');
    game.update();
    cast(game, state);
    const { clock } = game;
    const { duration, landAt } = state.ultimateScene;
    assert.ok(duration >= 2);
    while (state.ultimateScene.time < landAt - 0.05) { game.update(); game.render(); }
    assert.equal(enemy.hp, HP, branch.finals[0].id);
    finish(game, state);
    near(game.clock, clock);
    near((HP - enemy.hp) / unit, 10, branch.finals[0].id);
    assert.equal(player.isInvincible(game.clock + CONFIG.ultimate.guardAfter - 0.05), true);
    assert.equal(state.camera.baseZoom, 1);
  }
});

test('Last Dawn shields, World Splitter stuns, Zero Star weakens, Eye of the Storm pulls and speeds up', () => {
  const dawn = arena('dawnbringer');
  dummy(dawn.state, 200);
  cast(dawn.game, dawn.state);
  finish(dawn.game, dawn.state);
  const shield = dawn.player.maxHp * 0.3;
  const hurt = (flat) => DamageSystem.deal(null, dawn.player, { clock: dawn.game.clock, flat, world: dawn.state });
  assert.equal(hurt(shield), 0);
  near(hurt(10), 10);

  const war = arena('warbringer');
  const stunned = dummy(war.state, -150);
  const far = dummy(war.state, 520);
  cast(war.game, war.state);
  finish(war.game, war.state);
  assert.equal(stunned.staggerDuration, 2);
  assert.equal(far.hp, HP);

  const astral = arena('astralHunter');
  const [line, aside] = [dummy(astral.state, 900), dummy(astral.state, 420, 160)];
  cast(astral.game, astral.state);
  finish(astral.game, astral.state);
  near(line.vulnerableBonus, 0.2);
  assert.equal(aside.hp, HP);
  line.time += 8.1;
  assert.equal(line.vulnerableBonus, 0);

  const storm = arena('stormlord');
  storm.state.map.blocksEntity = () => false;
  const pulled = dummy(storm.state, 450);
  const speed = storm.player.moveSpeed(storm.game.clock);
  cast(storm.game, storm.state);
  const { center } = storm.player.ultimate;
  finish(storm.game, storm.state);
  assert.ok(Math.hypot(pulled.x - center.x, pulled.y - center.y) < 70);
  near(storm.player.moveSpeed(storm.game.clock), speed * 1.35);
});

test('Zen is not pulled, and is weakened and stunned half as much', () => {
  const { game, player } = arena('stormlord');
  game.changeState('BossRoom', { player });
  const room = game.currentState;
  room.intro.finish(false);
  run(game, 0.1);
  const { boss } = room;
  Object.assign(boss, { hp: HP, x: player.x, y: player.y - 200, dormantUntil: Infinity });
  Object.assign(game.input.mouse, room.camera.worldToScreen({ x: player.x, y: player.y - 100 }));
  player.ultimate.charge = 1;
  press(game, 'KeyQ');
  game.update();
  const spot = { x: boss.x, y: boss.y };
  finish(game, room);
  assert.deepEqual({ x: boss.x, y: boss.y }, spot);
  assert.ok(boss.hp < HP);
  boss.applyVulnerable(0.2, 8);
  near(boss.vulnerableBonus, 0.1);
});

test('an ultimate can finish Zen, and his defeat scene still plays', () => {
  const { game, player } = arena('warbringer');
  game.changeState('BossRoom', { player });
  const room = game.currentState;
  room.intro.finish(false);
  run(game, 0.1);
  Object.assign(room.boss, { hp: 1, x: player.x, y: player.y - 150, dormantUntil: Infinity });
  player.ultimate.charge = 1;
  press(game, 'KeyQ');
  game.update();
  finish(game, room);
  run(game, 0.2);
  assert.equal(room.outro.playing, true);
});

test('charge and cooldown survive a saved moment', () => {
  const { game, player } = arena('astralHunter');
  player.ultimate.charge = 0.6;
  player.ultimate.readyAt = game.clock + 7;
  const copy = JSON.parse(JSON.stringify(SnapshotSystem.capturePlayer(player, game.clock)));
  player.ultimate.resume({ charge: 0, readyAt: -Infinity });
  SnapshotSystem.restorePlayer(player, copy, game.clock);
  near(player.ultimate.charge, 0.6);
  near(player.ultimate.cooldownRemaining(game.clock), 7);
});

test('active buffs survive a saved moment with their time and shield left', () => {
  const buffsOf = (player, state, clock) => StatusSystem.collect(player, state, clock).filter(({ id }) => id !== 'wading').map(({ id, remaining, values }) => [id, remaining.toFixed(3), values.shield ?? 0]);
  const starts = {
    dawnbringer: ({ game, state, player }) => {
      player.passive.onDefense(game.clock, state);
      player.pathSkill.activate(game.clock, state);
      player.ultimate.empower(game.clock);
      player.pathSkill.shield *= 0.5;
      player.ultimate.shield *= 0.25;
    },
    stormlord: ({ game, state, player }) => {
      player.pathSkill.activate(game.clock, state, { x: 1, y: 0 });
      player.ultimate.empower(game.clock);
    },
  };
  for (const [id, start] of Object.entries(starts)) {
    const scene = arena(id);
    const { game, state, player } = scene;
    start(scene);
    run(game, 1);
    const before = buffsOf(player, state, game.clock);
    assert.equal(before.length, id === 'dawnbringer' ? 3 : 2);
    const copy = JSON.parse(JSON.stringify(SnapshotSystem.capturePlayer(player, game.clock)));
    player.resetMotion();
    assert.equal(buffsOf(player, state, game.clock).length, 0);
    SnapshotSystem.restorePlayer(player, copy, game.clock + 100);
    assert.deepEqual(buffsOf(player, state, game.clock + 100), before);
  }
});

test('switching to the other path costs Penta Crystals, not a Hexa Crystal', () => {
  const { game, state, player } = arena('dawnbringer');
  const { switchCost } = CONFIG.classUpgrades;
  player.inventory.add(CLASS_CRYSTAL.id, 1);
  player.inventory.add(UPGRADE_CRYSTAL.id, switchCost - 1);
  assert.equal(ClassSystem.upgrade(player, 'barbarian', state, game.clock), false);
  player.inventory.add(UPGRADE_CRYSTAL.id, 1);
  assert.equal(ClassSystem.upgrade(player, 'barbarian', state, game.clock), true);
  assert.equal(player.className, 'Warbringer');
  assert.equal(ClassSystem.minorCrystals(player), 0);
  assert.equal(ClassSystem.crystals(player), 1);
});

test('no second of an ultimate holds more than 3 full-screen flashes, and Reduce Flashes has none', () => {
  const { timing, impact } = CONFIG.ultimate;
  const worst = () => {
    const starts = ImpactFrames.starts();
    let tone = 'dark';
    const changes = [];
    impact.frames.forEach((frame, index) => {
      if (ImpactFrames.toneOf(frame) !== tone) changes.push(starts[index]);
      tone = ImpactFrames.toneOf(frame);
    });
    const land = ImpactFrames.duration + timing.slashes;
    if (!Comfort.reduceFlashes) changes.push(land, land + CONFIG.ultimate.flash.duration);
    return Math.max(0, ...changes.map((from) => changes.filter((at) => at >= from && at < from + 1).length)) / 2;
  };
  assert.ok(worst() <= 3, `${worst()}`);
  Comfort.toggleFlashes();
  assert.equal(worst(), 0);
  Comfort.toggleFlashes();
});

test('asking for a locked ultimate says whether charge, cooldown or both are missing', () => {
  const { game, state, player } = arena('dawnbringer');
  const { ultimate } = player;
  const { ultimateHint: hint } = state;
  const ask = (charge, cooldown, code = 'KeyQ') => {
    hint.reset();
    ultimate.charge = charge;
    ultimate.readyAt = game.clock + cooldown;
    press(game, code);
    game.update();
    game.input.mouse.buttons.clear();
    return hint.active ? hint.lines(ultimate, game.clock, false).map((line) => line.split(':')[0]) : [];
  };
  assert.deepEqual(ask(0.5, 0), ['Charge']);
  assert.deepEqual(ask(1, 10), ['Cooldown']);
  assert.deepEqual(ask(0.5, 10), ['Charge', 'Cooldown']);
  Object.assign(game.input.mouse, { x: 0, y: 0 });
  assert.deepEqual(ask(0.5, 0, 'Mouse0'), []);
  Object.assign(game.input.mouse, { x: hint.place.x, y: hint.place.y });
  assert.deepEqual(ask(0.5, 0, 'Mouse0'), ['Charge']);
  assert.deepEqual(ask(1, 0), ['No enemy in range']);
  assert.equal(ultimate.charge, 1);
  assert.ok(state.ultimateScene === null);
  dummy(state, 200);
  Object.assign(game.input.mouse, state.camera.worldToScreen({ x: player.x + 200, y: player.y }));
  assert.deepEqual(ask(1, 0), []);
  assert.ok(state.ultimateScene);
});
