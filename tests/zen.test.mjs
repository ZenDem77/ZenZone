import test from 'node:test';
import assert from 'node:assert/strict';
import { press, run } from './helpers/headless.mjs';
import { zenRoom } from './helpers/zenRoom.mjs';
import { CONFIG } from '../data/config.js';
import { APEX_AI, ZEN_KITS } from '../data/zen.js';
import { ApexBrain } from '../ai/ApexBrain.js';
import { BossBrain } from '../ai/BossBrain.js';
import { ComboBook } from '../ai/ComboBook.js';
import { EnemyBrain } from '../ai/EnemyBrain.js';
import { Boss } from '../entities/Boss.js';
import { CombatSystem } from '../systems/CombatSystem.js';
import { DamageSystem } from '../systems/DamageSystem.js';
import { StatSystem } from '../systems/StatSystem.js';

const KITS = [2, 3];
const { dash, greed, solvedAfter } = APEX_AI;
const place = (entity, x, y) => Object.assign(entity, { x, y });
const combosOf = ({ combos, punish = {} }) => [...combos, ...Object.values(punish).flat()];
const until = (game, ready, seconds = 20) => {
  for (let i = 0; i < seconds * 60 && !ready(); i++) game.update();
  assert.ok(ready(), 'never happened');
};
const settle = ({ boss, game }) => {
  boss.brain.restUntil = Infinity;
  until(game, () => boss.state === 'chasing' && game.clock > boss.dormantUntil);
  boss.brain.combo = null;
};
const start = (visit, moves) => {
  const { boss, player } = visit;
  settle(visit);
  place(boss, 640, 260);
  place(player, 640, 420);
  boss.brain.history.length = 0;
  boss.brain.sense(player);
  boss.angle = Math.PI / 2;
  boss.brain.restUntil = 0;
  boss.brain.begin({ intent: 'test', suits: [], moves });
};
const dashTo = ({ game }, key) => {
  game.input.keysDown.clear();
  game.input.keysDown.add(key);
  press(game, 'Mouse2');
  run(game, 0.05);
  game.input.keysDown.clear();
};
const dodge = (visit, key, rest = CONFIG.dash.cooldown) => {
  const { boss, game } = visit;
  until(game, () => boss.state === 'windup' && boss.feintCancelAt === null && boss.hitAt - boss.time < 0.1);
  dashTo(visit, key);
  until(game, () => boss.state !== 'windup');
  run(game, rest);
};

test('Zen keeps his old mind on Casual, plans on Challenger and studies the player on Apex', () => {
  const minds = [EnemyBrain, BossBrain, ApexBrain];
  minds.forEach((Mind, index) => assert.equal(new Boss(0, 0, index + 1).brain.constructor, Mind));
  assert.equal(new Boss(0, 0).kit, null);
});

test('every combo uses attacks Zen really has, and planning never shortens a warning', () => {
  const casual = new Boss(0, 0, 1);
  for (const difficulty of KITS) {
    const boss = new Boss(0, 0, difficulty);
    const { moves } = boss;
    assert.deepEqual(boss.tier.windups, casual.tier.windups);
    Object.values(moves).forEach(({ instead }) => assert.ok(!instead || moves[instead]));
    for (const combo of combosOf(ZEN_KITS[difficulty])) {
      for (const step of [...combo.moves, ...(combo.twist ?? [])]) {
        const { move, hold = 0 } = BossBrain.entry(step);
        assert.ok(moves[move], move);
        assert.ok(hold >= 0);
      }
    }
  }
  assert.ok(ZEN_KITS[3].moves[dash.follow]);
});

test('Apex Zen is level 105 with 10% less HP, 20% less damage and the same defense', () => {
  const eased = StatSystem.enemyStats('boss', 90, 2);
  const { hp, damage } = CONFIG.difficulty.levels[1].enemyStatScale.boss;
  const plain = { hp: eased.hp / hp, damage: eased.damage / damage, defense: eased.defense };
  const boss = new Boss(0, 0, 3);
  assert.equal(boss.level, 105);
  assert.ok(Math.abs(boss.maxHp / plain.hp - 0.9) < 0.001);
  assert.ok(Math.abs(boss.stat('damage') / plain.damage - 0.8) < 0.001);
  assert.equal(boss.stat('defense'), plain.defense);
  assert.deepEqual([1, 2].map((difficulty) => new Boss(0, 0, difficulty).level), [18, 45]);
});

