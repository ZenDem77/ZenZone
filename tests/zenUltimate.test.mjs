import test from 'node:test';
import { TouchMode } from '../systems/TouchMode.js';
import assert from 'node:assert/strict';
import { press, run } from './helpers/headless.mjs';
import { apexRoom, finish, stageRoom } from './helpers/worldEnd.mjs';
import { zenRoom } from './helpers/zenRoom.mjs';
import { FakeAudioContext } from './helpers/fakeAudio.mjs';
import { CONFIG } from '../data/config.js';
import { SOUNDS } from '../data/sounds.js';
import { FLAT } from '../data/worldEnd/flat.js';
import { FLAT_SCORE } from '../data/worldEnd/flatScore.js';
import { INK } from '../data/worldEnd/ink.js';
import { WORLD_END, WORLD_METER, ZEN_ULTIMATE } from '../data/zenUltimate.js';
import { OnlyOneWorld } from '../cinematics/worldEnd/OnlyOneWorld.js';
import { Backstage } from '../cinematics/worldEnd/Backstage.js';
import { InkShow } from '../cinematics/worldEnd/InkShow.js';
import { Score } from '../cinematics/worldEnd/sound/Score.js';
import { OmenArt } from '../render/zen/OmenArt.js';
import { DamageSystem } from '../systems/DamageSystem.js';
import { SnapshotSystem } from '../systems/SnapshotSystem.js';
import { LevelBadge } from '../ui/LevelBadge.js';

const { when, meter, warning, spots, hit, parry } = ZEN_ULTIMATE;
const { beats } = FLAT;
const CLASS_IDS = ['melee', 'ranged', 'summon', 'mage', 'katana'];
const each = (name, check) => [['2D', 'flat'], ['3D', 'solid']].forEach(([label, version]) => test(`${name} (${label})`, () => check(version)));
const near = (value, expected, slack = 0.02) => assert.ok(Math.abs(value - expected) < slack, `${value} instead of ${expected}`);
const until = (game, ready, seconds = 12) => {
  for (let i = 0; i < seconds * 60 && !ready(); i++) game.update();
  assert.ok(ready(), 'never happened');
};
const strength = (boss, player, share) => DamageSystem.calculate(boss, player, 'normal', share) * (player.passive?.damageTaken() ?? 1);

const calm = async (options) => {
  const visit = await apexRoom(options);
  const { boss, game } = visit;
  boss.brain.surgeAt = Infinity;
  boss.brain.restUntil = Infinity;
  boss.brain.greed.watch = () => {};
  until(game, () => game.clock > boss.dormantUntil && boss.state === 'chasing');
  return visit;
};
const provoke = ({ boss }, { left = 0.45, charge = 1 } = {}) => {
  boss.hp = boss.maxHp * left;
  boss.ultimate.charge = charge;
};
const begin = async (options) => {
  const visit = await calm(options);
  provoke(visit, options);
  until(visit.game, () => visit.boss.ultimate.casting);
  return visit;
};
const open = async (options) => {
  const visit = await begin(options);
  until(visit.game, () => visit.state.worldEnd);
  return { ...visit, scene: visit.state.worldEnd };
};
const reach = ({ game, scene }, time) => until(game, () => scene.time >= time - 1e-6, 30);
const fall = (visit, { parried = false } = {}) => {
  const { game, scene } = visit;
  const { decide } = scene.beats;
  if (parried) {
    reach(visit, decide - parry.window + 0.05);
    press(game, 'Space');
  }
  until(game, () => scene.landed, 30);
};

test('on a phone a tap anywhere parries the world, even in the corner that skips other scenes', async () => {
  for (const point of [{ x: 640, y: 300 }, { x: 1260, y: 710 }]) {
    const visit = await open();
    const { game, scene, state } = visit;
    reach(visit, scene.beats.decide - parry.window + 0.05);
    assert.equal(state.touchMode, 'parry');
    game.input.touch.start(1, point);
    game.input.touch.end(1);
    until(game, () => scene.landed, 30);
    TouchMode.on = false;
    assert.equal(scene.parried, true);
  }
});

test('only Zen on Apex has an ultimate, and only he needs its stage', async () => {
  for (const difficulty of [1, 2]) {
    const { boss, state } = zenRoom(difficulty);
    assert.equal(boss.ultimate, null);
    boss.hp = boss.maxHp * 0.1;
    run(state.game, 4);
    assert.ok(state.ultimateScene === null);
    state.map.buildSteps().forEach((step) => step());
    assert.equal(state.loadSteps().length, 0);
  }
  const { state } = zenRoom(3);
  assert.ok(state.loadSteps().length > FLAT.rehearsal.length);
});

