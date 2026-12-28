import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { newRun, run } from './helpers/headless.mjs';
import { bossRoom } from './helpers/bossRoom.mjs';
import { BOSS_LETTERS } from '../data/bossLetters.js';
import { CONFIG } from '../data/config.js';
import { BOSS_AI, BOSS_BREAK, BOSS_PHASE, DUNGEON_BOSSES } from '../data/dungeonBosses.js';
import { BOSS_VOICES } from '../data/bossSounds.js';
import { LOOPS, SOUNDS } from '../data/sounds.js';
import { DUNGEON_ROOM } from '../data/dungeons.js';
import { DUNGEON_TIERS } from '../data/enemies.js';
import { BossBrain } from '../ai/BossBrain.js';
import { CombatSystem } from '../systems/CombatSystem.js';

const { blue } = CONFIG.combat;
const IDS = Object.keys(DUNGEON_BOSSES);
const until = (game, ready, seconds = 20) => {
  for (let i = 0; i < seconds * 60 && !ready(); i++) game.update();
  assert.ok(ready(), 'never happened');
};
const calm = ({ boss }) => { boss.brain.restUntil = Infinity; };
const command = (visit, id) => {
  const { boss, state, game } = visit;
  calm(visit);
  until(game, () => boss.state === 'chasing' && game.clock > boss.dormantUntil);
  boss.brain.combo = null;
  boss.perform(id, 0, state);
};
const hit = ({ player, boss, game, state }, attackType = 'normal') => CombatSystem.resolveHit(player, boss, { attackType, clock: game.clock, world: state });
const place = (entity, x, y) => Object.assign(entity, { x, y });

test('every boss has letters, moves for each combo and a readable warning on colored attacks', () => {
  for (const id of IDS) {
    const { moves, combos, signature } = DUNGEON_BOSSES[id];
    [...DUNGEON_TIERS[id].name.toUpperCase()].forEach((letter) => assert.ok(BOSS_LETTERS[letter], letter));
    [...combos.map((combo) => combo.moves), signature.moves, signature.enraged, signature.combined].flat().forEach((step) => assert.ok(moves[BossBrain.entry(step).move], `${id} ${step}`));
    Object.values(moves).filter(({ type }) => ['red', 'gold'].includes(type)).forEach(({ windup }) => assert.ok(windup > CONFIG.combat.flashDuration + 0.15));
  }
});

test('the intro plays once, holds the fight, and Enter skips it', () => {
  const visit = bossRoom('matt', { skipIntro: false });
  const { game, state, player } = visit;
  const { clock } = game;
  assert.equal(state.cinematic, true);
  run(game, 1);
  assert.equal(game.clock, clock);
  game.input.pressed.push({ code: 'Enter', time: game.clock });
  run(game, 0.1);
  assert.equal(state.cinematic, false);
  assert.ok(player.alive);
});

test('two normal hits, or one strong hit, break a blue attack', () => {
  assert.equal(blue.marks, 2);
  assert.equal(blue.windup, 1.75);
  for (const attacks of [['normal', 'normal'], ['heavy'], ['skill'], ['ultimate']]) {
    for (const id of IDS) {
      const visit = bossRoom(id);
      const { boss, game } = visit;
      command(visit, 'surge');
      run(game, 0.3);
      assert.equal(boss.surge.left, blue.marks);
      attacks.forEach((attack) => hit(visit, attack));
      assert.equal(boss.surge, null, `${id} ${attacks}`);
      assert.equal(boss.state, 'staggered');
      assert.ok(boss.gauge.value >= BOSS_BREAK.gains.strikeBack);
    }
  }
});

test('one normal hit is not enough, and a blue attack reaches through a dash and empties the dashes', () => {
  const visit = bossRoom('qyrie');
  const { boss, game, player } = visit;
  command(visit, 'surge');
  hit(visit);
  run(game, blue.windup - 0.1);
  assert.equal(boss.surge.left, 1);
  player.guard(game.clock, 5);
  const { hp } = player;
  run(game, 0.2);
  assert.ok(player.hp < hp);
  assert.equal(player.dashCharges, 0);
  run(game, CONFIG.dash.cooldown + 0.1);
  assert.equal(player.dashCharges, CONFIG.dash.charges);
});

