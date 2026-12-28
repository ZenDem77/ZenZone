import test from 'node:test';
import assert from 'node:assert/strict';
import { run } from './helpers/headless.mjs';
import { onMap } from './helpers/adventure.mjs';
import { CONFIG } from '../data/config.js';
import { ENEMY_TIERS } from '../data/enemies.js';
import { POISON } from '../data/kiyo/fight.js';
import { PHONE_SIZES } from '../data/phoneSizes.js';

const SHARES = [0.02, 0.08, 0.186, 0.5, 0.92, 1];

const recorder = () => {
  const fills = [];
  let shape = null;
  const known = {
    fills,
    beginPath() { shape = null; },
    roundRect(x, y, width, height) { shape = { x, y, width, height, round: true }; },
    fill() { if (shape) fills.push({ ...shape, color: known.fillStyle }); },
    fillRect(x, y, width, height) { fills.push({ x, y, width, height, round: false, color: known.fillStyle }); },
  };
  return new Proxy(known, { get: (target, key) => target[key] ?? (() => {}) });
};

const poisoned = (doses, share) => {
  const visit = onMap(3, 60);
  const { state, player, game } = visit;
  state.enemies = [];
  state.spawner.update = () => {};
  player.hp = player.maxHp * share;
  for (let index = 0; index < doses; index++) player.poison.add(game.clock);
  return visit;
};

const drawn = (state) => {
  const ctx = recorder();
  state.renderHealthBar(ctx);
  const bar = state.healthBar;
  const left = bar.centerX - bar.width / 2;
  const end = ({ x, width }) => (x + width - left) / bar.width;
  const poison = ctx.fills.filter(({ color }) => color === POISON.bar.color);
  const healthy = ctx.fills.filter(({ color }) => color === CONFIG.theme.healthBar || color === CONFIG.hud.healthBar.low.color);
  return { bar, poison, healthy, end, order: ctx.fills };
};

test('the poison part ends where the HP ends and has the same shape', () => {
  for (const share of SHARES) {
    const { state } = poisoned(3, share);
    const { bar, poison, end } = drawn(state);
    assert.equal(poison.length, 1, `${share}`);
    const [part] = poison;
    assert.ok(part.round, 'a square end stands out past the round end of the HP');
    assert.ok(Math.abs(end(part) - share) < 1e-6, `ends at ${end(part)} with ${share} HP`);
    assert.deepEqual([part.y, part.height], [bar.y, bar.height]);
  }
});

test('the HP in front of it is what the poison leaves behind', () => {
  for (const doses of [1, 2, 3]) {
    const { state, game, player } = poisoned(doses, 0.186);
    const { healthy, poison, end, order } = drawn(state);
    assert.equal(healthy.length, 1);
    assert.ok(order.indexOf(healthy[0]) > order.indexOf(poison[0]));
    const promised = end(healthy[0]);
    run(game, POISON.lasts + 0.2);
    assert.equal(player.poison.doses, 0);
    assert.ok(Math.abs(player.hp / player.maxHp - promised) < 0.002, `${doses} doses left ${player.hp / player.maxHp}, shown ${promised}`);
  }
});

test('the end of the HP stands still while the poison runs down to it', () => {
  const { state, game } = poisoned(3, 0.5);
  const start = drawn(state);
  run(game, 3);
  const later = drawn(state);
  assert.ok(Math.abs(start.end(start.healthy[0]) - later.end(later.healthy[0])) < 0.002);
  assert.ok(later.end(later.poison[0]) < start.end(start.poison[0]) - 0.05);
});

test('without poison only the HP is drawn, and even 1 HP can be seen', () => {
  const { state, player } = poisoned(0, 0.5);
  assert.equal(drawn(state).poison.length, 0);
  assert.equal(drawn(state).end(drawn(state).healthy[0]), 0.5);
  player.hp = 1;
  const { healthy, bar, end } = drawn(state);
  assert.ok(end(healthy[0]) * bar.width >= 2);
});

test('the bar is a thin line near the bottom edge that no enemy can hide behind', () => {
  const { healthBar, levelBadge } = CONFIG.hud;
  const smallest = Math.min(...Object.values(ENEMY_TIERS).map(({ radius }) => radius)) * 2;
  const across = ({ bar, badge }) => bar.width + badge.gap + badge.fontSize * 3.2;
  assert.ok(healthBar.height + 6 < smallest, `${healthBar.height} against ${smallest}`);
  assert.ok(across({ bar: healthBar, badge: levelBadge }) <= CONFIG.canvas.width / 4);
  assert.ok(healthBar.bottom + healthBar.height <= 40);
  const [, phone] = PHONE_SIZES.find(([target]) => target === CONFIG.hud);
  assert.ok(phone.healthBar.height <= 20);
  assert.ok(across({ bar: phone.healthBar, badge: phone.levelBadge }) <= CONFIG.canvas.width * 0.32);
});
