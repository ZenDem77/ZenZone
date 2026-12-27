import test from 'node:test';
import assert from 'node:assert/strict';
import { BLADEMASTER, arena, flicker, foe, strike, tap, wait } from './helpers/ronin.mjs';
import { MOON } from '../data/katana/moon.js';
import { KATANA_SLASHES } from '../data/katana/slashes.js';
import { KatanaArt } from '../effects/katana/KatanaArt.js';
import { SnapshotSystem } from '../systems/SnapshotSystem.js';

const slip = (setup, enemy) => {
  setup.player.x = enemy.x - 100;
  flicker(setup);
  strike(setup, enemy, 'red');
};
const extra = ({ player, game }) => player.pathSkill.extraUses(game.clock);
const listen = ({ state }) => {
  const heard = [];
  const { sound } = state;
  state.sound = (name, options) => { heard.push(name); return sound.call(state, name, options); };
  return heard;
};

test('slipping through a hit gives two more uses for half damage within 3s, then the full cooldown', () => {
  const setup = arena(BLADEMASTER);
  const { player, game, moon } = setup;
  const enemy = foe(setup, 100);
  slip(setup, enemy);
  const start = enemy.maxHp - enemy.hp;
  assert.deepEqual([extra(setup).left, extra(setup).count], [2, 2]);
  const { until } = player.pathSkill.chain;
  slip(setup, enemy);
  assert.equal(extra(setup).left, 1, 'another slip adds no uses');
  assert.ok(Math.abs(player.pathSkill.chain.until - until) < 1e-6, 'and no time');
  slip(setup, enemy);
  assert.equal(extra(setup), null);
  assert.equal(player.pathSkill.isReady(game.clock), false);
  assert.ok(Math.abs(player.pathSkill.cooldownRemaining(game.clock) - 14) < 0.1);
  const share = player.passive.settings.share;
  assert.ok(Math.abs((enemy.maxHp - enemy.hp) / start - (1 + (1 + share) / 2 + (1 + share * 2) / 2)) < 0.01, `each extra use deals half`);
  assert.ok(moon.full);
});

test('unused uses run out after 3s, and the cooldown starts there', () => {
  const setup = arena(BLADEMASTER);
  const { player, game } = setup;
  slip(setup, foe(setup, 100));
  wait(setup, 2.8);
  assert.ok(player.pathSkill.isReady(game.clock));
  wait(setup, 0.3);
  assert.equal(player.pathSkill.isReady(game.clock), false);
  assert.ok(Math.abs(player.pathSkill.cooldownRemaining(game.clock) - 13.9) < 0.15);
  wait(setup, 14);
  assert.ok(player.pathSkill.isReady(game.clock));
});

test('the extra uses survive saving', () => {
  const setup = arena(BLADEMASTER);
  slip(setup, foe(setup, 100));
  wait(setup, 1);
  const saved = JSON.parse(JSON.stringify(SnapshotSystem.capturePlayer(setup.player, setup.game.clock)));
  const other = arena(BLADEMASTER);
  SnapshotSystem.restorePlayer(other.player, saved, other.game.clock);
  assert.equal(extra(other).left, 2);
  assert.ok(Math.abs(extra(other).share - extra(setup).share) < 1e-6);
  wait(other, 2.2);
  assert.equal(other.player.pathSkill.isReady(other.game.clock), false);
});

test('Flicker shows five small numbers and a big one that add up to the damage', () => {
  const setup = arena(BLADEMASTER);
  const { state, player } = setup;
  const enemy = foe(setup, 100);
  const shown = [];
  const { push } = Array.prototype;
  const numbers = state.damageNumbers.numbers = [];
  numbers.push = (...items) => { shown.push(...items); return push.apply(numbers, items); };
  state.damageNumbers.update = () => {};
  flicker(setup);
  const values = shown.map(({ text }) => Number(text));
  assert.equal(values.length, 6);
  assert.ok(values.slice(0, 5).every((value) => value === values[0] && value < values[5]));
  assert.equal(values.reduce((sum, value) => sum + value, 0), Math.round(enemy.maxHp - enemy.hp));
  assert.ok(shown.every((number, index) => index === 0 || number.age < shown[index - 1].age), 'one after the other');
  assert.equal(state.damageNumbers.cuts, null);
  assert.ok(player.alive);
});

test('a full moon sweeps the ground once, lights the blade and cuts, and rings on every cut', () => {
  const setup = arena(BLADEMASTER, { moon: 4 });
  const { player, state, game } = setup;
  const heard = listen(setup);
  wait(setup, 0.2);
  tap(setup);
  wait(setup, 0.6);
  assert.equal(player.moonLight.sweep, null);
  assert.equal(heard.includes('moonBell'), false);
  assert.equal(player.body.light, 0);
  player.gainMoon(2, game.clock, state);
  wait(setup, 0.1);
  assert.ok(player.moonLight.sweep);
  assert.ok(player.body.light > 0.5);
  game.render();
  wait(setup, 1);
  assert.equal(player.moonLight.sweep, null);
  assert.ok(player.moonLight.pool > 0.9);
  tap(setup);
  wait(setup, 0.1);
  assert.equal(heard.filter((name) => name === 'moonBell').length, 1);
  assert.equal(KatanaArt.slashShape('cut1', false), KATANA_SLASHES.cut1);
  assert.ok(KatanaArt.slashShape('cut1', true).thick > KATANA_SLASHES.cut1.thick);
  player.moon.set(0);
  wait(setup, 1);
  assert.ok(player.moonLight.pool < 0.05);
});

test('the light on the ground is weaker while a red or gold warning shows, and a loaded full moon does not sweep', () => {
  const setup = arena(BLADEMASTER, { moon: MOON.points });
  wait(setup, 0.3);
  assert.equal(setup.player.moonLight.sweep, null);
  const alphas = [];
  const ctx = new Proxy({ globalAlpha: 1, createRadialGradient: () => ({ addColorStop() {} }) }, {
    get: (target, key) => target[key] ?? (() => {}),
    set: (target, key, value) => { if (key === 'globalAlpha') alphas.push(value); target[key] = value; return true; },
  });
  setup.player.moonLight.renderGround(ctx, setup.player, 0);
  ctx.globalAlpha = 1;
  setup.player.moonLight.renderGround(ctx, setup.player, 1);
  assert.ok(alphas.at(-1) < alphas[0] * 0.5);
});