test('blue attacks come at most every 15s and never on top of another attack', () => {
  for (const id of IDS) {
    const visit = bossRoom(id, { rank: 'A' });
    const { boss, game, player, state } = visit;
    const starts = [];
    let before = null;
    for (let i = 0; i < 60 * 90; i++) {
      player.hp = player.maxHp;
      boss.gauge.reset();
      place(player, 720, 500);
      const quiet = boss.isQuiet(state);
      game.update();
      if (boss.surge && !before) {
        starts.push(boss.time);
        assert.ok(quiet, id);
      }
      before = boss.surge;
    }
    assert.ok(starts.length >= 3, `${id} ${starts.length}`);
    starts.slice(1).forEach((at, index) => assert.ok(at - starts[index] >= BOSS_AI.surge.cooldown - 0.01));
  }
});

test('five parries or evades break every dungeon boss, and four do not', () => {
  IDS.forEach((id) => {
    const visit = bossRoom(id);
    const { boss, game, player } = visit;
    calm(visit);
    run(game, 1);
    boss.gauge.reset();
    [1, 2, 3, 4, 5].forEach((count) => {
      player.counters.defends++;
      run(game, 0.05);
      assert.equal(boss.collapsed, count === 5, `${id} after ${count}`);
    });
  });
});

test('a full break bar makes the boss collapse and take more damage', () => {
  const visit = bossRoom('frank');
  const { boss, game } = visit;
  calm(visit);
  run(game, 1);
  const { amount } = hit(visit, 'skill');
  while (!boss.gauge.full) hit(visit, 'heavy');
  run(game, 0.05);
  assert.equal(boss.collapsed, true);
  assert.ok(Math.abs(hit(visit, 'skill').amount / amount - 1 - BOSS_BREAK.vulnerable) < 0.01);
  run(game, BOSS_BREAK.collapse - 0.2);
  assert.equal(boss.collapsed, true);
  run(game, 0.3);
  assert.equal(boss.collapsed, false);
});

test('bosses enter a second phase at half HP, except in rank C', () => {
  for (const [rank, phase] of [['C', 1], ['B', 2]]) {
    for (const id of IDS) {
      const { boss, game, player } = bossRoom(id, { rank });
      player.guard(game.clock, Infinity);
      boss.hp = boss.maxHp * (BOSS_PHASE.at - 0.01);
      run(game, 12);
      assert.equal(boss.phase, phase, `${rank} ${id}`);
    }
  }
});

test('every boss has its own long fight test', () => {
  IDS.forEach((id) => assert.ok(fs.existsSync(new URL(`endurance.${id}.test.mjs`, import.meta.url)), id));
});

test('dashing too early, keeping away and healing change which combo comes next', () => {
  const visit = bossRoom('matt');
  const { boss, player, state } = visit;
  const share = (habit) => {
    const { brain } = boss;
    brain.surgeAt = brain.signatureAt = Infinity;
    brain.habits.levels = { early: 0, far: 0, greedy: 0, ...(habit && { [habit]: 1 }) };
    let suited = 0;
    for (let i = 0; i < 600; i++) if (brain.pickCombo(player, 400, state).suits.includes(habit ?? 'early')) suited++;
    return suited / 600;
  };
  const usual = share(null);
  assert.ok(share('early') > usual * 1.4);
  for (const habit of ['far', 'greedy']) assert.ok(share(habit) > 0.25, habit);
});

test("Matt's bark blocks the front, wears down, and shatters when Matt charges into a pillar", () => {
  const visit = bossRoom('matt');
  const { boss, game, player, state } = visit;
  calm(visit);
  place(boss, 720, 300);
  place(player, 720, 450);
  boss.angle = Math.PI / 2;
  assert.equal(hit(visit).outcome, 'blocked');
  place(player, 720, 150);
  assert.equal(hit(visit).outcome, 'hit');
  place(player, 720, 450);
  for (let i = 0; i < boss.kit.bark.health; i++) hit(visit);
  assert.equal(hit(visit).outcome, 'hit');
  boss.barkBrokenUntil = -Infinity;
  const [pillar] = state.map.obstacles;
  place(boss, pillar.x + 420, pillar.y + 45);
  place(player, pillar.x - 60, pillar.y + 45);
  boss.faceToward(player);
  command(visit, 'charge');
  until(game, () => boss.state === 'staggered', 3);
  assert.equal(boss.barkUp, false);
  assert.ok(boss.gauge.value >= BOSS_BREAK.gains.crash);
});

