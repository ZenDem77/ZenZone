import test from 'node:test';
import assert from 'node:assert/strict';
import { BLADEMASTER, arena, flicker, foe, hold, release, strike, tap, wait } from './helpers/ronin.mjs';
import { bossRoom } from './helpers/bossRoom.mjs';
import { zenRoom } from './helpers/zenRoom.mjs';
import { MOON } from '../data/katana/moon.js';
import { KATANA_SIGN } from '../data/katana/signs.js';
import { KATANA_SLASHES } from '../data/katana/slashes.js';
import { KatanaArt } from '../effects/katana/KatanaArt.js';
import { DamageSystem } from '../systems/DamageSystem.js';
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

test('slipping through a hit doubles its damage and gives two more uses within 3s, then the full cooldown', () => {
  const setup = arena(BLADEMASTER);
  const { player, game, moon } = setup;
  const enemy = foe(setup, 100);
  setup.player.x = enemy.x - 100;
  flicker(setup);
  const start = enemy.maxHp - enemy.hp;
  strike(setup, enemy, 'red');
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
  assert.ok(Math.abs((enemy.maxHp - enemy.hp) / start - (1 + (1 + share) * 2 + (1 + share * 2))) < 0.01, 'a slip adds a second cut, an extra use never does');
  assert.ok(moon.full);
});

const draw = (setup, enemy) => {
  setup.player.x = enemy.x - 100;
  hold(setup);
  while (setup.player.heavy.phase(setup.game.clock) < 0) wait(setup, 1 / 60);
  release(setup);
};

test('a Moon Draw that hits after the first extra use gives it back and adds 1s, once', () => {
  const setup = arena(BLADEMASTER);
  const { player, game } = setup;
  const enemy = foe(setup, 100);
  const heard = listen(setup);
  const goals = [];
  player.scroll.onPhrase = () => goals.push(game.clock);
  slip(setup, enemy);
  draw(setup, enemy);
  assert.equal(extra(setup).left, 2, 'too early: no use is missing yet');
  assert.equal(heard.includes('flickerReturn'), false);
  player.x = enemy.x - 100;
  flicker(setup);
  assert.equal(extra(setup).left, 1);
  const { until } = player.pathSkill.chain;
  draw(setup, enemy);
  assert.equal(extra(setup).left, 2);
  assert.ok(Math.abs(player.pathSkill.chain.until - until - 1) < 1e-6);
  assert.equal(heard.filter((name) => name === 'flickerReturn').length, 1);
  player.x = enemy.x - 100;
  flicker(setup);
  draw(setup, enemy);
  assert.equal(extra(setup).left, 1, 'only once');
  assert.equal(goals.length, 0);
  player.x = enemy.x - 100;
  flicker(setup);
  assert.equal(extra(setup), null);
  assert.equal(goals.length, 1);
  assert.ok(player.pathSkill.cooldownRemaining(game.clock) > 13.9);
});

const facing = ({ game, state, player, boss }) => {
  player.setPath(BLADEMASTER, 0);
  Object.assign(boss, { maxHp: 1e9, hp: 1e9, update() {} });
  state.enemies.splice(0, state.enemies.length, boss);
  return { game, state, player, moon: player.moon };
};
const cut = (setup, boss) => {
  const { player, game } = setup;
  Object.assign(player, { x: boss.x - 100, y: boss.y, aimAngle: 0, aimPoint: { x: boss.x, y: boss.y } });
  const before = boss.hp;
  const damage = DamageSystem.calculate(player, boss, 'normal');
  player.pathSkill.use(game.clock, setup.state, { x: 0, y: 0 });
  while (setup.state.ultimateScene) wait(setup, 1 / 60);
  wait(setup, 0.15);
  return (before - boss.hp) / damage;
};
const matt = () => bossRoom('matt', { classId: 'katana' });

test('Flicker on a collapsed boss counts like a slip: second cut, extra uses, moon and Unbroken', () => {
  const calm = matt();
  const plain = cut(facing(calm), calm.boss);
  assert.ok(plain > 0);
  const room = matt();
  const { boss, player, game, state } = room;
  const setup = facing(room);
  boss.collapse(state);
  const first = cut(setup, boss);
  const { share } = player.passive.settings;
  assert.ok(Math.abs(first / plain / (1 + boss.vulnerable.bonus) - (2 + share)) < 0.02, `${first / plain}`);
  assert.equal(player.passive.stacks, 1);
  assert.equal(setup.moon.points, MOON.gains.flicker + MOON.gains.dodge);
  assert.deepEqual([extra(setup).left, extra(setup).count, extra(setup).drawn], [2, 2, false]);
  const { until } = player.pathSkill.chain;
  cut(setup, boss);
  assert.equal(extra(setup).left, 1, 'an extra use opens nothing new');
  assert.ok(Math.abs(player.pathSkill.chain.until - until) < 1e-6);
  assert.ok(setup.moon.full, 'ready for a full Moon Draw');
  draw(setup, boss);
  assert.equal(extra(setup).left, 2);
  assert.ok(Math.abs(player.pathSkill.chain.until - until - 1) < 1e-6);
  cut(setup, boss);
  cut(setup, boss);
  assert.equal(extra(setup), null);
  assert.ok(player.pathSkill.cooldownRemaining(game.clock) > 13.7);
});

