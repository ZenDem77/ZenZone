import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { newRun, run } from './helpers/headless.mjs';
import { CONFIG } from '../data/config.js';
import { GroundHazard } from '../entities/dungeon/GroundHazard.js';
import { Projectile } from '../entities/Projectile.js';
import { CombatSystem } from '../systems/CombatSystem.js';

const SLACK = CONFIG.feel.dodgeSlack;

const open = () => {
  const game = newRun('katana', 1);
  const state = game.currentState;
  const { player } = game.run;
  game.run.guide.skipped = true;
  state.spawner.update = () => {};
  state.enemies = [];
  Object.assign(state.map, { blocksCircle: () => false, blocksEntity: () => false, resolveCircle() {} });
  return { game, state, player };
};

const attacked = (id, style, type, far, way = { x: 0, y: 1 }) => {
  const { game, state, player } = open();
  const enemy = state.spawner.createEnemy(id, { x: player.x + far, y: player.y });
  state.enemies = [enemy];
  run(game, 0.1);
  Object.assign(enemy, { state: 'chasing', attackStyle: style, attackType: type, angle: Math.PI });
  enemy.beginWindup(state, player);
  let dashed = false;
  for (let step = 0; step < 300 && enemy.state === 'windup'; step++) {
    if (!dashed && enemy.hitAt - enemy.time < 0.12) {
      dashed = true;
      player.startDash(game.clock, way);
    }
    run(game, 1 / 60);
  }
  return player.counters.dodges[type];
};

test('a dash far away from a red or gold attack is no dodge', () => {
  for (const [id, style, type] of [['legend', 'slash', 'red'], ['legend', 'slash', 'gold'], ['elite', 'lunge', 'red']]) {
    for (const far of [500, 1500]) assert.equal(attacked(id, style, type, far), 0, `${id} ${type} ${style} at ${far}`);
  }
});

test('a dash out of or through the attack is still a perfect dodge', () => {
  for (const [id, style, type] of [['legend', 'slash', 'red'], ['legend', 'slash', 'gold'], ['elite', 'lunge', 'red']]) {
    const ways = [{ x: 0, y: 1 }, { x: 1, y: 0 }, ...(style === 'slash' ? [{ x: -1, y: 0 }] : [])];
    for (const way of ways) assert.equal(attacked(id, style, type, 90, way), 1, `${id} ${type} ${style} toward ${way.x}, ${way.y}`);
  }
});

const landing = (gap) => {
  const { game, state, player } = open();
  const radius = 60;
  const spot = { x: player.x + radius + player.radius + gap, y: player.y };
  const hazard = new GroundHazard(null, { ...spot, delay: 0.1, type: 'red', radius, sound: 'hit', drawLanded: () => {} });
  player.startDash(game.clock, { x: -1, y: 0 });
  player.x -= 200;
  hazard.land(game.clock, state);
  return player.counters.dodges.red;
};

test('the edge forgives a few pixels and no more', () => {
  assert.equal(landing(-5), 1);
  assert.equal(landing(SLACK - 2), 1);
  assert.equal(landing(SLACK + 2), 0);
});

test('only a shot that was flying at the player can be dodged', () => {
  for (const [aside, credit] of [[0, 1], [300, 0]]) {
    const { game, state, player } = open();
    const shot = new Projectile({ x: player.x - 100, y: player.y + aside, angle: 0, speed: 400, radius: 8, lifetime: 3, owner: null, hits: 'player', color: '#fff', attackType: 'red' });
    player.startDash(game.clock, { x: 0, y: -1 });
    player.y -= 150;
    shot.onMissed(game.clock, state);
    assert.equal(player.counters.dodges.red, credit, `${aside} px aside`);
  }
});

test('a second dash right after the first keeps the credit of the first', () => {
  const { game, state, player } = open();
  const from = { x: player.x, y: player.y };
  player.startDash(game.clock, { x: 1, y: 0 });
  run(game, 0.12);
  player.x = from.x + 300;
  player.startDash(game.clock, { x: 1, y: 0 });
  const reaches = (spot) => Math.hypot(spot.x - from.x, spot.y - from.y) < spot.radius;
  assert.equal(CombatSystem.resolveMiss('red', player, { clock: game.clock, world: state, reaches }), true);
});

test('every attack that credits a dodge says what it reaches', () => {
  const files = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => (entry.isDirectory() ? files(`${dir}/${entry.name}`) : [`${dir}/${entry.name}`]));
  for (const file of [...files('entities'), ...files('systems')]) {
    for (const line of fs.readFileSync(file, 'utf8').split('\n').filter((text) => text.includes('CombatSystem.resolveMiss('))) assert.match(line, /reaches/, file);
  }
});