test("Qyrie's twin bursts when hit, and enough hits on Qyrie end it", () => {
  const visit = bossRoom('qyrie');
  const { boss, game, player, state } = visit;
  player.guard(game.clock, Infinity);
  command(visit, 'split');
  assert.equal(boss.isInvincible(game.clock), true);
  run(game, 0.7);
  assert.equal(state.enemies.length, 2);
  const [twin] = boss.twins;
  CombatSystem.resolveHit(player, twin, { clock: game.clock, world: state });
  assert.equal(twin.alive, false);
  assert.equal(boss.hazards.length, 1);
  run(game, 0.2);
  command(visit, 'split');
  run(game, 0.7);
  for (let i = 0; i < boss.kit.split.hitsToReveal; i++) hit(visit);
  run(game, 0.1);
  assert.equal(state.enemies.length, 1);
});

test("Terence's freeze spares a player behind a pillar and breaks that pillar", () => {
  for (const hidden of [true, false]) {
    const visit = bossRoom('terence');
    const { boss, game, player, state } = visit;
    run(game, 0.1);
    assert.equal(state.map.obstacles.length, 4);
    command(visit, 'freeze');
    const { glide, channel } = boss.kit.freeze;
    run(game, glide + 0.1);
    const point = hidden ? boss.pillars[0].labelPoint(boss) : { x: 720, y: 700 };
    place(player, point.x, point.y);
    player.guardUntil = -Infinity;
    const { hp } = player;
    run(game, channel + 0.1);
    assert.equal(player.hp === hp, hidden);
    assert.equal(state.map.obstacles.length, hidden ? 3 : 4);
    boss.hp = 0;
    boss.alive = false;
    run(game, 0.1);
    assert.equal(state.map.obstacles.length, 0);
  }
});

test('being stunned on the exit during a boss fight does not throw the player out', () => {
  const visit = bossRoom('frank');
  const { game, player, state } = visit;
  calm(visit);
  Object.assign(player, DUNGEON_ROOM.exit);
  player.applyStagger(game.clock, 3, { world: state });
  run(game, 2);
  assert.equal(game.currentStateName, 'Dungeon');
});

test('a fight saved halfway comes back with the boss hurt and without the intro', () => {
  const { boss, game, state, player, gate } = bossRoom('terence');
  boss.hp = boss.maxHp * 0.7;
  const snapshot = JSON.parse(JSON.stringify(state.snapshot()));
  game.changeState('Dungeon', { player, gate, snapshot });
  run(game, 0.5);
  assert.equal(state.cinematic, false);
  assert.ok(Math.abs(state.boss.hp / state.boss.maxHp - 0.7) < 0.01);
  assert.equal(state.map.obstacles.length, 4);
});

test('the attack colors lesson teaches breaking a blue attack', () => {
  const game = newRun();
  game.changeState('Tutorial', { lessonId: 'colors', classId: 'melee' });
  const state = game.currentState;
  state.startStep(state.lesson.steps.length - 1);
  assert.equal(state.step.task.type, 'strikeBack');
  state.armed = true;
  const { dummy } = state.room;
  for (let round = 1; round <= CONFIG.tutorial.goals.blueBreaks; round++) {
    assert.equal(state.tracker.done, false);
    dummy.state = 'chasing';
    dummy.forceAttack(state, 'blue', 'surge');
    run(game, 0.3);
    for (let i = 0; i < blue.marks; i++) CombatSystem.resolveHit(state.player, dummy, { clock: game.clock, world: state });
    run(game, 0.1);
  }
  assert.equal(state.tracker.done, true);
});

const heardIn = (game) => {
  const names = [];
  game.audio.play = (name) => names.push(name);
  return names;
};

test('every boss attack has its own windup and release sound', () => {
  for (const [id, { moves }] of Object.entries(DUNGEON_BOSSES)) {
    for (const [moveId, move] of Object.entries(moves)) {
      if (['surge', 'script'].includes(move.style)) continue;
      const visit = bossRoom(id);
      const { boss, game, state, player } = visit;
      calm(visit);
      Object.assign(player, { x: boss.x, y: boss.y + 170 });
      player.guard(game.clock, 1e6);
      const heard = heardIn(game);
      command(visit, moveId);
      run(game, move.windup + 0.4);
      const [windup, release] = BOSS_VOICES[id].moves[moveId];
      assert.ok(heard.includes(windup), `${id} ${moveId} windup`);
      assert.ok(heard.includes(release), `${id} ${moveId} release`);
      assert.deepEqual(heard.filter((name) => /^(enemy|windup)/.test(name)), []);
    }
  }
});

test('long boss moves keep sounding: Frank burns and digs, and every boss has a presence', () => {
  const visit = bossRoom('frank');
  const { boss, game, state } = visit;
  calm(visit);
  const heard = heardIn(game);
  assert.deepEqual(boss.soundBeds, ['sunPresence']);
  command(visit, 'hands');
  run(game, 0.2);
  assert.ok(heard.includes('sunCharge'));
  run(game, 2);
  assert.ok(heard.includes('sunIgnite') && boss.soundBeds.includes('sunBeamBurn'));
  Object.values(BOSS_VOICES).forEach(({ presence }) => assert.ok(LOOPS[presence], presence));
});