test('a hit slipped on the way into a collapsed boss does not count twice', () => {
  const room = matt();
  const { boss, player, game, state } = room;
  const setup = facing(room);
  boss.collapse(state);
  Object.assign(player, { x: boss.x - 100, y: boss.y, aimAngle: 0, aimPoint: { x: boss.x, y: boss.y } });
  flicker(setup);
  const before = boss.hp;
  strike(setup, boss, 'red');
  const second = before - boss.hp;
  assert.ok(second > 0);
  wait(setup, 0.4);
  assert.equal(before - boss.hp, second);
  assert.equal(player.passive.stacks, 1);
  assert.equal(setup.moon.points, MOON.gains.flicker + MOON.gains.dodge);
});

test('no other stun counts: not on a boss, not on Zen, not on a common enemy', () => {
  [matt, () => zenRoom(3, { classId: 'katana' })].forEach((open) => {
    const room = open();
    const setup = facing(room);
    room.boss.startStun(4);
    assert.ok(cut(setup, room.boss) > 0);
    assert.equal(extra(setup), null);
    assert.equal(setup.moon.points, MOON.gains.flicker);
  });
  const setup = arena(BLADEMASTER);
  const enemy = foe(setup, 100);
  enemy.startStun(4);
  flicker(setup);
  wait(setup, 0.2);
  assert.ok(enemy.hp < enemy.maxHp);
  assert.equal(extra(setup), null);
});

test('a Moon Draw that misses, or one without a slip before it, gives nothing back', () => {
  const setup = arena(BLADEMASTER);
  const enemy = foe(setup, 100);
  slip(setup, enemy);
  setup.player.x = enemy.x - 100;
  flicker(setup);
  setup.player.x = enemy.x - 2000;
  hold(setup);
  wait(setup, 0.4);
  release(setup);
  assert.equal(extra(setup).left, 1);
  const other = arena(BLADEMASTER);
  const target = foe(other, 100);
  other.player.x = target.x - 100;
  flicker(other);
  draw(other, target);
  assert.equal(extra(other), null);
});

test('the returned use cannot be earned twice by saving and loading', () => {
  const setup = arena(BLADEMASTER);
  const enemy = foe(setup, 100);
  slip(setup, enemy);
  flicker(setup);
  draw(setup, enemy);
  setup.player.x = enemy.x - 100;
  flicker(setup);
  const saved = JSON.parse(JSON.stringify(SnapshotSystem.capturePlayer(setup.player, setup.game.clock)));
  const other = arena(BLADEMASTER);
  SnapshotSystem.restorePlayer(other.player, saved, other.game.clock);
  assert.equal(extra(other).left, 1);
  assert.ok(Math.abs(extra(other).time - extra(setup).time) < 1e-6);
  const target = foe(other, 100);
  draw(other, target);
  assert.equal(extra(other).left, 1);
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
  const values = shown.map(({ text }) => Number(text.replaceAll(',', '')));
  assert.equal(values.length, 6);
  assert.ok(values.slice(0, 5).every((value) => value === values[0] && value < values[5]));
  assert.equal(values.reduce((sum, value) => sum + value, 0), Math.ceil(enemy.maxHp - enemy.hp - 1e-6));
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

test('finishing the Flicker combo names it once the scene is over, with its sound', () => {
  const setup = arena(BLADEMASTER);
  const { player, state } = setup;
  const enemy = foe(setup, 100);
  const heard = listen(setup);
  const said = [];
  const { say } = player.sign;
  player.sign.say = (text, options) => { said.push([text, state.ultimateScene]); say.call(player.sign, text, options); };
  const again = () => { player.x = enemy.x - 100; flicker(setup); wait(setup, 0.05); };
  slip(setup, enemy);
  again();
  draw(setup, enemy);
  again();
  assert.deepEqual(said, [], 'not before the last use');
  again();
  assert.deepEqual(said, [[KATANA_SIGN.names.combo, null]]);
  assert.equal(heard.filter((name) => name === KATANA_SIGN.sound).length, 1);
  assert.ok(player.sign.word);
  wait(setup, 3);
  assert.equal(player.sign.word, null);
});

test('running out of Flickers without the Moon Draw names nothing', () => {
  const setup = arena(BLADEMASTER);
  const enemy = foe(setup, 100);
  slip(setup, enemy);
  for (let use = 0; use < 2; use++) {
    setup.player.x = enemy.x - 100;
    flicker(setup);
    wait(setup, 0.05);
  }
  assert.equal(extra(setup), null);
  assert.equal(setup.player.sign.word, null);
});
