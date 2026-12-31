import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { newRun, storage } from './helpers/headless.mjs';
import { change, pauseSettings } from './helpers/settings.mjs';
import { CONFIG } from '../data/config.js';
import { FRAME_RATE } from '../data/frameRate.js';
import { FrameMeter } from '../systems/FrameMeter.js';
import { FrameRate } from '../systems/FrameRate.js';
import { PathfindingSystem } from '../systems/PathfindingSystem.js';
import { SaveSystem } from '../systems/SaveSystem.js';
import { Smoothness } from '../systems/Smoothness.js';
import { StepClock } from '../systems/StepClock.js';
import { SeededRandom } from '../render/SeededRandom.js';

beforeEach(() => {
  FrameRate.reset();
  Smoothness.reset();
});

const play = (game, { screen, seconds, mode, shake = 0, seen = () => {} }) => {
  const random = new SeededRandom(5);
  FrameRate.apply({ frameRate: mode });
  FrameRate.refresh = screen;
  const { render, update } = game;
  let drawn = 0;
  let updates = 0;
  game.render = () => { drawn++; render.call(game); seen(game); };
  game.update = () => { updates++; update.call(game); };
  game.running = true;
  game.lastFrameTime = 10;
  game.steps.waiting = 0;
  const from = game.clock;
  for (let frame = 1; frame <= screen * seconds; frame++) game.frame((10 + frame / screen + random.range(-shake, shake)) * 1000);
  Object.assign(game, { render, update, running: false });
  return { rate: drawn / seconds, updates: updates / seconds, clock: game.clock - from };
};

test('every choice stays at or below its limit on every common screen', () => {
  const game = newRun();
  for (const screen of [60, 75, 90, 120, 144, 165, 240]) {
    for (const mode of ['30', '60', '120', 'unlimited']) {
      const { rate } = play(game, { screen, mode, seconds: 4 });
      const wanted = Math.min(screen, mode === 'unlimited' ? Infinity : Number(mode));
      assert.ok(rate <= wanted * 1.02 && rate >= wanted * 0.93, `${mode} on ${screen}: ${rate}`);
    }
  }
});

test('the game runs equally fast at every frame rate', () => {
  for (const [screen, mode] of [[60, '30'], [60, '60'], [144, '60'], [120, '120'], [240, 'unlimited']]) {
    const { updates, clock } = play(newRun(), { screen, mode, seconds: 5, shake: 0.0004 });
    assert.ok(Math.abs(updates - 60) <= 0.4, `${mode} on ${screen}: ${updates}`);
    assert.ok(Math.abs(clock - 5) <= 0.04, `${mode} on ${screen}: ${clock}`);
  }
});

test('the same fight ends in exactly the same place at 30, 60, 120 and unlimited', () => {
  const chance = Math.random;
  const places = [[60, '30'], [60, '60'], [120, '120'], [240, 'unlimited']].map(([screen, mode]) => {
    const random = new SeededRandom(3);
    const game = newRun();
    const state = game.currentState;
    const { player } = state;
    Math.random = () => random.next();
    try {
      state.enemies = [];
      const enemy = state.spawner.createEnemy('elite', { x: player.x + 260, y: player.y + 40 });
      Object.assign(enemy, { state: 'chasing', hp: 1e9, maxHp: 1e9 });
      state.enemies.push(enemy);
      const tick = state.update.bind(state);
      let left = 240;
      const drawn = game.render;
      game.render = () => { const own = Math.random; Math.random = chance; drawn.call(game); Math.random = own; };
      state.update = (dt) => { if (left-- > 0) tick(dt); };
      game.input.keysDown.add('KeyD');
      play(game, { screen, mode, seconds: 4.4 });
      return { x: player.x, y: player.y, hp: player.hp, enemyX: enemy.x, enemyY: enemy.y, state: enemy.state };
    } finally {
      Math.random = chance;
    }
  });
  places.slice(1).forEach((place) => assert.deepEqual(place, places[0]));
});