test('Zen has 20% less HP and damage on Casual and 15% less on Challenger', () => {
  for (const [difficulty, share] of [[1, 0.8], [2, 0.85]]) {
    const boss = new Boss(0, 0, difficulty);
    const { enemyStatScale } = CONFIG.difficulty.levels[difficulty - 1];
    const { boss: scale } = enemyStatScale;
    delete enemyStatScale.boss;
    const plain = new Boss(0, 0, difficulty);
    enemyStatScale.boss = scale;
    assert.ok(Math.abs(boss.maxHp / plain.maxHp - share) < 0.01);
    assert.ok(Math.abs(boss.stat('damage') / plain.stat('damage') - share) < 1e-9);
    assert.equal(boss.stat('defense'), plain.stat('defense'));
  }
});

test('the level gap weakens hits on Apex Zen by 70% at most, and by 30% on the other difficulties', () => {
  const { boss, player } = zenRoom(3);
  const share = (target, level) => {
    player.level = level;
    const dealt = DamageSystem.calculate(player, target, 'normal');
    const own = target.level;
    target.level = level;
    const even = DamageSystem.calculate(player, target, 'normal') * DamageSystem.mitigation(target.stat('defense'), player.stat('penetration'), own) / DamageSystem.mitigation(target.stat('defense'), player.stat('penetration'), level);
    target.level = own;
    return dealt / even;
  };
  for (const [level, expected] of [[60, 0.3], [81, 0.3], [82, 0.31], [91, 0.58], [95, 0.7], [100, 0.85]]) assert.ok(Math.abs(share(boss, level) - expected) < 0.001, `${level}`);
  for (const [difficulty, level] of [[1, 5], [2, 10], [2, 30]]) assert.ok(Math.abs(share(new Boss(0, 0, difficulty), level) - 0.7) < 0.001, `${difficulty}`);
});

test('Zen fights on for minutes with every mind, never repeats a combo in a row and leaves openings', () => {
  for (const difficulty of KITS) {
    for (const classId of ['melee', 'ranged', 'summon', 'mage', 'katana']) {
      const { boss, game, player, state } = zenRoom(difficulty, { classId });
      const { combos, rules } = boss.kit;
      const openings = [];
      let idle = 0;
      let last = null;
      let previous = null;
      for (let i = 0; i < 60 * 120; i++) {
        player.hp = player.maxHp;
        if (i === 60 * 60) boss.hp = boss.maxHp * 0.4;
        if (i % 240 === 0) place(player, 160 + ((i * 7) % 960), 160 + ((i * 3) % 400));
        const planned = boss.brain.combo;
        const before = boss.state;
        game.update();
        idle = boss.state === 'chasing' && !boss.skills.friends?.echo ? idle + 1 : 0;
        assert.ok(idle < 60 * 4, `${difficulty} ${classId} stands idle`);
        assert.equal(state.map.blocksEntity({ x: boss.x, y: boss.y, radius: boss.radius - 1 }), false);
        const { lastCombo, combo } = boss.brain;
        if (combo && combo !== last && combos.includes(lastCombo) && combo.intent === lastCombo.intent) {
          assert.notEqual(lastCombo, previous);
          previous = lastCombo;
        }
        last = combo;
        if (planned && !combo && before === 'windup' && boss.state === 'recovery') openings.push(boss.recoveryEndsAt - boss.time);
        if (i % 20 === 0) state.render(game.ctx);
      }
      assert.ok(openings.length > 12, `${openings.length}`);
      openings.forEach((length) => assert.ok(length > rules.opening * rules.tempo - 0.05, `${length}`));
    }
  }
});