test('hits fill his meter, while parries, colored dodges and broken blue attacks drain it', async () => {
  const { game, state, boss, player } = await calm();
  const { ultimate } = boss;
  player.immortal = true;
  DamageSystem.deal(boss, player, { attackType: 'normal', clock: game.clock, world: state });
  near(ultimate.charge, 1 / meter.hits / (player.passive ? 1 / player.passive.damageTaken() : 1));
  ultimate.charge = 1;
  game.update();
  const drained = (change) => {
    const before = ultimate.charge;
    change();
    game.update();
    return (before - ultimate.charge) * meter.hits;
  };
  near(drained(() => { player.counters.defends++; }), meter.parry);
  near(drained(() => { player.counters.dodges.red++; }), meter.dodge);
  near(drained(() => { player.counters.dodges.gold++; }), meter.dodge);
  near(drained(() => { player.counters.dodges.normal++; }), 0);
  near(drained(() => { boss.surgesBroken++; }), meter.surge);
  ultimate.charge = 0.05;
  drained(() => { player.counters.defends++; });
  assert.equal(ultimate.charge, 0);
});

test('he casts it below half HP with a full meter, and at a quarter HP either way', async () => {
  for (const [left, charge, casts] of [[0.6, 1, false], [0.45, 0.9, false], [0.45, 1, true], [when.last - 0.01, 0, true]]) {
    const visit = await calm();
    provoke(visit, { left, charge });
    run(visit.game, 1);
    assert.equal(visit.boss.ultimate.casting, casts, `${left} HP with ${charge} charge`);
  }
});

test('he waits while you are stunned or held, and while something of his is still flying', async () => {
  const visit = await calm();
  const { game, state, boss, player } = visit;
  player.staggeredUntil = game.clock + 1;
  provoke(visit);
  run(game, 0.9);
  assert.equal(boss.ultimate.casting, false);
  until(game, () => boss.ultimate.casting, 1);

  const other = await calm();
  other.state.projectiles.push({ owner: other.boss, hits: 'player', alive: true, x: 0, y: 0, update() {}, render() {} });
  provoke(other);
  run(other.game, 1);
  assert.equal(other.boss.ultimate.casting, false);
  other.state.projectiles = [];
  until(other.game, () => other.boss.ultimate.casting, 1);
  assert.equal(state.cinematic, false);
});

test('he cannot be beaten before he has used it', async () => {
  const visit = await calm();
  const { game, state, boss, player } = visit;
  boss.hp = boss.maxHp * 0.3;
  DamageSystem.deal(player, boss, { flat: boss.maxHp * 2, clock: game.clock, world: state });
  near(boss.hp / boss.maxHp, when.floor, 0.001);
  assert.ok(boss.alive);
  until(game, () => state.worldEnd, 6);
  fall({ ...visit, scene: state.worldEnd });
  DamageSystem.deal(player, boss, { flat: boss.maxHp, clock: game.clock, world: state });
  assert.equal(boss.alive, false);
});

test('he cannot be beaten while his stage is still being built, and uses it as soon as it stands', async () => {
  const visit = await calm();
  const { game, state, boss, player } = visit;
  const { score } = state.backstage.set;
  state.backstage.set.score = null;
  try {
    for (let hit = 0; hit < 3; hit++) DamageSystem.deal(player, boss, { flat: boss.maxHp * 2, clock: game.clock, world: state });
    near(boss.hp / boss.maxHp, when.floor, 0.001);
    player.guard(game.clock, 60);
    run(game, 3);
    assert.equal(boss.ultimate.casting, false);
    assert.ok(boss.alive);
  } finally {
    state.backstage.set.score = score;
  }
  until(game, () => state.worldEnd, 12);
});

test('a soundtrack that never gets ready only costs him the sound, not his ultimate', async () => {
  const visit = await calm();
  const { game, state, boss, player } = visit;
  const { score } = state.backstage.set;
  state.backstage.set.score = null;
  player.guard(game.clock, 60);
  try {
    boss.hp = boss.maxHp * when.floor;
    until(game, () => state.worldEnd, when.patience + 16);
    assert.ok(state.backstage.set.score);
  } finally {
    state.backstage.set.score = score;
  }
});

test('without its stage he can still be beaten, and never tries it', async () => {
  const { game, state, boss, player } = zenRoom(3);
  run(game, 2);
  boss.hp = boss.maxHp * 0.2;
  run(game, 3);
  assert.equal(boss.ultimate.casting, false);
  DamageSystem.deal(player, boss, { flat: boss.maxHp, clock: game.clock, world: state });
  assert.equal(boss.alive, false);
});

