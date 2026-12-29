import test from 'node:test';
import assert from 'node:assert/strict';
import { newRun, press, run, seedRandom, storage } from './helpers/headless.mjs';
import { CONFIG } from '../data/config.js';
import { TUTORIAL_LESSONS } from '../data/tutorial.js';
import { Boss } from '../entities/Boss.js';
import { BossFocusSystem } from '../systems/BossFocusSystem.js';
import { SaveSystem } from '../systems/SaveSystem.js';
import { GlossaryPage } from '../tutorial/GlossaryPage.js';
import { MenuLayout } from '../ui/menu/MenuLayout.js';

const { legacyKey, slotKeyPrefix } = CONFIG.save;

test('a lesson opened during a run does not move the run clock', () => {
  const game = newRun();
  run(game, 1);
  const { player } = game.run;
  game.currentState.enemies = [];
  player.hp = 1;
  player.healSkill.start(game.clock);
  run(game, 1);
  const before = player.healSkill.cooldownRemaining(game.clock);
  game.startLessonFromRun({ lessonId: 'moving', classId: 'melee' });
  run(game, 70);
  game.saveRun();
  const saved = JSON.parse(storage.get(`${slotKeyPrefix}1`)).snapshot.player.healCooldown;
  game.resumeSuspendedRun();
  assert.ok(Math.abs(saved - before) < 0.05);
  assert.ok(Math.abs(player.healSkill.cooldownRemaining(game.clock) - before) < 0.05);
  assert.ok(player.healSkill.isActive(game.clock));
});

test('the heavy lesson counts a charged release on a second visit', () => {
  const game = newRun();
  game.currentState.enemies = [];
  for (const wait of [20, 0]) {
    game.startLessonFromRun({ lessonId: 'heavy', classId: 'melee' });
    const lesson = game.states.Tutorial;
    run(game, 0.5 + wait);
    game.input.mouse.x = 640;
    game.input.mouse.y = 400;
    lesson.completeStep(game.clock);
    for (let i = 0; i < 600 && lesson.stepIndex === 0; i++) game.update();
    press(game, 'Mouse0');
    run(game, 1.5);
    game.input.mouse.buttons.clear();
    let counted = 0;
    for (let i = 0; i < 12; i++) {
      game.update();
      counted = Math.max(counted, lesson.tracker.count);
    }
    assert.equal(counted, 1);
    game.resumeSuspendedRun();
  }
});

test('shots fired after the player dies keep flying', () => {
  const game = newRun();
  run(game, 0.2);
  const state = game.currentState;
  const enemy = state.enemies.find((entry) => entry.tierId === 'legend');
  state.enemies = [enemy];
  Object.assign(enemy, { x: state.player.x + 300, y: state.player.y, attackType: 'normal', attackStyle: 'projectile', angle: Math.PI });
  enemy.beginWindup();
  state.player.hp = 0;
  const seen = [];
  for (let i = 0; i < 600 && game.currentStateName === 'Map'; i++) {
    game.update();
    if (state.projectiles[0]) seen.push(state.projectiles[0].x);
  }
  assert.equal(game.currentStateName, 'End');
  assert.ok(seen.length > 1);
  assert.ok(seen.at(-1) < seen[0] - 100);
});

test('an old single save moves to the first free slot and survives a failed write', () => {
  const save = (level) => JSON.stringify({ version: 1, classId: 'melee', level, difficulty: 1, playtime: 50 });
  storage.clear();
  storage.set(`${slotKeyPrefix}1`, save(2));
  storage.set(legacyKey, save(9));
  SaveSystem.migrateLegacySave();
  assert.equal(SaveSystem.load(2).level, 9);
  assert.equal(storage.has(legacyKey), false);

  storage.clear();
  storage.set(legacyKey, save(9));
  const { setItem } = localStorage;
  localStorage.setItem = () => { throw new Error('storage is full'); };
  SaveSystem.migrateLegacySave();
  localStorage.setItem = setItem;
  assert.equal(storage.has(legacyKey), true);
});