test('Zen adds longer combos below half HP on Challenger and Apex', () => {
  for (const difficulty of KITS) {
    const { boss, player, state } = zenRoom(difficulty);
    const picks = () => new Set(Array.from({ length: 300 }, () => boss.brain.pickCombo(player, 200, state)));
    assert.ok([...picks()].every((combo) => combo.phase !== 2));
    boss.hp = boss.maxHp * 0.4;
    assert.ok([...picks()].some((combo) => combo.phase === 2));
  }
});

test('Apex Zen learns which way the player dashes, and dashing the other way fools him', () => {
  const visit = zenRoom(3);
  const { boss } = visit;
  const { dashes } = boss.brain;
  for (let i = 0; i < 2; i++) {
    assert.equal(dashes.known, 0);
    start(visit, ['slash', 'slash']);
    dodge(visit, 'KeyD');
  }
  const side = dashes.known;
  assert.notEqual(side, 0);
  start(visit, ['slash', 'slash']);
  dodge(visit, 'KeyA');
  assert.equal(dashes.known, 0);
});

test('a known side pulls his aim that way, and never when he knows nothing', () => {
  const visit = zenRoom(3);
  const { boss, player } = visit;
  start(visit, ['lunge']);
  Object.assign(boss, { attackType: 'normal', attackStyle: 'lunge' });
  const straight = boss.brain.aimPoint(player);
  for (const lean of [1, -1]) {
    boss.brain.dashes.lean = lean;
    const aim = boss.brain.aimPoint(player);
    assert.ok(Math.abs(Math.hypot(aim.x - straight.x, aim.y - straight.y) - dash.lean.lunge) < 0.001);
    assert.equal(Math.sign(straight.x - aim.x), lean);
  }
  boss.attackStyle = 'slash';
  assert.deepEqual(boss.brain.aimPoint(player), straight);
});

test('dodging the last attack to the same side again draws exactly one extra lunge', () => {
  const visit = zenRoom(3);
  const { boss, game, player } = visit;
  start(visit, ['slash']);
  boss.brain.dashes.lean = -1;
  dodge(visit, 'KeyD', 0);
  assert.equal(boss.brain.combo?.followed, true);
  const noted = boss.brain.notedAt;
  until(game, () => boss.state === 'windup');
  assert.equal(boss.attackStyle, 'lunge');
  boss.brain.dashes.lean = -1;
  player.dashCharges = CONFIG.dash.charges;
  dodge(visit, 'KeyD', 0);
  assert.equal(boss.brain.combo, null);
  assert.equal(boss.brain.notedAt, noted);
});

test('Challenger Zen aims straight and adds no lunge, however often the player dashes to one side', () => {
  const visit = zenRoom(2);
  const { boss, player } = visit;
  start(visit, ['lunge']);
  Object.assign(boss, { attackType: 'normal', attackStyle: 'lunge' });
  const before = boss.brain.aimPoint(player);
  for (let i = 0; i < 3; i++) {
    start(visit, ['slash']);
    dodge(visit, 'KeyD', 0);
    assert.equal(boss.brain.combo, null);
    run(visit.game, CONFIG.dash.cooldown);
  }
  start(visit, ['lunge']);
  Object.assign(boss, { attackType: 'normal', attackStyle: 'lunge' });
  assert.deepEqual(boss.brain.aimPoint(player), before);
});

test('healing and holding a heavy draw an answer, at most every 6 seconds', () => {
  const cases = {
    heal: ({ player, game }) => { player.healSkill.endsAt = game.clock + 1; },
    charge: ({ player, game }) => {
      game.input.mouse.buttons.add('Mouse0');
      if (!player.heavy.charging) player.heavy.beginCharge(game.clock);
    },
  };
  for (const [kind, tempt] of Object.entries(cases)) {
    const visit = zenRoom(3);
    const { boss, game, player } = visit;
    settle(visit);
    boss.brain.restUntil = 0;
    const answers = [];
    const { punish } = boss.brain;
    boss.brain.punish = function (seen) {
      answers.push({ seen, at: boss.time });
      punish.call(this, seen);
      assert.ok(boss.kit.punish[kind].some(({ moves }) => moves === this.combo.moves));
    };
    for (let i = 0; i < 60 * 25; i++) {
      player.hp = player.maxHp;
      tempt(visit);
      game.update();
    }
    assert.ok(answers.length >= 2, `${kind} ${answers.length}`);
    answers.forEach(({ seen }) => assert.equal(seen, kind));
    answers.slice(1).forEach(({ at }, index) => assert.ok(at - answers[index].at >= greed.cooldown - 0.01));
  }
});

