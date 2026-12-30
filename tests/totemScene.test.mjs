import test from 'node:test';
import assert from 'node:assert/strict';
import { run } from './helpers/headless.mjs';
import { onMap, until } from './helpers/adventure.mjs';
import { recorder } from './helpers/recorder.mjs';
import { zenRoom } from './helpers/zenRoom.mjs';
import { TOTEM, TOTEM_BREAK } from '../data/items.js';
import { TOTEM_SCENE } from '../data/totemScene.js';
import { TotemScene } from '../cinematics/TotemScene.js';
import { Comfort } from '../systems/Comfort.js';
import { DamageSystem } from '../systems/DamageSystem.js';

const TICK = 1 / 60;

const strike = ({ game, state, player }) => {
  Object.assign(player, { guardUntil: -Infinity, invincibleUntil: -Infinity });
  DamageSystem.deal(null, player, { clock: game.clock, flat: 1e9, world: state });
};

const saved = (make = () => onMap(3, 80)) => {
  const setup = make();
  const { game, state, player } = setup;
  player.inventory.remove(TOTEM.id, player.inventory.count(TOTEM.id));
  player.inventory.add(TOTEM.id, 2);
  setup.played = [];
  const real = state.sound.bind(state);
  state.sound = (name, options) => {
    setup.played.push(name);
    return real(name, options);
  };
  strike(setup);
  run(game, TICK);
  return setup;
};

test('a Totem that breaks stops the game for a scene of about two seconds, then the fight goes on', () => {
  const setup = saved();
  const { game, state, player, played } = setup;
  assert.ok(state.storyScene instanceof TotemScene);
  assert.ok(TOTEM_SCENE.duration >= 1.8 && TOTEM_SCENE.duration <= 2.2);
  const { clock } = game;
  let frames = 0;
  for (; state.storyScene && frames < 300; frames++) {
    assert.equal(game.clock, clock);
    run(game, TICK);
    state.render(recorder());
  }
  assert.ok(Math.abs(frames * TICK - TOTEM_SCENE.duration) < 0.06, `${frames}`);
  run(game, 0.2);
  assert.ok(game.clock > clock);
  assert.equal(player.hp, player.maxHp * TOTEM_BREAK.share);
  assert.ok(player.guardUntil - clock >= TOTEM_BREAK.guard);
  assert.deepEqual(played.filter((name) => name.startsWith('totem') || name === 'heartbeat'), ['heartbeat', 'totemWake', 'totemRise', 'totemCrack', 'totemBurst', 'totemReturn']);
});

test('it cannot be skipped by a late parry, and held keys and fingers keep working after it', () => {
  const { game, state } = saved();
  game.input.keysDown.add('KeyD');
  const { interruptions } = game.input;
  run(game, 0.6);
  game.input.pressed.push({ code: 'Space', time: game.clock });
  run(game, TICK * 2);
  assert.ok(state.storyScene);
  assert.equal(state.touchMode, 'play');
  assert.ok(until(game, () => !state.storyScene, 3));
  run(game, 0.1);
  assert.ok(game.input.keysDown.has('KeyD'));
  assert.equal(game.input.interruptions, interruptions);
});

test('enemies nearby are thrown back when the fight goes on', () => {
  let enemy = null;
  const { game, state } = saved(() => {
    const setup = onMap(3, 80);
    const { state: world, player } = setup;
    enemy = world.spawner.createEnemy('elite', { x: player.x + 90, y: player.y });
    Object.assign(enemy, { hp: 1e9, maxHp: 1e9 });
    world.enemies = [enemy];
    return setup;
  });
  assert.equal(enemy.knockback, null);
  until(game, () => !state.storyScene, 3);
  assert.ok(enemy.knockback);
});

test('it waits for a scene that already plays, and works in the fight with Zen', () => {
  const setup = zenRoom(3);
  const { game, state, player } = setup;
  player.inventory.add(TOTEM.id, 1);
  let left = 0.5;
  state.ultimateScene = { finished: false, update(dt) { left -= dt; this.finished = left <= 0; }, renderUnder() {}, renderOver() {}, renderScreen() {}, hidesPlayer: () => false, playerLift: () => 0, hudAlpha: () => 1 };
  strike(setup);
  run(game, 0.2);
  assert.equal(state.storyScene, null);
  run(game, 0.5);
  assert.ok(state.storyScene instanceof TotemScene);
  assert.ok(until(game, () => !state.storyScene, 3));
  assert.ok(player.alive);
});

test('the picture grows out of the player, breaks once, and flashes less with Reduced Flashes', () => {
  const { game, state } = saved();
  const scene = state.storyScene;
  const sizes = [];
  const flashes = [];
  while (state.storyScene) {
    sizes.push(scene.radius);
    flashes.push(scene.flash);
    run(game, TICK);
  }
  assert.ok(sizes[0] < 30 && Math.max(...sizes) > 110);
  assert.equal(flashes.filter((value, index) => value > 0 && !flashes[index - 1]).length, 1);
  const calm = saved();
  Comfort.reduceFlashes = true;
  const quiet = [];
  const { storyScene } = calm.state;
  while (calm.state.storyScene) {
    quiet.push(storyScene.flash);
    run(calm.game, TICK);
  }
  Comfort.reduceFlashes = false;
  assert.ok(Math.max(...quiet) < Math.max(...flashes) * 0.3);
});
