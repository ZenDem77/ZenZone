import test from 'node:test';
import assert from 'node:assert/strict';
import { newRun, run } from './helpers/headless.mjs';
import { recorder } from './helpers/recorder.mjs';
import { CONFIG } from '../data/config.js';
import { CLASSES } from '../data/classes.js';
import { STACK_BARS } from '../data/stackBars.js';
import { MOON } from '../data/katana/moon.js';
import { CURRENT } from '../data/dagger/current.js';
import { Comfort } from '../systems/Comfort.js';
import { BossRoomState } from '../states/BossRoomState.js';
import { PhoneSizes } from '../systems/PhoneSizes.js';

const SPECIAL = ['katana', 'scythe', 'dagger'];
const SET = {
  katana: (player, share) => player.moon.set(share * MOON.points),
  scythe: (player, share) => player.blood.set(share * player.blood.most),
  dagger: (player, share) => player.current.set(share),
};

const start = (classId) => {
  const game = newRun(classId, 1);
  const state = game.currentState;
  state.enemies = [];
  state.spawner.update = () => {};
  run(game, 0.1);
  return { game, state, player: game.run.player, bar: state.stackBar };
};

test('every special class has its own bar, the others have none', () => {
  const kinds = new Set();
  for (const { id } of CLASSES) {
    const { bar } = start(id);
    assert.equal(bar.shape !== null, SPECIAL.includes(id), id);
    if (bar.shape) kinds.add(bar.shape.constructor);
    else assert.equal(bar.height, 0, id);
  }
  assert.equal(kinds.size, SPECIAL.length);
});

test('the bar always shows the real stacks', () => {
  for (const id of SPECIAL) {
    const { game, player, bar } = start(id);
    for (const share of [0.5, 1, 1 / 3, 0]) {
      SET[id](player, share);
      run(game, 1);
      assert.ok(Math.abs(bar.meter.shown - player.stacks.share) < 1e-6, `${id} at ${share} shows ${bar.meter.shown}`);
      assert.equal(bar.meter.full, share === 1, `${id} at ${share}`);
    }
  }
});

test('a gained piece pops, and a loss lets the lost pieces fall', () => {
  const { game, player, bar, state } = start('katana');
  player.gainMoon(4, game.clock, state);
  run(game, 0.05);
  assert.ok(bar.meter.pop(0) > 0 && bar.meter.pop(5) === 0);
  run(game, 1);
  player.loseMoon('red', state);
  run(game, 0.05);
  const falling = [0, 1, 2, 3, 4, 5].filter((index) => bar.meter.fall(index) < 1);
  assert.deepEqual(falling, [2, 3]);
  assert.equal(bar.meter.sweep, 1);
});

test('stacks that are spent sweep away and never fall', () => {
  const spend = { katana: (player) => player.moon.spend(3), scythe: (player) => player.blood.drink(player, 1), dagger: (player) => player.current.spend(CURRENT.links) };
  for (const id of SPECIAL) {
    const { game, player, bar } = start(id);
    SET[id](player, 1);
    run(game, 1);
    spend[id](player);
    run(game, 0.05);
    assert.ok(bar.meter.sweep < 1, id);
    assert.ok(bar.meter.falls.every((_, index) => bar.meter.fall(index) === 1), id);
    assert.equal(bar.meter.shown, 0, id);
  }
});

test('stacks from a save are simply there, without an effect', () => {
  const { game, state, player, bar } = start('dagger');
  player.current.set(1);
  bar.follow(null);
  bar.update(1 / 60, player, game.clock);
  assert.equal(bar.meter.shown, 1);
  assert.equal(bar.meter.pop(0), 0);
  assert.equal(state.stackBar, bar);
});

test('the bar sits on the HP bar, and the status icons stand above it', (t) => {
  t.after(() => PhoneSizes.reset());
  for (const phone of [false, true]) {
    if (phone) PhoneSizes.use();
    const plain = start('melee').state;
    for (const id of SPECIAL) {
      const { game, state, player, bar } = start(id);
      SET[id](player, 1);
      run(game, 1);
      const ctx = recorder();
      state.renderHudLayer(ctx, game.clock);
      const { size, lift } = CONFIG.hud.statusBar;
      const top = state.healthBar.y - bar.height;
      const icon = state.statusBar.position(0).y + size / 2;
      assert.ok(icon <= top - lift + 1e-6, `${id}: icons end at ${icon}, the bar starts at ${top}`);
      assert.ok(bar.height > 25 && bar.height <= 60, `${id} is ${bar.height} high`);
      assert.equal(plain.statusBar.position(0).y + size / 2, plain.healthBar.y - lift);
    }
  }
});

test('on a phone the LOCKED text of the boss room stands above the bar', (t) => {
  t.after(() => PhoneSizes.reset());
  const { get } = Object.getOwnPropertyDescriptor(BossRoomState.prototype, 'lockLabelBottom');
  for (const phone of [false, true]) {
    if (phone) PhoneSizes.use();
    const { state, bar } = start('scythe');
    const at = get.call(state);
    const { healthBar } = CONFIG.hud;
    if (phone) assert.ok(at >= healthBar.bottom + healthBar.height + bar.height, `${at}`);
    else assert.ok(at < healthBar.bottom);
  }
});

test('an empty bar turns quiet outside a fight and wakes up in one', () => {
  const { game, player, bar } = start('scythe');
  run(game, STACK_BARS.rest.after + 2);
  assert.ok(bar.awake < STACK_BARS.rest.opacity + 0.02, `${bar.awake}`);
  player.lastCombatAt = game.clock;
  run(game, 0.8);
  assert.ok(bar.awake > 0.95, `${bar.awake}`);
});

test('every state can be drawn, also with reduced flashes', (t) => {
  t.after(() => { Comfort.reduceFlashes = false; });
  for (const calm of [false, true]) {
    Comfort.reduceFlashes = calm;
    for (const id of SPECIAL) {
      const { game, state, player } = start(id);
      for (const share of [0, 0.5, 1, 0.5, 1, 0]) {
        SET[id](player, share);
        for (let step = 0; step < 6; step++) {
          run(game, 0.08);
          state.renderHudLayer(recorder(), game.clock);
        }
      }
    }
  }
});

test('the bar turns see-through while someone stands behind it', () => {
  const { game, state, player, bar } = start('scythe');
  SET.scythe(player, 1);
  run(game, 1);
  assert.ok(bar.awake > 0.98);
  const { left, right, top, bottom } = state.camera.visibleBounds();
  const scale = (right - left) / CONFIG.canvas.width;
  const enemy = state.spawner.createEnemy('common', { x: left + state.healthBar.centerX * scale, y: top + (state.healthBar.y - 20) * scale });
  enemy.update = () => {};
  state.enemies = [enemy];
  run(game, 0.8);
  assert.ok(bar.awake < STACK_BARS.behind.opacity + 0.03, `${bar.awake}`);
  enemy.y = (top + bottom) / 2 - 100;
  run(game, 0.8);
  assert.ok(bar.awake > 0.95, `${bar.awake}`);
});