test('a quick heavy or a heal that just began is left alone', () => {
  for (const [kind, time] of Object.entries({ heal: greed.heal, charge: greed.charge })) {
    const { boss, game, player } = zenRoom(3);
    const { greed: watch } = boss.brain;
    if (kind === 'heal') player.healSkill.endsAt = game.clock + 5;
    else player.heavy.beginCharge(game.clock);
    for (let t = 0; t < time - 0.05; t += 1 / 60) watch.watch(player, 1 / 60, game.clock);
    assert.equal(watch.noticed, null);
    for (let t = 0; t < 0.15; t += 1 / 60) watch.watch(player, 1 / 60, game.clock);
    assert.equal(watch.noticed, kind);
  }
});

test('a combo dodged cleanly twice comes back changed, and one hit starts the count again', () => {
  const book = new ComboBook();
  const [combo] = ZEN_KITS[3].combos;
  const dodgeAll = (times) => { for (let i = 0; i < times; i++) book.judge(combo, false); };
  dodgeAll(solvedAfter - 1);
  book.judge(combo, true);
  dodgeAll(solvedAfter - 1);
  assert.equal(book.movesOf(combo), combo.moves);
  dodgeAll(1);
  assert.equal(book.movesOf(combo), combo.twist);
  dodgeAll(solvedAfter);
  assert.equal(book.movesOf(combo), combo.moves);
  const [answer] = Object.values(ZEN_KITS[3].punish).flat();
  book.judge(answer, false);
  book.judge(answer, false);
  assert.equal(book.movesOf(answer), answer.moves);
});

test('Apex Zen judges a combo by whether it hurt the player', () => {
  for (const hurt of [true, false]) {
    const { boss, game } = zenRoom(3);
    const { brain } = boss;
    const [combo] = boss.kit.combos;
    settle({ boss, game });
    for (let i = 0; i < solvedAfter; i++) {
      brain.begin(combo);
      if (hurt) boss.landHit(game.currentState);
      brain.review();
    }
    assert.equal(brain.book.movesOf(combo), hurt ? combo.moves : combo.twist);
  }
});

test('a parry stuns Zen and ends his combo with every mind', () => {
  for (const difficulty of [1, 2, 3]) {
    const visit = zenRoom(difficulty);
    const { boss, game } = visit;
    until(game, () => boss.state === 'windup');
    boss.applyParryStagger(game.clock);
    assert.equal(boss.state, 'staggered');
    assert.equal(boss.brain.combo ?? null, null);
    run(game, CONFIG.combat.parryEnemyStagger - 0.1);
    assert.equal(boss.state, 'staggered');
    until(game, () => boss.state === 'windup');
  }
});

test('a fight saved halfway goes on with the same HP, and an older save never exceeds the new maximum', () => {
  const visit = zenRoom(3);
  const { game, boss } = visit;
  boss.hp = Math.round(boss.maxHp * 0.6);
  const { hp, maxHp } = boss;
  game.saveRun();
  game.exitRun(false);
  assert.equal(game.continueRun(1), true);
  assert.equal(game.currentState.boss.hp, hp);
  assert.equal(game.currentState.boss.brain.constructor, ApexBrain);
  game.currentState.boss.hp = maxHp / 0.9;
  game.saveRun();
  game.exitRun(false);
  game.continueRun(1);
  assert.equal(game.currentState.boss.hp, maxHp);
  run(game, 5);
});

test('a hit from Zen counts for his memory only when it lands', () => {
  const visit = zenRoom(3);
  const { boss, game, player, state } = visit;
  const strike = () => CombatSystem.resolveHit(boss, player, { attackType: 'normal', clock: game.clock, world: state });
  strike();
  assert.equal(boss.hitsLanded, 1);
  player.guard(game.clock, 1);
  strike();
  assert.equal(boss.hitsLanded, 1);
});