test('boss attacks stay loud from across the room', () => {
  for (const { moves, roar } of Object.values(BOSS_VOICES)) {
    [roar, ...Object.values(moves).flat()].forEach((name) => {
      assert.ok(SOUNDS[name].floor >= 0.7 && SOUNDS[name].priority, name);
    });
  }
});

test('the camera keeps the boss and the blue marks out from under the HP bars', () => {
  for (const id of IDS) {
    const visit = bossRoom(id);
    const { boss, game, player, state } = visit;
    place(boss, 720, 330);
    place(player, 720, 560);
    command(visit, 'surge');
    run(game, 1.2);
    const { near, mark } = blue.ring;
    const reach = boss.radius + near;
    const top = state.camera.worldToScreen({ x: boss.x, y: boss.y - reach });
    const marks = state.camera.worldToScreen({ x: boss.x, y: boss.y + reach + mark.lift + mark.size });
    const { y, height } = CONFIG.bossRoom.bossHpBar;
    assert.ok(top.y > y + height + 20, `${id} ${top.y}`);
    assert.ok(marks.y < CONFIG.canvas.height - 100, `${id} ${marks.y}`);
    assert.ok(state.camera.worldToScreen(player).y < CONFIG.canvas.height - 80);
  }
});

test('nothing but the missing shadow gives a twin away', () => {
  const visit = bossRoom('qyrie');
  const { boss, game, player } = visit;
  player.guard(game.clock, Infinity);
  command(visit, 'split');
  run(game, 1.5);
  const [twin] = boss.twins;
  assert.equal(twin.expression, boss.expression);
  assert.equal(twin.radius, boss.radius);
  assert.equal(twin.tier.color, boss.tier.color);
});

test('frozen ground slows the player and shows as a status', () => {
  const { boss, game, player, state } = bossRoom('terence');
  run(game, 0.1);
  assert.equal(state.groundSpeed(player), 1);
  boss.addFrost(player.x, player.y);
  assert.equal(state.groundSpeed(player), 1 - boss.kit.frost.slow);
});

test("Frank's beams burn whoever they touch, spare a dash, and turn back in phase two", () => {
  const visit = bossRoom('frank');
  const { boss, game, player } = visit;
  boss.phase = 2;
  command(visit, 'hands');
  const { glide, warn, time } = boss.kit.hands;
  run(game, glide + warn + 0.05);
  assert.equal(boss.beamsLive, true);
  player.guardUntil = -Infinity;
  const { hp } = player;
  place(player, boss.x + Math.cos(boss.beamAngle) * 250, boss.y + Math.sin(boss.beamAngle) * 250);
  run(game, 0.05);
  assert.ok(player.hp < hp);
  const before = boss.beamSpeed();
  player.guard(game.clock, Infinity);
  run(game, time * 0.75);
  assert.ok(before * boss.beamSpeed() < 0);
  run(game, time);
  assert.equal(boss.script, null);
});

test('Frank cannot be hit while under the sand', () => {
  const visit = bossRoom('frank');
  const { boss, game, player } = visit;
  player.guard(game.clock, Infinity);
  command(visit, 'dive');
  run(game, 0.6);
  assert.equal(hit(visit).outcome, 'avoided');
  until(game, () => boss.state === 'recovery', 5);
  assert.equal(hit(visit).outcome, 'hit');
});

test('every boss bar names the boss with its level', () => {
  const drawn = (state, layer) => {
    const { ctx } = state.game;
    const texts = [];
    const note = (text) => texts.push(String(text));
    const spy = new Proxy(ctx, { get: (target, key) => (key === 'fillText' ? note : target[key]), set: () => true });
    state[layer](spy, state.game.clock);
    return texts;
  };
  for (const id of IDS) {
    const { state, boss } = bossRoom(id);
    const label = `${boss.tier.name.toUpperCase()} · Lv ${boss.level}`;
    assert.ok(boss.level > 0 && drawn(state, 'renderHud').includes(label), `${label} is missing`);
  }
  const game = newRun('melee', 1);
  game.changeState('BossRoom', { player: game.run.player });
  const zen = game.currentState;
  assert.ok(zen.boss.level > 0 && drawn(zen, 'renderOverlay').includes(`ZEN · Lv ${zen.boss.level}`), 'Zen has no level');
});