test('the warning lasts two seconds, nothing can stop him, and you are free to move', async () => {
  const { game, state, boss, player } = await begin();
  const started = game.clock;
  const from = player.x;
  boss.applyStagger(game.clock, 3);
  boss.applyKnockback({ x: 1, y: 0 }, { distance: 200, duration: 0.2, easePower: 3 });
  game.input.keysDown.add('KeyA');
  run(game, warning.duration - 0.2);
  assert.equal(boss.ultimate.casting, true);
  assert.equal(state.projectiles.length, 0);
  assert.ok(player.x < from - 100, 'the player could not move');
  near(boss.x, spots.zen.x, 1);
  near(boss.y, spots.zen.y, 1);
  until(game, () => state.worldEnd, 1);
  near(game.clock - started, warning.duration, 0.05);
});

test('your own ultimate can answer the warning, and his waits for it to end', async () => {
  const { game, state, boss, player } = await begin();
  player.ultimate.charge = 1;
  player.ultimate.readyAt = -Infinity;
  const { hp } = boss;
  press(game, 'KeyQ');
  until(game, () => state.ultimateScene, 1);
  assert.ok(state.worldEnd === null);
  until(game, () => state.worldEnd, 10);
  assert.ok(boss.hp < hp);
});

each('the fight stands still during the scene, and no key skips it', async (version) => {
  const visit = await open({ version });
  const { game, state, scene, player } = visit;
  const { clock } = game;
  const { hp } = player;
  for (const key of ['Enter', 'Space', 'KeyE', 'Mouse0', 'KeyQ']) press(game, key);
  run(game, 3);
  assert.equal(game.clock, clock);
  assert.equal(player.hp, hp);
  near(scene.time, 3, 0.05);
  assert.equal(scene.pressedAt, null);
  assert.equal(state.worldEnd, scene);
});

each('a press as the ring closes parries, and an early one wastes the try', async (version) => {
  const early = await open({ version });
  const { hush, decide } = early.scene.beats;
  reach(early, hush + 0.1);
  press(early.game, 'Space');
  early.game.update();
  assert.notEqual(early.scene.pressedAt, null);
  reach(early, decide - 0.1);
  press(early.game, 'Space');
  reach(early, decide + 0.1);
  assert.equal(early.scene.result, 'hit');

  const good = await open({ version });
  reach(good, decide - parry.window + 0.03);
  press(good.game, 'Space');
  good.game.update();
  assert.equal(good.scene.result, 'parry');
});

each('it hits five times as hard as a normal hit, or twice as hard when parried', async (version) => {
  for (const classId of CLASS_IDS) {
    for (const [parried, share] of [[false, 5], [true, 2]]) {
      const visit = await open({ version, classId });
      const { player, boss, scene } = visit;
      const full = strength(boss, player, share);
      const { hp } = player;
      fall(visit, { parried });
      near(scene.damage / Math.min(full, hp - 1), 1, 0.001);
      near(hp - player.hp, scene.damage, 1);
    }
  }
});

each('above half HP it leaves you at 1, below half it can end you, and a parry never does', async (version) => {
  const drop = async (left, parried) => {
    const visit = await open({ version, classId: 'ranged' });
    visit.player.hp = visit.player.maxHp * left;
    fall(visit, { parried });
    return visit;
  };
  const high = await drop(0.6, false);
  assert.equal(high.player.hp, 1);
  assert.equal(high.state.dying, null);
  const held = await drop(0.1, true);
  assert.equal(held.player.hp, 1);
  const low = await drop(0.4, false);
  assert.equal(low.player.alive, false);
  assert.notEqual(low.state.dying, null);
  assert.ok(low.state.ultimateScene === null);
  low.game.render();
  run(low.game, 1);
  low.game.render();
});

each('a deadly ultimate leads to the defeat screen like any other death', async (version) => {
  const visit = await open({ version });
  const { game, state, player } = visit;
  player.hp = player.maxHp * 0.3;
  fall(visit);
  assert.notEqual(state.dying, null);
  until(game, () => game.currentState !== state, 15);
});

test('a shield raised during the warning softens the blow', async () => {
  const visit = await open();
  const { player, boss, scene } = visit;
  const full = strength(boss, player, hit.share);
  player.pathSkill.absorb = (amount) => amount / 2;
  fall(visit);
  near(scene.damage / full, 0.5, 0.001);
});