test('Zen keeps valid HP when he walks home', () => {
  const boss = new Boss(600, 200);
  boss.hp = 50;
  boss.regenerate(1 / 60);
  assert.equal(boss.hp, 50);
});

test('a save restores the player and every living enemy', () => {
  const game = newRun('ranged');
  run(game, 2);
  game.currentState.player.hp = 7;
  const count = game.currentState.enemies.length;
  game.exitRun(true);
  assert.equal(game.continueRun(1), true);
  assert.equal(game.run.player.hp, 7);
  assert.equal(game.currentState.enemies.length, count);
});

test('a damaged saved moment still loads', () => {
  const game = newRun();
  run(game, 1);
  game.saveRun();
  const saved = storage.get(`${slotKeyPrefix}1`);
  const damage = [
    (snapshot) => { snapshot.map.drops = [null]; },
    (snapshot) => { snapshot.map.enemies = [null]; },
    (snapshot) => { snapshot.map.pending = [null]; },
    (snapshot) => { snapshot.player.x = 1e9; },
    (snapshot) => { snapshot.area = 'bossRoom'; snapshot.boss = {}; },
  ];
  for (const change of damage) {
    const data = JSON.parse(saved);
    change(data.snapshot);
    storage.set(`${slotKeyPrefix}1`, JSON.stringify(data));
    assert.equal(game.continueRun(1), true);
    run(game, 1);
  }
});

test('every glossary word stays above the hub buttons', () => {
  const page = new GlossaryPage({ words: new Set(['batak']) });
  const bottom = Math.max(...page.chips(MenuLayout.between(0)).map(({ y, height }) => y + height));
  assert.ok(bottom < MenuLayout.action.y);
});

test('the mouse wheel does not carry over between updates', () => {
  const game = newRun();
  game.input.wheel = 120;
  game.update();
  assert.equal(game.input.takeWheel(), 0);
});

test('every lesson runs from start to end for both classes', () => {
  const game = newRun();
  for (const classId of ['melee', 'ranged', 'summon', 'mage', 'katana']) {
    for (const lesson of TUTORIAL_LESSONS) {
      game.changeState('Tutorial', { lessonId: lesson.id, classId });
      run(game, 1);
      for (let i = 0; i < lesson.steps.length && game.currentStateName === 'Tutorial'; i++) {
        game.states.Tutorial.advance();
        run(game, 0.5);
        game.render();
      }
    }
  }
});

for (const classId of ['melee', 'ranged', 'summon', 'mage', 'katana']) {
  for (const area of ['map', 'boss room']) {
    test(`one minute of random play stays valid: ${classId}, ${area}`, () => {
      const game = newRun(classId, 7);
      const enterBoss = () => game.changeState('BossRoom', { player: game.run.player });
      if (area === 'boss room') enterBoss();
      seedRandom(11);
      for (let i = 0; i < 3600; i++) {
        if (i % 20 === 0) {
          game.input.keysDown = new Set([['KeyW', 'KeyA', 'KeyS', 'KeyD'][Math.floor(Math.random() * 4)]]);
          game.input.mouse.buttons.clear();
          if (Math.random() < 0.6) press(game, 'Mouse0');
          for (const code of ['Mouse2', 'Space', 'KeyZ']) if (Math.random() < 0.3) game.input.pressed.push({ code, time: game.clock });
          game.input.mouse.x = Math.random() * 1280;
          game.input.mouse.y = Math.random() * 720;
        }
        game.update();
        if (i % 60 === 0) game.render();
        const state = game.currentState;
        for (const entity of [state.player, ...(state.enemies ?? []), ...(state.projectiles ?? [])]) {
          if (!entity) continue;
          assert.ok(Number.isFinite(entity.x) && Number.isFinite(entity.y), 'position');
          if (entity.hp !== undefined) assert.ok(Number.isFinite(entity.hp), 'hp');
        }
        if (game.currentStateName !== 'End') continue;
        if (state.result === 'win') state.stayInDifficulty();
        else game.reviveRun();
        if (area === 'boss room') enterBoss();
      }
    });
  }
}