test('frames between two updates show positions in between and leave the real ones alone', () => {
  const game = newRun();
  const { player } = game.currentState;
  game.input.keysDown.add('KeyD');
  const shown = [];
  const real = [];
  const { update } = game;
  game.update = () => { update.call(game); real.push(player.x); };
  play(game, { screen: 240, mode: 'unlimited', seconds: 0.5, seen: () => shown.push(player.x) });
  const steps = shown.slice(20).map((x, index, list) => x - (list[index - 1] ?? x)).slice(1);
  assert.ok(steps.every((step) => step >= 0 && step < 1.5), `${Math.max(...steps)}`);
  assert.ok(new Set(shown).size > real.length * 2);
  assert.ok(real.includes(player.x));
});

test('a leap is never drawn halfway', () => {
  const game = newRun();
  const state = game.currentState;
  game.glide.remember(state);
  const from = state.player.x;
  state.player.x += 400;
  game.glide.show(state, 0.5, () => assert.equal(state.player.x, from + 400));
  state.player.x = from + 10;
  game.glide.show(state, 0.5, () => assert.equal(state.player.x, from + 5));
  assert.equal(state.player.x, from + 10);
  assert.throws(() => game.glide.show(state, 0.5, () => { throw new Error('broken'); }), /broken/);
  assert.equal(state.player.x, from + 10);
});

test('uneven timestamps still give one update per frame, and no time is lost', () => {
  const steps = new StepClock(1 / 60, 0.25);
  const random = new SeededRandom(9);
  let last = 0;
  let taken = 0;
  let odd = 0;
  for (let frame = 1; frame <= 3600; frame++) {
    const now = frame / 59.94 + random.range(-0.0004, 0.0004);
    steps.add(now - last);
    last = now;
    let count = 0;
    while (steps.take()) count++;
    taken += count;
    if (count !== 1) odd++;
  }
  assert.ok(odd <= 10, `${odd}`);
  assert.ok(Math.abs(taken - last * 60) <= 1.5, `${taken} of ${last * 60}`);
});

test('an unfocused window draws less', () => {
  const game = newRun();
  game.focused = false;
  assert.ok(play(game, { screen: 60, mode: '60', seconds: 2 }).rate <= FRAME_RATE.idle + 1);
});

test('Auto goes to 120 on a fast computer, never on a phone, and returns to 60 once it struggles', () => {
  const feed = (rate, seconds, work, device = {}) => { for (let time = 0; time < seconds; time += 1 / rate) FrameRate.judge(1 / rate, work, device); };
  FrameRate.refresh = 240;
  feed(60, 40, 0.002, { phone: true });
  assert.equal(FrameRate.target, 60);
  feed(60, 40, 0.012);
  assert.equal(FrameRate.target, 60);
  feed(60, 14, 0.002);
  assert.equal(FrameRate.target, 120);
  feed(80, 10, 0.009);
  assert.equal(FrameRate.target, 60);
  feed(60, 300, 0.002);
  assert.equal(FrameRate.target, 60);
});

test('Auto settles on a steady 30 only after the effects could not help, and tries 60 again once', () => {
  const feed = (rate, seconds, device) => { for (let time = 0; time < seconds; time += 1 / rate) FrameRate.judge(1 / rate, 0.01, device); };
  feed(38, 20, { spent: false });
  assert.equal(FrameRate.target, 60);
  feed(38, 5.8, { spent: true });
  assert.equal(FrameRate.target, 30);
  feed(30, 100, { spent: true });
  assert.equal(FrameRate.target, 30);
  feed(30, 22, { spent: true });
  assert.equal(FrameRate.target, 60);
  feed(38, 8, { spent: true });
  feed(30, 400, { spent: true });
  assert.equal(FrameRate.target, 30);
});

test('a 30 limit does not lower the effects', () => {
  for (let time = 0; time < 30; time += 1 / 30) Smoothness.watch(1 / 30, 30);
  assert.equal(Smoothness.level, 0);
  for (let time = 0; time < 4.5; time += 1 / 20) Smoothness.watch(1 / 20, 30);
  assert.equal(Smoothness.level, 1);
});