each('you land where the worlds met, on a floor that stays cracked, and it only happens once', async (version) => {
  const visit = await open({ version });
  const { game, state, boss, player } = visit;
  Object.assign(player, { x: 200, y: 200 });
  state.projectiles.push({ owner: player });
  boss.hazards.push({ landed: true });
  fall(visit);
  assert.deepEqual([state.projectiles, boss.hazards], [[], []]);
  assert.deepEqual([player.x, player.y], [spots.player.x, spots.player.y]);
  assert.deepEqual([boss.x, boss.y], [spots.zen.x, spots.zen.y]);
  assert.equal(player.captor, null);
  assert.ok(state.floor);
  assert.equal(state.worldEnd.covers, false);
  until(game, () => !state.ultimateScene, 2);
  const freed = boss.time;
  until(game, () => boss.state !== 'recovery', 4);
  near(boss.time - freed, hit.opening, 0.1);
  boss.brain.restUntil = Infinity;
  boss.ultimate.charge = 1;
  player.hp = player.maxHp;
  run(game, 5);
  game.render();
  assert.equal(boss.ultimate.casting, false);
  assert.ok(state.floor.baked);
});

each('a parry leaves Zen stunned for three seconds and counts as one of yours', async (version) => {
  const visit = await open({ version });
  const { game, state, boss, player } = visit;
  const { defends } = player.counters;
  fall(visit, { parried: true });
  assert.equal(boss.state, 'staggered');
  assert.equal(player.counters.defends, defends + 1);
  until(game, () => !state.ultimateScene, 2);
  const freed = boss.time;
  until(game, () => boss.state !== 'staggered', 5);
  near(boss.time - freed, 3, 0.1);
});

each('Escape pauses the scene, and it carries on from the same moment', async (version) => {
  const visit = await open({ version });
  const { game, state, scene } = visit;
  reach(visit, 2);
  press(game, 'Escape');
  game.update();
  assert.equal(state.paused, true);
  assert.equal(scene.halted, true);
  const { time } = scene;
  game.render();
  run(game, 2);
  assert.equal(scene.time, time);
  press(game, 'Escape');
  run(game, 0.5);
  assert.equal(state.paused, false);
  near(scene.time - time, 0.5, 0.05);
});

each('a save keeps his meter, and a used one brings the cracked floor back', async (version) => {
  const { state, boss, player, game } = await calm({ version });
  boss.ultimate.charge = 0.6;
  const saved = SnapshotSystem.captureBoss(boss);
  assert.deepEqual(saved.ultimate, { charge: 0.6, used: false });
  boss.ultimate.charge = 0;
  SnapshotSystem.restoreBoss(boss, JSON.parse(JSON.stringify(saved)));
  assert.equal(boss.ultimate.charge, 0.6);
  for (const broken of [undefined, null, { charge: 'x', used: 'yes' }, { charge: 7 }]) {
    SnapshotSystem.restoreBoss(boss, { ...saved, ultimate: broken });
    assert.ok(boss.ultimate.charge >= 0 && boss.ultimate.charge <= 1);
    assert.equal(boss.ultimate.used, false);
  }
  const used = { area: 'bossRoom', player: SnapshotSystem.capturePlayer(player, game.clock, player), boss: { ...saved, ultimate: { charge: 0, used: true } } };
  game.changeState('BossRoom', { player, snapshot: used });
  assert.equal(state.floor, null);
  state.loadSteps().forEach((step) => step());
  assert.ok(state.floor);
  game.render();
  game.changeState('BossRoom', { player });
  assert.equal(state.floor, null);
});

test('every moment of the scene can be drawn, for both classes, endings and all corners of the room', async () => {
  const corners = [[60, 60], [1220, 640], [640, 360], [70, 640]];
  for (const [index, [x, y]] of corners.entries()) {
    const { state, boss, player, game } = await calm({ classId: CLASS_IDS[index % 2] });
    Object.assign(player, { x, y });
    const scene = new OnlyOneWorld(state, state.backstage.set.assets, boss.ultimate);
    const parried = index > 1;
    for (let time = 0; time < beats.land; time += 0.07) {
      if (time >= beats.decide) scene.result = parried ? 'parry' : 'hit';
      scene.pressedAt = time > beats.hush + 0.2 && !parried ? beats.hush + 0.2 : null;
      scene.render(game.ctx, time);
    }
    for (let time = beats.land; time < beats.end; time += 0.1) {
      scene.time = time;
      scene.floor.age = time - beats.land;
      scene.renderScreen(game.ctx);
      scene.floor.render(game.ctx);
    }
  }
});