test('gold focus starts anywhere the gold slash can reach', () => {
  const boss = new Boss(0, 0);
  boss.angle = 0;
  boss.attackType = 'gold';
  boss.attackStyle = 'slash';
  const { radius } = boss.attackSettings();
  const focus = new BossFocusSystem();
  const playerAt = (x) => ({ x, y: 0, radius: 24 });
  assert.ok(focus.inDanger(boss, playerAt(radius)));
  assert.ok(!focus.inDanger(boss, playerAt(radius + 25)));
  assert.ok(!focus.inDanger(boss, playerAt(-radius / 2)));
});

const defeatZen = (classId = 'melee', difficulty = 3) => {
  const game = newRun(classId);
  game.run.difficulty = difficulty;
  game.changeState('BossRoom', { player: game.run.player });
  const room = game.currentState;
  room.intro.finish(false);
  run(game, 0.1);
  room.boss.takeDamage(1e9, game.clock, room.player);
  game.update();
  return { game, room };
};

for (const classId of ['melee', 'ranged', 'summon', 'mage', 'katana']) {
  test(`beating Zen plays the full scene and ends in victory as ${classId}`, () => {
    const { game, room } = defeatZen(classId);
    const { clock } = game;
    const { hp } = room.player;
    assert.ok(room.outro.playing && room.locked);
    for (let i = 0; i < CONFIG.bossOutro.duration * 60 - 5; i++) {
      game.update();
      game.render();
      assert.equal(game.currentStateName, 'BossRoom');
    }
    assert.ok(!room.locked);
    assert.equal(room.outro.presence(), 0);
    assert.equal(game.clock, clock);
    assert.equal(room.player.hp, hp);
    run(game, 0.2);
    assert.equal(game.currentStateName, 'End');
    assert.equal(game.currentState.result, 'win');
  });
}

test('the defeat scene can be skipped, and only after the hint shows', () => {
  const { game } = defeatZen();
  press(game, 'Enter');
  run(game, 0.4);
  assert.equal(game.currentStateName, 'BossRoom');
  run(game, 0.3);
  press(game, 'Enter');
  run(game, 0.4);
  assert.equal(game.currentStateName, 'End');
  assert.equal(game.currentState.result, 'win');
});

test('closing the game during the defeat scene keeps the win', () => {
  const { game } = defeatZen();
  run(game, 3);
  game.saveRun();
  game.exitRun(false);
  game.continueRun(1);
  assert.ok(game.run.bossDefeated);
  assert.equal(game.currentStateName, 'Map');
});

test('a rematch after the defeat scene starts clean', () => {
  const { game, room } = defeatZen();
  run(game, CONFIG.bossOutro.duration + 0.2);
  game.currentState.fightAgain();
  assert.ok(room.intro.playing && !room.outro.playing && room.locked && room.boss.alive);
  room.intro.finish(false);
  run(game, 1);
  game.render();
  assert.equal(game.currentStateName, 'BossRoom');
  assert.ok(room.player.y < room.room.height);
});

const enterBossRoom = () => {
  const game = newRun();
  game.changeState('BossRoom', { player: game.run.player });
  return { game, room: game.currentState, spawn: CONFIG.bossRoom.playerSpawn };
};

const assertBattleReady = (room, spawn) => {
  assert.ok(!room.intro.playing && room.locked && room.boss.alive);
  assert.deepEqual({ x: room.player.x, y: room.player.y }, { x: spawn.x, y: spawn.y });
};

