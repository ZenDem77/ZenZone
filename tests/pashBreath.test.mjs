import test from 'node:test';
import assert from 'node:assert/strict';
import { press, run, seedRandom } from './helpers/headless.mjs';
import { bossRoom } from './helpers/bossRoom.mjs';
import { fullPath, until } from './helpers/moonglass.mjs';
import { awake, frames, hitsOn, order, pashFight, stand } from './helpers/pash.mjs';
import { CLASSES } from '../data/classes.js';
import { CONFIG } from '../data/config.js';
import { PASH } from '../data/pash/fight.js';
import { CombatSystem } from '../systems/CombatSystem.js';
import { DamageSystem } from '../systems/DamageSystem.js';

const breath = (options = {}, distance = 300) => {
  const fight = pashFight(options);
  stand(fight, distance);
  options.prepare?.(fight);
  order(fight, 'surge');
  frames(fight, 0.1);
  return fight;
};
const hit = ({ player, boss, game, state }, attackType, extra = {}) => CombatSystem.resolveHit(player, boss, { attackType, clock: game.clock, world: state, ...extra });
const normalHit = ({ boss, player }) => DamageSystem.calculate(boss, player, 'normal');

test('five normal hits break it and four do not', () => {
  const fight = breath();
  for (let count = 0; count < 4; count++) hit(fight, 'normal');
  assert.equal(fight.boss.surge.left, 1);
  hit(fight, 'normal');
  assert.equal(fight.boss.surge, null);
});

test('a heavy counts as three', () => {
  const fight = breath();
  hit(fight, 'heavy');
  assert.equal(fight.boss.surge.left, 2);
  hit(fight, 'normal');
  assert.equal(fight.boss.surge.left, 1);
  hit(fight, 'normal');
  assert.equal(fight.boss.surge, null);
});

test('an E skill counts as three and a quick Reaper cut as one', () => {
  const fight = breath();
  hit(fight, 'skill');
  assert.equal(fight.boss.surge.left, 2);
  const reaper = breath({ classId: 'scythe', path: ['laughing', 'psycho', 'death'] }, 100);
  Object.assign(reaper.game.input.mouse, reaper.state.camera.worldToScreen(reaper.boss));
  frames(reaper, 0.1);
  press(reaper.game, 'KeyE');
  assert.ok(until(reaper.game, () => reaper.boss.surge.left < 5, 1));
  assert.equal(reaper.boss.surge.left, 4);
});

test('one heavy that lands many small hits still counts as one heavy', () => {
  const fight = breath();
  const { boss } = fight;
  const start = boss.gauge.value;
  for (let count = 0; count < 9; count++) {
    hit(fight, 'heavy');
    frames(fight, 0.05);
  }
  assert.equal(boss.surge.left, 2);
  assert.ok(Math.abs(boss.gauge.value - start - boss.gauge.gains.heavy) < 1e-6, `${boss.gauge.value}`);
  frames(fight, 0.2);
  hit(fight, 'heavy');
  assert.equal(boss.surge, null);
});

test('a held attack with an empty moon or no blood still counts as a heavy', () => {
  for (const classId of ['katana', 'scythe']) {
    const fight = breath({ classId, path: [] }, 90);
    const { boss, game, player, state } = fight;
    Object.assign(game.input.mouse, state.camera.worldToScreen(boss));
    press(game, 'Mouse0');
    assert.ok(until(game, () => player.heavy.isFull(game.clock), 2), classId);
    assert.equal(player.heavy.best, 0);
    game.input.mouse.buttons.delete('Mouse0');
    assert.ok(until(game, () => boss.surge.left < 5, 1), classId);
    assert.equal(boss.surge.left, 2, classId);
  }
});

test('an ultimate breaks it at once', () => {
  const fight = breath();
  hit(fight, 'ultimate');
  assert.equal(fight.boss.surge, null);
});

test('beasts and side hits do not count', () => {
  const fight = breath();
  hit(fight, 'beast');
  hit(fight, 'burst');
  assert.equal(fight.boss.surge.left, 5);
});

test('a heavy still breaks every other boss at once', () => {
  for (const id of ['matt', 'terence', 'qyrie', 'frank']) {
    for (const attack of ['heavy', 'skill']) {
      const visit = bossRoom(id);
      const { boss, game, state } = visit;
      boss.brain.restUntil = Infinity;
      until(game, () => boss.state === 'chasing' && game.clock > boss.dormantUntil);
      boss.perform('surge', 0, state);
      run(game, 0.1);
      assert.equal(boss.surge.left, 2);
      hit(visit, attack);
      assert.equal(boss.surge, null, `${id} ${attack}`);
    }
  }
});

test('the heavy attack is ready when he breathes in, and a held one goes on', () => {
  for (const { id } of CLASSES) {
    const waiting = breath({ classId: id, prepare: ({ player, game }) => { player.heavy.cooldownEndsAt = game.clock + 5; } });
    assert.equal(waiting.player.heavy.isReady(waiting.game.clock), true, id);
    let started = null;
    const held = breath({ classId: id, prepare: (fight) => {
      press(fight.game, 'Mouse0');
      frames(fight, 0.4);
      started = fight.player.heavy.chargeStartedAt;
    } });
    assert.ok(started !== null, id);
    assert.equal(held.player.heavy.chargeStartedAt, started, id);
  }
});

