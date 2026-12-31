import test from 'node:test';
import assert from 'node:assert/strict';
import { onMap } from './helpers/adventure.mjs';
import { bossRoom } from './helpers/bossRoom.mjs';
import { lakeVisit, wake } from './helpers/kiyo.mjs';
import { order, pashFight, stand } from './helpers/pash.mjs';
import { zenRoom } from './helpers/zenRoom.mjs';
import { run } from './helpers/headless.mjs';
import { Enemy } from '../entities/Enemy.js';
import { StatSystem } from '../systems/StatSystem.js';
import { DungeonSpawner } from '../systems/DungeonSpawner.js';
import { ENEMY_TIERS } from '../data/enemies.js';
import { CONFIG } from '../data/config.js';

const TICK = 1 / 60;
const { flashDuration } = CONFIG.combat;
const aimOf = (enemy) => JSON.stringify([enemy.angle, enemy.lungeEnd, enemy.cue?.mark, enemy.cue?.angle]);

const circles = (game, player, enemy, each = () => {}) => {
  const center = { x: enemy.x, y: enemy.y };
  const from = Math.atan2(player.y - center.y, player.x - center.x);
  const reach = Math.hypot(player.x - center.x, player.y - center.y);
  let turned = 0;
  let locked = null;
  const before = new Set();
  for (let left = 240; enemy.state === 'windup' && left > 0; left--) {
    turned += 0.02;
    Object.assign(player, { x: center.x + Math.cos(from + turned) * reach, y: center.y + Math.sin(from + turned) * reach });
    player.hp = player.maxHp;
    each();
    run(game, TICK);
    if (enemy.state !== 'windup') break;
    const aim = aimOf(enemy);
    if (enemy.hitAt - enemy.time > flashDuration) before.add(aim);
    else if (enemy.time < enemy.hitAt) {
      locked ??= aim;
      assert.equal(aim, locked, `${(enemy.hitAt - enemy.time).toFixed(2)}s before the hit`);
    }
  }
  assert.ok(locked, 'the warning was seen');
  return before.size;
};

const common = (type, style, { tier = 'legend', kind = null } = {}) => {
  const { game, state, player } = onMap(2, 40);
  state.map.obstacles = [];
  state.water.ponds = [];
  Object.assign(player, { x: state.map.width / 2, y: state.map.height / 2 });
  const spot = { x: player.x - 110, y: player.y };
  const enemy = kind ? DungeonSpawner.create(kind, spot, 40, game.run) : new Enemy(tier, StatSystem.enemyTier(tier, ENEMY_TIERS[tier], 40, 2), 40, spot.x, spot.y);
  state.enemies = [enemy];
  Object.assign(enemy, { attackType: type, attackStyle: style });
  enemy.faceToward(player);
  enemy.beginWindup();
  return { game, player, enemy };
};

test('legends and shieldbearers stop turning their red and gold slashes when the warning shows', () => {
  for (const [type, options] of [['red', {}], ['gold', {}], ['red', { kind: 'shieldbearer' }]]) {
    const { game, player, enemy } = common(type, 'slash', options);
    assert.ok(circles(game, player, enemy) > 1, 'they still turn before it');
  }
});

test('white attacks still turn until late', () => {
  const { enemy } = common('normal', 'slash');
  assert.ok(enemy.hitAt - enemy.aimLockTime() < 0.2);
});

test('early Zen stops turning his red and gold slashes when the warning shows', () => {
  for (const difficulty of [1, 2]) {
    for (const [type, style, move] of [['red', 'slash', 'redSlash'], ['gold', 'slash', 'gold']]) {
      const { game, state, player, boss } = zenRoom(difficulty);
      Object.assign(boss, { x: 640, y: 360 });
      Object.assign(player, { x: 760, y: 360 });
      boss.perform(move, 0, state);
      Object.assign(boss, { attackType: type, attackStyle: style });
      assert.ok(circles(game, player, boss) > 1);
    }
  }
});

test('Matt, Qyrie and Terence keep their directed attacks where the warning showed them', () => {
  for (const [id, move] of [['matt', 'sweep'], ['qyrie', 'moonslash'], ['qyrie', 'echo'], ['terence', 'breath']]) {
    const { game, state, player, boss } = bossRoom(id);
    Object.assign(boss, { x: state.map.width / 2, y: state.map.height / 2 });
    Object.assign(player, { x: boss.x + 150, y: boss.y });
    boss.perform(move, 0, state);
    assert.ok(circles(game, player, boss) > 0, `${id} ${move}`);
  }
});

test('One Step of Master Pash goes where its warning showed', () => {
  const fight = pashFight();
  stand(fight, 180);
  order(fight, 'step');
  circles(fight.game, fight.player, fight.boss);
});

test('Kiyo keeps her lunge, her tail and her coils where they were half a second before the hit', () => {
  for (const move of ['strike', 'burst', 'tailSweep', 'coil', 'dragUnder']) {
    const visit = wake(lakeVisit());
    const { state } = visit;
    const { head } = state.lair;
    run(visit.game, 3);
    head.brain.restUntil = Infinity;
    head.brain.combo = null;
    head.perform(move, 0, state);
    circles(visit.game, visit.player, head);
  }
});