test('no second of the scene holds more than three flashes', () => {
  const starts = [];
  let at = beats.decide;
  let bright = false;
  for (const frame of FLAT.ink) {
    const pale = InkShow.tones(frame, INK.colors).paper === INK.colors.pale;
    if (pale && !bright) starts.push(at);
    bright = pale;
    at += frame.hold;
  }
  near(at, beats.light, 0.001);
  starts.push(beats.light, beats.land);
  assert.equal(starts.length, 4);
  starts.forEach((from) => assert.ok(starts.filter((other) => other >= from && other < from + 1).length <= 3, `flashes at ${starts}`));
});

test('Zen never covers you with his thumbs while he holds the room', async () => {
  const { state, boss, player } = await calm();
  for (let x = 40; x <= 1240; x += 60) {
    for (let y = 40; y <= 680; y += 40) {
      Object.assign(player, { x, y });
      const scene = Object.create(OnlyOneWorld.prototype, {});
      Object.assign(scene, { state, beats });
      scene.placeHero({ x, y });
      const { x: left, y: top } = scene.spot;
      const thumbs = scene.grip + 79;
      assert.ok(Math.abs(left) < 180 || Math.abs(top - thumbs) > 65, `covered at ${x}, ${y}`);
    }
  }
  assert.ok(boss.alive);
});

test('his meter sits inside the space that labels keep clear', () => {
  const [bar] = CONFIG.hud.zones;
  assert.ok(WORLD_METER.y + WORLD_METER.radius < bar.bottom);
  assert.ok(CONFIG.canvas.width / 2 - WORLD_METER.reach > bar.left);
});

test('the level badge fades together with the rest of the screen', () => {
  const seen = [];
  const note = () => seen.push(ctx.globalAlpha);
  const ctx = { globalAlpha: 0.2, save() {}, restore() {}, beginPath() {}, roundRect() {}, fill: note, stroke: note, fillText: note };
  new LevelBadge().render(ctx, 90, 100, 20);
  assert.equal(seen.length, 3);
  assert.ok(seen.every((alpha) => alpha <= 0.2), `drawn at ${seen}`);
});

test('the sound only uses recipes the game has, and the parts meet at the parry', () => {
  for (const { layers, seconds } of Object.values(FLAT_SCORE)) {
    layers.filter(({ kind }) => kind === 'game').forEach(({ name }) => assert.ok(SOUNDS[name], name));
    assert.ok(seconds > 0);
  }
  assert.equal(FLAT_SCORE.before.seconds, beats.decide);
});

each('the loading screen also practices his warning, so the first frame of it never stutters', async (version) => {
  const { state } = stageRoom(version);
  const { line, render } = OmenArt;
  const shown = [];
  OmenArt.render = (ctx, spot, share, time) => { shown.push(share); render(ctx, spot, share, time); };
  OmenArt.line = (...drawn) => { shown.push('line'); line(...drawn); };
  try {
    state.backstage.steps(state);
    await finish(state.backstage, state);
  } finally {
    Object.assign(OmenArt, { line, render });
  }
  assert.ok(state.backstage.ready);
  assert.ok(shown.includes('line'));
  WORLD_END.omens.forEach((share) => assert.ok(shown.includes(share)));
});

each('the stage is only built once', async (version) => {
  const { state } = await apexRoom({ version });
  assert.ok(state.backstage instanceof Backstage);
  assert.equal(state.backstage.set.version, version);
  assert.equal(state.backstage.steps(state).length, 0);
});

each('the scene follows the clock of its soundtrack', async (version) => {
  for (const pace of [0.98, 1.03, (frame) => (frame === 90 ? 24 : 1)]) {
    const { game, state, boss } = await apexRoom({ version });
    const { set } = state.backstage;
    const { score } = set;
    game.audio.connect(new FakeAudioContext());
    const { context } = game.audio;
    set.score = new Score({ [version]: Object.fromEntries(['before', 'hit', 'parry'].map((part) => [part, { duration: 30 }])) });
    try {
      state.startWorldEnd(boss.ultimate);
      const { worldEnd: scene } = state;
      const from = context.currentTime;
      for (let frame = 0; frame < 240; frame++) {
        scene.update(1 / 60);
        if (frame > 0) context.currentTime += (typeof pace === 'number' ? pace : pace(frame)) / 60;
        if (frame > 100) near(scene.time, context.currentTime - from, 0.05);
      }
      assert.equal(scene.sound.playing.part, 'before');
    } finally {
      set.score = score;
    }
  }
});

test('his ultimate starts silently if its soundtrack is still missing when the warning ends', async () => {
  const { state, boss } = await apexRoom();
  const { set } = state.backstage;
  const { score } = set;
  set.score = null;
  try {
    state.startWorldEnd(boss.ultimate);
    assert.ok(state.worldEnd);
  } finally {
    set.score = score;
  }
});
