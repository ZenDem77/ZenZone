import test from 'node:test';
import assert from 'node:assert/strict';
import { run } from './helpers/headless.mjs';
import { arenaFight, until } from './helpers/moonglass.mjs';
import { frames, stand } from './helpers/pash.mjs';
import { yoriFight } from './helpers/yori.mjs';
import { ARENA_FLOOR } from '../data/arena.js';
import { OLD_STAR } from '../data/yori/oldStar.js';
import { AMBIENCE, LOOPS, SOUNDS } from '../data/sounds.js';
import { OldStar } from '../render/arena/OldStar.js';
import { SandWind } from '../render/arena/SandWind.js';
import { StonePalm } from '../render/arena/StonePalm.js';

const still = (state) => {
  state.foe.dormantUntil = Infinity;
  state.foe.brain.restUntil = Infinity;
  state.player.guardUntil = Infinity;
};
const listen = (state) => {
  const heard = [];
  const sound = state.sound.bind(state);
  state.sound = (name, ...rest) => {
    heard.push(name);
    return sound(name, ...rest);
  };
  return heard;
};

test('Yori fights on The Old Star, and nobody else does', () => {
  assert.ok(arenaFight({ id: 'yori' }).state.map.visuals instanceof OldStar);
  assert.ok(arenaFight({ id: 'pash' }).state.map.visuals instanceof StonePalm);
  assert.ok(!(arenaFight({ id: 'matt' }).state.map.visuals instanceof OldStar));
});

test('The Old Star has its own wind, steps and storm', () => {
  const { state } = arenaFight({ id: 'yori' });
  assert.equal(state.soundscape, 'oldStar');
  const { bed, step, details } = AMBIENCE.oldStar;
  assert.ok(LOOPS[bed]);
  [step, 'oldStarStorm', ...details.map(({ sound }) => sound)].forEach((name) => assert.ok(SOUNDS[name], name));
});

test('steps sound like iron, not like glass', () => {
  const { state, player } = arenaFight({ id: 'yori' });
  const heard = listen(state);
  state.map.visuals.step(player, state);
  assert.deepEqual(heard, ['oldStarStep']);
});

test('the sand wind rises once in his second phase and lies down on a new try', () => {
  const { game, state } = arenaFight({ id: 'yori' });
  const heard = listen(state);
  still(state);
  run(game, 1);
  assert.equal(state.map.visuals.storm, 0);
  state.foe.phase = 2;
  run(game, OLD_STAR.storm.time + 0.5);
  assert.equal(state.map.visuals.storm, 1);
  assert.equal(heard.filter((name) => name === 'oldStarStorm').length, 1);
  state.fight({ intro: false });
  still(state);
  run(game, 0.5);
  assert.equal(state.map.visuals.storm, 0);
});

test('nothing beside the floor ever reaches over it', () => {
  assert.ok(OLD_STAR.hub > ARENA_FLOOR.floor);
  const { x, y, size } = OLD_STAR.standing;
  assert.ok(Math.hypot(x, y) > ARENA_FLOOR.floor + size * 0.3);
  new SandWind().arcs.forEach(({ reach }) => assert.ok(reach >= ARENA_FLOOR.floor));
});

test('each giant shuriken leaves a groove that cools down and stays until a new try', () => {
  const fight = yoriFight();
  const { boss, game, state, player } = fight;
  const { visuals } = state.map;
  stand(fight, 200);
  player.guardUntil = Infinity;
  for (const [index, share] of [0.75, 0.25].entries()) {
    boss.hp = boss.maxHp * share;
    assert.ok(until(game, () => boss.starsDone === index + 1, 12));
    assert.equal(visuals.grooves.length, index + 1);
    frames(fight, 4);
  }
  assert.equal(visuals.grooves[0].heat, 0);
  state.fight({ intro: false });
  assert.equal(visuals.grooves.length, 0);
});

test('it can be drawn from every edge, calm, in the storm and during a stun', () => {
  const { game, state, player } = arenaFight({ id: 'yori' });
  const { center, visuals } = state.map;
  still(state);
  for (const phase of [1, 2]) {
    state.foe.phase = phase;
    for (const [x, y] of [[0, 0], [0, -600], [0, 600], [-600, 0], [600, 0]]) {
      Object.assign(player, { x: center.x + x, y: center.y + y });
      visuals.calm = phase - 1;
      visuals.carve(center, 1);
      run(game, 0.2);
      state.render(game.ctx);
    }
  }
});