test('the frame rate and the FPS display are saved, and broken values fall back', () => {
  const game = newRun();
  const panel = pauseSettings(game);
  change(game, panel, 'frameRate', '30');
  assert.equal(FrameRate.target, 30);
  assert.equal(SaveSystem.loadSettings().frameRate, '30');
  change(game, panel, 'frameRate', 'unlimited');
  assert.equal(FrameRate.target, Infinity);
  change(game, panel, 'frameReadout');
  assert.equal(SaveSystem.loadSettings().frameReadout, true);
  change(game, panel, 'frameReadout');
  storage.set(CONFIG.save.settingsKey, JSON.stringify({ volume: 1, muted: false, frameRate: '999', frameRateAdvice: 7, frameReadout: 'yes' }));
  const { frameRate, frameRateAdvice, frameReadout } = SaveSystem.loadSettings();
  assert.deepEqual({ frameRate, frameRateAdvice, frameReadout }, { frameRate: 'auto', frameRateAdvice: 60, frameReadout: false });
});

test('the meter counts long frames and the slowest 1%', () => {
  const meter = new FrameMeter();
  assert.equal(meter.summary(), null);
  for (let frame = 0; frame < 594; frame++) meter.note(1 / 60, 0.004, 60);
  for (let frame = 0; frame < 6; frame++) meter.note(0.1, 0.09, 60);
  const { average, low, spikes, worstMs } = meter.summary();
  assert.ok(average > 55 && average < 60);
  assert.ok(Math.abs(low - 10) < 0.01);
  assert.equal(spikes, 6);
  assert.ok(Math.abs(worstMs - 100) < 1e-6);
});

test('the quick sight check agrees with checking every rock', () => {
  const game = newRun();
  game.run.difficulty = 3;
  game.changeState('Map', { resume: true, rescale: true, player: game.run.player });
  const { map } = game.currentState;
  const paths = new PathfindingSystem(map.forOutsiders);
  const { obstacles } = paths.map;
  const random = new SeededRandom(11);
  let blocked = 0;
  for (let round = 0; round < 6000; round++) {
    const from = { x: random.range(0, map.width), y: random.range(0, map.height) };
    const to = { x: from.x + random.range(-700, 700), y: from.y + random.range(-700, 700) };
    const pad = random.range(0, 60);
    const clear = !obstacles.some((rect) => paths.segmentHitsRect(from, to, rect, pad));
    assert.equal(paths.clearPath(from, to, pad), clear);
    if (!clear) blocked++;
  }
  assert.ok(blocked > 500);
});

test('the paused world is painted a few times per second instead of on every frame', () => {
  const game = newRun();
  const state = game.currentState;
  state.pause();
  let painted = 0;
  const { renderScene } = state;
  state.renderScene = (...given) => { painted++; renderScene.apply(state, given); };
  FrameRate.ticks = 1;
  for (let frame = 0; frame < 60; frame++) { game.update(); game.render(); }
  assert.ok(painted <= Math.ceil(60 / FRAME_RATE.still) + 1, `${painted}`);
  state.paused = false;
  painted = 0;
  for (let frame = 0; frame < 5; frame++) game.render();
  assert.equal(painted, 5);
});

test('a new pause never shows the picture of the pause before', () => {
  const game = newRun();
  const state = game.currentState;
  let painted = 0;
  const { renderScene } = state;
  state.renderScene = (...given) => { painted++; renderScene.apply(state, given); };
  FrameRate.ticks = 0;
  for (let round = 1; round <= 3; round++) {
    state.pause();
    game.render();
    game.render();
    assert.equal(painted, round);
    state.paused = false;
  }
  state.exit();
  assert.equal(state.stillWorld.picture, null, 'and leaving frees it');
});

test('Auto at its highest keeps an even beat on every screen', () => {
  const [, , most] = FRAME_RATE.auto.rates;
  const wanted = { 60: 60, 90: 90, 120: 120, 120.3: 120.3, 144: 72, 165: 82.5, 180: 90, 240: 120 };
  for (const [screen, rate] of Object.entries(wanted)) {
    FrameRate.apply({ frameRate: 'auto', frameRateAdvice: most });
    FrameRate.refresh = Number(screen);
    assert.ok(Math.abs(FrameRate.target - rate) < 0.01, `${screen}: ${FrameRate.target}`);
    const draws = [];
    for (let frame = 0; frame < 400; frame++) {
      const now = 10 + frame / screen;
      if (!FrameRate.ready(now)) continue;
      FrameRate.drew(now);
      draws.push(now);
    }
    const gaps = draws.slice(2).map((now, index) => now - draws[index + 1]);
    assert.ok(Math.max(...gaps) - Math.min(...gaps) < 1e-6, `${screen} is uneven`);
  }
});