const breaker = (fight) => {
  const { boss, player, game, state } = fight;
  const { input } = game;
  const reach = { ranged: 250, summon: 200, mage: 200 }[player.classDef.id] ?? 85;
  let nextTapAt = 0;
  let releaseAt = null;
  let charged = false;
  return () => {
    Object.assign(input.mouse, state.camera.worldToScreen(boss));
    const away = Math.hypot(player.x - boss.x, player.y - boss.y);
    if (away > reach) {
      const angle = Math.atan2(boss.y - player.y, boss.x - player.x);
      const step = Math.min(away - reach, player.moveSpeed(game.clock) / 60);
      player.x += Math.cos(angle) * step;
      player.y += Math.sin(angle) * step;
    }
    const cooled = player.heavy.isReady(game.clock);
    if (!charged && cooled) {
      if (!player.heavy.holding) press(game, 'Mouse0');
      else if (player.heavy.charging && (player.heavy.isFull(game.clock) || player.heavy.phase?.(game.clock) >= 1) && away <= reach + 20) {
        input.mouse.buttons.delete('Mouse0');
        charged = true;
        nextTapAt = game.clock + 0.1;
      }
      return;
    }
    if (releaseAt !== null) {
      if (game.clock < releaseAt) return;
      input.mouse.buttons.delete('Mouse0');
      releaseAt = null;
      nextTapAt = game.clock + 0.06;
    } else if (game.clock >= nextTapAt && away <= reach + 25) {
      press(game, 'Mouse0');
      releaseAt = game.clock + 0.05;
    }
  };
};

test('every class can break it in 3s without its ultimate', () => {
  const slow = [];
  for (const classDef of CLASSES) {
    for (const path of [[], fullPath(classDef)]) {
      const fight = pashFight({ classId: classDef.id, path });
      stand(fight, 350);
      frames(fight, 0.1);
      order(fight, 'surge');
      const act = breaker(fight);
      let took = null;
      for (let index = 0; index < 190 && took === null; index++) {
        fight.game.update();
        if (fight.boss.surgesBroken > 0) took = index / 60;
        else act();
      }
      if (took === null || took >= 2.95) slow.push(`${classDef.id} ${path.length} ${took}`);
    }
  }
  assert.deepEqual(slow, []);
});

test('the air pulls the player in and never through him', () => {
  const far = breath({}, 500);
  frames(far, 2.7);
  const away = Math.hypot(far.player.x - far.boss.x, far.player.y - far.boss.y);
  assert.ok(away < 340 && away > 200, `${away}`);
  const near = breath({}, 80);
  frames(near, 2.7, () => {
    const gap = Math.hypot(near.player.x - near.boss.x, near.player.y - near.boss.y);
    assert.ok(gap >= near.boss.radius + near.player.radius - 0.01, `${gap}`);
  });
});

test('broken: he is stunned for 1s and the bar rises by strikeBack', () => {
  const fight = breath();
  const { boss } = fight;
  hit(fight, 'heavy');
  const before = boss.gauge.value;
  frames(fight, 0.6);
  hit(fight, 'heavy');
  assert.equal(boss.state, 'staggered');
  assert.ok(Math.abs(boss.staggerEndsAt - boss.time - 1) < 1e-6);
  assert.ok(boss.gauge.value >= before + boss.gauge.gains.strikeBack);
});

test('not broken: three normal hits, and more than half HP keeps 1 HP', () => {
  const fight = breath();
  const hits = hitsOn(fight.player);
  frames(fight, 5.5);
  assert.equal(hits.length, 1);
  assert.ok(Math.abs(hits[0].amount - normalHit(fight) * 3) < 0.01);
  for (const [share, lives] of [[1, true], [0.51, true], [0.4, false]]) {
    const deadly = breath();
    const { player, boss } = deadly;
    player.hp = player.maxHp * share;
    boss.damageValue *= 40;
    frames(deadly, 5.5);
    assert.equal(player.alive, lives, `${share}`);
    if (lives) assert.ok(Math.abs(player.hp - 1) < 1e-6, `${player.hp}`);
  }
});

test('a dash does not escape it, and it leaves the dashes alone', () => {
  const fight = breath();
  const hits = hitsOn(fight.player);
  until(fight.game, () => fight.boss.cueRemaining() < 0.05, 4);
  fight.player.guardUntil = fight.game.clock + 1;
  frames(fight, 3.8);
  assert.deepEqual([hits.length, fight.player.dashCharges], [1, CONFIG.dash.charges]);
});

test('never during a combo, a signature or a stun, first after 15s', () => {
  for (let seed = 1; seed <= 5; seed++) {
    seedRandom(seed);
    const fight = pashFight();
    const { boss, player, state } = fight;
    stand(fight, 300);
    player.guardUntil = Infinity;
    awake(fight);
    const at = [];
    let breathing = false;
    frames(fight, 90, () => {
      player.hp = player.maxHp;
      if (boss.surge && !breathing) {
        at.push(boss.time);
        assert.deepEqual([boss.brain.combo?.intent, boss.collapsed, state.projectiles.length], ['surge', false, 0]);
      }
      breathing = boss.surge !== null;
    });
    assert.ok(at[0] >= PASH.moves.surge.pace.first && at.length >= 2 && at.length <= 4, at.join());
    at.slice(1).forEach((time, index) => assert.ok(time - at[index] >= PASH.moves.surge.pace.cooldown - 0.01));
  }
});

test('an ultimate cast in the last moment stops the scene from starting', () => {
  const fight = breath();
  const hits = hitsOn(fight.player);
  until(fight.game, () => fight.boss.cueRemaining() < 0.05, 4);
  const cast = { update() {}, finished: false, hudAlpha: () => 1 };
  fight.state.ultimateScene = cast;
  fight.boss.releaseSurge(fight.game.clock, fight.state);
  assert.deepEqual([fight.state.ultimateScene, fight.boss.surge, hits.length], [cast, null, 0]);
});
