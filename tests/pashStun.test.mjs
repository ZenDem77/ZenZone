import test from 'node:test';
import assert from 'node:assert/strict';
import { fullPath, stunned } from './helpers/moonglass.mjs';
import { hitsOn } from './helpers/pash.mjs';
import { CLASSES } from '../data/classes.js';
import { DaggerBot } from '../tools/balance/DaggerBot.mjs';
import { DuelBot, SKILLS } from '../tools/balance/DuelBot.mjs';
import { KatanaBot } from '../tools/balance/KatanaBot.mjs';
import { ReaperBot } from '../tools/balance/ReaperBot.mjs';

const BOTS = { katana: KatanaBot, scythe: ReaperBot, dagger: DaggerBot };
const NEAR = { ranged: 220, summon: 190, mage: 200 };
const LONGEST_PAUSE = 1.7;

const fightOn = (classDef) => {
  const setup = stunned({ id: 'pash', classId: classDef.id, path: fullPath(classDef), at: NEAR[classDef.id] ?? 95, prepare: ({ boss }) => Object.assign(boss, { hp: 1e12, maxHp: 1e12 }) });
  const { game, state, player, boss, stun } = setup;
  const face = () => Object.assign(game.input.mouse, state.camera.worldToScreen(boss));
  let turn = 7919;
  const random = () => { turn = (turn * 16807 + 11) % 2147483647; return turn / 2147483647; };
  const bot = new (BOTS[classDef.id] ?? DuelBot)({ game, state, player, dummy: boss, face }, SKILLS.mastered, random);
  bot.sendAttack = () => {};
  const taken = hitsOn(player);
  const from = { clock: game.clock, x: boss.x, y: boss.y };
  let [hits, lastHit, pause, moved] = [stun.hits, game.clock, 0, 0];
  for (let guard = 0; boss.collapsed && guard < 4000; guard++) {
    if (!state.cinematic) bot.tick();
    game.update();
    if (stun.hits > hits) [hits, lastHit] = [stun.hits, game.clock];
    pause = Math.max(pause, game.clock - lastHit);
    moved = Math.max(moved, Math.hypot(boss.x - from.x, boss.y - from.y));
    assert.equal(taken.length, 0, `${classDef.id} was hurt`);
  }
  return { hits: stun.hits, pause, moved, time: game.clock - from.clock };
};

test('every class can go on hitting him through the whole stun, unhurt and always in reach', () => CLASSES.forEach((classDef) => {
  const { hits, pause, moved, time } = fightOn(classDef);
  assert.ok(time > 8.7 && time < 10.1, `${classDef.id}: ${time}s`);
  assert.ok(hits >= 11, `${classDef.id}: ${hits} hits`);
  assert.ok(pause < LONGEST_PAUSE, `${classDef.id} waited ${pause}s`);
  assert.ok(moved < 5, `${classDef.id} moved him ${moved}`);
}));
