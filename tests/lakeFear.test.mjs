import { test } from 'node:test';
import assert from 'node:assert/strict';
import { run } from './helpers/headless.mjs';
import { lakeVisit, placeFromShore, stepIn, wake } from './helpers/kiyo.mjs';
import { KIYO_LAKE } from '../data/kiyo/lake.js';

const WEST = Math.PI;
const { fear } = KIYO_LAKE;

const stand = ({ state, lake }, tier, ashore, angle = WEST) => {
  const reach = lake.radiusAt(angle) + ashore;
  const enemy = state.spawner.createEnemy(tier, { x: lake.x + Math.cos(angle) * reach, y: lake.y + Math.sin(angle) * reach });
  enemy.dormantUntil = -Infinity;
  state.enemies.push(enemy);
  return enemy;
};

const quiet = (visit) => {
  visit.state.spawner.update = () => {};
  visit.game.run.kiyo.rest = 100;
  return visit;
};

const shore = ({ state }, enemy) => state.lair.ashore(enemy);

test('enemies that chase the player stop at the lake, tremble and look scared', () => {
  for (const tier of ['common', 'elite', 'legend']) {
    const visit = quiet(lakeVisit());
    const enemy = stand(visit, tier, 190);
    placeFromShore(visit, 40);
    enemy.state = 'chasing';
    run(visit.game, 0.5);
    placeFromShore(visit, -140);
    run(visit.game, 0.4);
    visit.player.hp = visit.player.maxHp;
    let least = Infinity;
    for (let i = 0; i < 30; i++) {
      run(visit.game, 0.2);
      least = Math.min(least, shore(visit, enemy));
    }
    assert.ok(least > 0, `${tier} walked ${-least} px into the lake`);
    assert.ok(enemy.cowering, `${tier} is not scared`);
    assert.equal(enemy.state, 'idle');
    assert.ok(enemy.expression.id === fear.face, `${tier} has the wrong face`);
    assert.equal(visit.player.hp, visit.player.maxHp);
  }
});

test('they dare again as soon as the player is back on land', () => {
  const visit = quiet(lakeVisit());
  const enemy = stand(visit, 'elite', 150);
  placeFromShore(visit, -100);
  enemy.state = 'chasing';
  run(visit.game, 1);
  assert.ok(enemy.cowering);
  placeFromShore(visit, 220);
  run(visit.game, 1.5);
  assert.ok(!enemy.cowering);
  assert.notEqual(enemy.state, 'idle');
});

test('while Kiyo is awake they keep far away from the shore', () => {
  const visit = quiet(lakeVisit());
  visit.game.run.kiyo.rest = 0;
  const enemy = stand(visit, 'elite', 120, WEST + 0.5);
  enemy.state = 'chasing';
  wake(visit);
  run(visit.game, 4);
  assert.ok(enemy.cowering);
  assert.ok(shore(visit, enemy) >= fear.awake - 2, `${shore(visit, enemy)}`);
});

test('one that is knocked into the lake runs out again', () => {
  const visit = quiet(lakeVisit());
  const enemy = stand(visit, 'common', 30);
  placeFromShore(visit, 900);
  enemy.applyKnockback({ x: 1, y: 0 }, { distance: 160, duration: 0.3, easePower: 3 });
  run(visit.game, 0.35);
  assert.ok(shore(visit, enemy) < -60, 'the push did not reach the water');
  run(visit.game, 0.1);
  assert.ok(enemy.cowering);
  run(visit.game, 3);
  assert.ok(shore(visit, enemy) > 0);
});

test('shooting them from the water makes them run and heal instead of standing there', () => {
  const visit = quiet(lakeVisit());
  const enemy = stand(visit, 'elite', 110);
  enemy.state = 'chasing';
  stepIn(visit, 1);
  const before = shore(visit, enemy);
  enemy.hp -= enemy.maxHp * 0.1;
  const hurt = enemy.hp;
  run(visit.game, 1.2);
  assert.ok(shore(visit, enemy) > before + 60, `${before} → ${shore(visit, enemy)}`);
  assert.ok(enemy.hp > hurt);
});

test('paths of enemies lead around the lake, those of friends do not', () => {
  const { state, lake } = lakeVisit();
  const from = { x: lake.x - lake.maxRadius - 200, y: lake.y };
  const to = { x: lake.x + lake.maxRadius + 200, y: lake.y };
  assert.ok(!state.pathfinding.clearPath(from, to, 20));
  const path = state.pathfinding.findPath(from, to, 20);
  assert.ok(path?.length > 1);
  assert.ok(path.every((point) => state.lair.ashore(point) > 0));
  assert.ok(state.footpaths.obstacles === undefined && !state.map.obstacles.some((rect) => state.map.shunned.includes(rect)));
});

test('other maps and other water stay as they were', () => {
  const { game, state, player } = lakeVisit();
  assert.ok(state.map.shunned.length > 10);
  game.run.difficulty = 1;
  game.changeState('Map', { resume: true, rescale: true, player });
  assert.ok(state.lair === null);
  assert.equal(state.map.shunned.length, 0);
});

test('an enemy that already fears a Reaper can also fear the lake', () => {
  const visit = quiet(lakeVisit({ classId: 'scythe', path: ['laughing', 'psycho'] }));
  const { state, player, game } = visit;
  assert.ok(player.dread, 'this Reaper frightens nobody');
  const enemy = stand(visit, 'common', 100);
  placeFromShore(visit, 40);
  player.dread.cower(enemy, 1 / 60, state);
  assert.ok(enemy.cowering);
  placeFromShore(visit, -60);
  run(game, 0.5);
  assert.ok(state.lair.fear.holds(enemy, player, true));
  assert.ok(enemy.cowering);
});