test('the boss intro walks the player in and starts the battle at the spawn point', () => {
  const { game, room, spawn } = enterBossRoom();
  assert.ok(room.player.y > spawn.y && room.intro.presence() === 0);
  const longest = CONFIG.bossIntro.duration + 6;
  for (let i = 0; i < longest * 60 && room.intro.playing; i++) {
    game.update();
    game.render();
  }
  assertBattleReady(room, spawn);
});

test('the attack button carries the heavy charge and its cooldown ring', () => {
  for (const classId of ['melee', 'ranged', 'summon', 'mage']) {
    const game = newRun(classId);
    const { player, skillCluster } = game.currentState;
    assert.equal('heavy' in skillCluster.icons, false);
    assert.equal(skillCluster.heavyRing(player, game.clock).progress, 1);
    assert.equal(skillCluster.glyph('attack', player), player.classDef.skillGlyphs.attack);
    player.heavy.cooldownEndsAt = game.clock + player.classDef.heavy.cooldown / 2;
    const ring = skillCluster.heavyRing(player, game.clock);
    assert.equal(ring.ready, false);
    assert.ok(Math.abs(ring.progress - 0.5) < 0.01);
  }
});

test('skipping the boss intro starts the battle at the spawn point', () => {
  const { game, room, spawn } = enterBossRoom();
  run(game, 0.6);
  press(game, 'Enter');
  for (let i = 0; i < 60 && room.intro.playing; i++) game.update();
  assertBattleReady(room, spawn);
});

test('closing the game while walking into the boss room saves a position inside it', () => {
  const { game, spawn } = enterBossRoom();
  run(game, 0.2);
  game.saveRun();
  game.exitRun(false);
  game.continueRun(1);
  assert.equal(game.currentStateName, 'BossRoom');
  assertBattleReady(game.currentState, spawn);
});

test('loading a save made mid-fight keeps the player where they were', () => {
  const { game, room } = enterBossRoom();
  room.intro.finish(false);
  room.player.x = 400;
  room.player.y = 500;
  game.saveRun();
  game.exitRun(false);
  game.continueRun(1);
  assertBattleReady(game.currentState, { x: 400, y: 500 });
});

for (const classId of ['melee', 'ranged', 'summon', 'mage']) {
  test(`the class skill lesson lends both path skills: ${classId}`, () => {
    const game = newRun();
    game.changeState('Tutorial', { lessonId: 'skill', classId });
    const state = game.states.Tutorial;
    const until = (stepIndex) => {
      for (let i = 0; i < 20 && state.stepIndex !== stepIndex; i++) run(game, 0.5);
      assert.equal(state.stepIndex, stepIndex);
    };
    run(game, 0.5);
    const first = state.player.pathSkill;
    press(game, 'KeyE');
    until(1);
    assert.equal(first.isReady(game.clock), false);
    until(2);
    assert.notEqual(state.player.pathSkill.constructor, first.constructor);
    press(game, 'KeyE');
    until(3);
    assert.equal(state.player.path.length, 3);
    const [dummy] = state.enemies;
    Object.assign(game.input.mouse, state.camera.worldToScreen(dummy));
    press(game, 'KeyQ');
    for (let i = 0; i < 16 && state.phase !== 'lessonDone'; i++) run(game, 0.5);
    assert.equal(state.phase, 'lessonDone');
    assert.equal(game.run.player.path.length, 0);
  });
}

test('a drawing error costs one frame instead of stopping the game', () => {
  const game = newRun();
  const original = globalThis.requestAnimationFrame;
  let asked = 0;
  globalThis.requestAnimationFrame = () => { asked++; };
  try {
    game.render = () => { throw new Error('broken drawing'); };
    game.updatedSinceRender = true;
    assert.throws(() => game.frame(1000), /broken drawing/);
    assert.equal(asked, 1);
    delete game.render;
    game.frame(1016);
    assert.equal(asked, 2);
  } finally {
    globalThis.requestAnimationFrame = original;
  }
});
