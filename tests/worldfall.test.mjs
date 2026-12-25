import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { run } from './helpers/headless.mjs';
import { apexRoom, finish, stageRoom } from './helpers/worldEnd.mjs';
import { CLASSES } from '../data/classes.js';
import { CLASS_LOOKS } from '../data/classLooks.js';
import { SOUNDS } from '../data/sounds.js';
import { END_OF_WORLD } from '../data/worldEnd/endOfWorld.js';
import { FALL_SHOT } from '../data/worldEnd/fallShot.js';
import { FLAT } from '../data/worldEnd/flat.js';
import { FLAT_SCORE } from '../data/worldEnd/flatScore.js';
import { GAP_SHOT } from '../data/worldEnd/gapShot.js';
import { INK } from '../data/worldEnd/ink.js';
import { SOLID } from '../data/worldEnd/solid.js';
import { SOLID_SCORE } from '../data/worldEnd/solidScore.js';
import { ZEN_ULTIMATE } from '../data/zenUltimate.js';
import { Hero } from '../cinematics/worldEnd/Hero.js';
import { InkShow } from '../cinematics/worldEnd/InkShow.js';
import { OnlyOneWorld } from '../cinematics/worldEnd/OnlyOneWorld.js';
import { Recordings } from '../cinematics/worldEnd/sound/Recordings.js';
import { HeroDrag } from '../cinematics/worldEnd/solid/HeroDrag.js';
import { Worldfall } from '../cinematics/worldEnd/solid/Worldfall.js';
import { LoadingScreen } from '../ui/LoadingScreen.js';

const { beats } = SOLID;
const { zen, player: middle } = ZEN_ULTIMATE.spots;
const PATHS = CLASSES.flatMap(({ id, paths }) => [
  { classId: id, path: [] },
  ...paths.flatMap(({ id: first, next, finals }) => [[first], [first, next.id], ...finals.map((final) => [first, next.id, final.id])].map((path) => ({ classId: id, path }))),
]);
const until = (game, ready, seconds = 12) => {
  for (let i = 0; i < seconds * 60 && !ready(); i++) game.update();
  assert.ok(ready(), 'never happened');
};
const fresh = async (version = 'solid', adjust = () => {}) => {
  const visit = stageRoom(version);
  const { state } = visit;
  adjust(visit);
  state.backstage.steps(state);
  await finish(state.backstage, state);
  return { ...visit, backstage: state.backstage };
};
const cast = (visit) => {
  const { game, state, boss, player } = visit;
  player.immortal = true;
  boss.brain.surgeAt = Infinity;
  boss.brain.restUntil = Infinity;
  boss.brain.greed.watch = () => {};
  boss.hp = boss.maxHp * 0.45;
  boss.ultimate.charge = 1;
  until(game, () => state.worldEnd);
  return state.worldEnd;
};
const card = ({ backstage }) => backstage.set.stage.gl.fake;

test('Apex Zen casts the 3D version, and the 2D one on a device without fast 3D graphics', async () => {
  const strong = await fresh('solid');
  assert.equal(strong.backstage.set.version, 'solid');
  assert.equal(strong.backstage.trouble, null);
  assert.ok(cast(strong) instanceof Worldfall);
  const weak = await fresh('flat');
  assert.equal(weak.backstage.set.version, 'flat');
  assert.ok(weak.backstage.ready);
  assert.ok(cast(weak) instanceof OnlyOneWorld);
});

test('a slow device gets fewer details and a smaller 3D picture first, and the 2D version if that is still slow', async () => {
  const { levels } = SOLID;
  const last = levels.at(-1);
  levels.slice(1).forEach(({ size, shade, grass, limit }, index) => {
    const better = levels[index];
    assert.ok(size <= better.size && shade <= better.shade && grass <= better.grass && limit >= better.limit);
  });
  const seen = new Set();
  const smaller = await fresh('solid', ({ game, state }) => {
    game.timeOf = (action) => {
      action();
      const { level } = state.backstage.set.stage;
      seen.add(level);
      return level === last ? level.limit / 2 : level.limit * 1.5;
    };
  });
  assert.equal(smaller.backstage.set.version, 'solid');
  assert.equal(smaller.backstage.set.stage.level, last);
  assert.equal(smaller.backstage.set.stage.canvas.size, last.size);
  assert.ok(seen.size > 2 && !last.rich);
  assert.ok(smaller.backstage.ready);
  const slow = await fresh('solid', ({ game }) => { game.timeOf = () => last.limit * 1.5; });
  assert.equal(slow.backstage.set.version, 'flat');
  assert.ok(slow.backstage.ready);
});

test('losing the graphics card during the scene calls the cast off, and he casts the 2D version instead', async () => {
  const visit = await fresh();
  const { game, state, boss, player, backstage } = visit;
  cast(visit);
  run(game, 5);
  card(visit).lost = true;
  game.update();
  assert.ok(state.worldEnd === null);
  assert.equal(boss.ultimate.used, false);
  assert.equal(boss.ultimate.casting, false);
  assert.equal(player.captor, null);
  game.render();
  for (let turn = 0; !backstage.ready && turn < 200; turn++) {
    game.update();
    await new Promise((done) => setImmediate(done));
  }
  assert.ok(backstage.ready);
  boss.ultimate.charge = 1;
  until(game, () => state.worldEnd);
  assert.ok(state.worldEnd instanceof OnlyOneWorld);
  until(game, () => boss.ultimate.used, 20);
});

test('losing it after you landed changes nothing in the fight, and the next fight gets the 2D version', async () => {
  const visit = await fresh();
  const { game, state, boss, player, backstage } = visit;
  const scene = cast(visit);
  until(game, () => scene.landed, 30);
  card(visit).lost = true;
  run(game, 3);
  assert.equal(boss.ultimate.used, true);
  assert.ok(state.ultimateScene === null);
  assert.equal(backstage.set.version, 'solid');
  assert.ok(state.floor);
  game.render();
  game.changeState('BossRoom', { player });
  backstage.steps(state);
  await finish(backstage, state);
  assert.equal(backstage.set.version, 'flat');
  assert.ok(backstage.ready);
});

test('every moment can be drawn for every class look, both endings and all corners of the room', async () => {
  const { state, player, boss, game } = await apexRoom({ version: 'solid' });
  const corners = [[60, 60], [1220, 640], [640, 150], [70, 640], [640, 540]];
  assert.ok(PATHS.length >= 14);
  for (const [index, { classId, path }] of PATHS.entries()) {
    const own = CLASSES.find(({ id }) => id === classId);
    const actor = new own.entity(own, 0, 0);
    Object.assign(actor, { difficulty: 3, levelCap: 100, level: 90 });
    actor.setPath(path);
    const [x, y] = corners[index % corners.length];
    Object.assign(actor, { x, y, aimAngle: index, sweepSide: index % 2 ? -1 : 1 });
    state.player = actor;
    const scene = new Worldfall(state, state.backstage.set.assets, boss.ultimate);
    const parried = index % 2 === 0;
    for (let time = index * 0.02; time < beats.land; time += 0.37) {
      if (time >= beats.decide) scene.result = parried ? 'parry' : 'hit';
      scene.pressedAt = time > beats.hush + 0.2 && !parried ? beats.hush + 0.2 : null;
      scene.render(game.ctx, time);
    }
    for (let time = beats.land; time < beats.end; time += 0.3) {
      scene.time = time;
      scene.floor.age = time - beats.land;
      scene.renderScreen(game.ctx);
      scene.floor.render(game.ctx);
      scene.renderLanding(game.ctx, time - beats.land);
    }
  }
  state.player = player;
});

test('a new class look hands the old one back to the graphics card', async () => {
  const visit = await fresh();
  const { stage } = visit.backstage.set;
  const { living } = card(visit);
  const [own] = CLASSES;
  const buffersIn = (path) => {
    const actor = new own.entity(own, 0, 0);
    actor.setPath(path);
    stage.dress(null, new Hero(actor));
    return living.get('Buffer');
  };
  const looks = PATHS.filter(({ classId }) => classId === own.id).map(({ path }) => path);
  const first = looks.map(buffersIn);
  assert.ok(new Set(first).size > 1);
  assert.deepEqual(looks.map(buffersIn), first);
});

test('parts that stick out of the body know how to stand up in 3D', () => {
  for (const [id, { over = [] }] of Object.entries(CLASS_LOOKS)) {
    over.filter(({ stance, edge }) => !stance && !edge).forEach(({ shape, points = [], at: [x, y] = [0, 0] }) => {
      const far = Math.max(0, ...points.map(([px, py]) => Math.hypot(px + x, py + y)));
      assert.ok(far < 1.1, `${id} has a ${shape} that reaches ${far} without a stance`);
    });
  }
});

test('Zen pulls you around himself, never through himself, and you end up facing him', () => {
  for (let x = 40; x <= 1240; x += 50) {
    for (let y = 40; y <= 680; y += 40) {
      const start = Math.hypot(x - zen.x, y - zen.y);
      if (start < 90) continue;
      const drag = new HeroDrag({ x, y, angle: x + y, side: -1 });
      const spot = (time) => {
        const { at: [across, , back] } = drag.at(time);
        return { x: middle.x + across * 26.6667, y: middle.y + back * 26.6667 };
      };
      const least = Math.min(start, Math.hypot(middle.x - zen.x, middle.y - zen.y));
      for (let time = 0; time <= 1.5; time += 0.05) {
        const { x: px, y: py } = spot(time);
        assert.ok(Math.hypot(px - zen.x, py - zen.y) > least - 0.5, `through Zen from ${x}, ${y}`);
      }
      const [from, to] = [spot(0), spot(2)];
      assert.ok(Math.hypot(from.x - x, from.y - y) < 0.1);
      assert.ok(Math.hypot(to.x - middle.x, to.y - middle.y) < 0.1);
      assert.equal(Math.abs(drag.at(2).yaw), 0);
      assert.equal(drag.at(2).side, 1);
    }
  }
});

test('the 3D scene picks up where the fight stops: same turn, same warning, and a HUD that fades', async () => {
  const visit = await apexRoom({ version: 'solid' });
  const { game, state, boss } = visit;
  const scene = cast(visit);
  const angle = boss.angle - Math.PI / 8;
  const { uZenLook: [turn, open], uOmen: [veil, glow] } = scene.meadow.omen.settings(0);
  assert.ok(Math.abs(Math.sin((angle - turn) * 4)) < 1e-6, 'his body jumps');
  assert.equal(open, 0);
  assert.ok(veil > 0.5 && glow > 0.4);
  let drawn = 0;
  state.renderHudLayer = () => { drawn++; };
  scene.time = 0;
  game.render();
  assert.equal(drawn, 1);
  scene.time = SOLID.hudLeave;
  game.render();
  assert.equal(drawn, 1);
  delete state.renderHudLayer;
  scene.time = 0;
  until(game, () => scene.landed, 30);
  run(game, 0.4);
  assert.ok(scene.hudAlpha() > 0.5);
});

test('you land on the ground, not under it', async () => {
  const visit = await apexRoom({ version: 'solid' });
  const scene = cast(visit);
  const { hero } = visit.state.backstage.set.stage;
  const heights = [];
  hero.ready = function ({ at, ...pose }) {
    heights.push(at[1]);
    return Object.getPrototypeOf(this).ready.call(this, { at, ...pose });
  };
  for (const parried of [false, true]) {
    scene.result = parried ? 'parry' : 'hit';
    [21.41, 21.44, 21.49].forEach((time) => scene.render(visit.game.ctx, time));
  }
  delete hero.ready;
  assert.equal(heights.length, 6);
  heights.forEach((height) => assert.ok(height > -0.01, `${height} under the ground`));
});

test('no second of the 3D scene holds more than three flashes', () => {
  const starts = [];
  let at = beats.decide;
  let bright = false;
  for (const frame of SOLID.ink) {
    const pale = InkShow.tones(frame, INK.colors).paper === INK.colors.pale;
    if (pale && !bright) starts.push(at);
    bright = pale;
    at += frame.hold;
  }
  assert.ok(Math.abs(at - beats.touch) < 0.001, `the ink ends at ${at}`);
  const { from, frames } = FALL_SHOT.impact;
  const pale = [from, ...frames.map(({ until }) => until)][frames.findIndex(({ tone }) => tone === 'pale')];
  assert.equal(frames.filter(({ tone }) => tone === 'pale').length, 1);
  assert.equal(pale, FALL_SHOT.strike[0][0], 'the pale frame and the white flash are one flash');
  starts.push(beats.touch, FALL_SHOT.white[0][0], pale);
  assert.equal(starts.length, 5);
  starts.forEach((from) => assert.ok(starts.filter((other) => other >= from && other < from + 1).length <= 3, `flashes at ${starts}`));
  assert.ok(GAP_SHOT.strikes <= 3);
  [beats, FLAT.beats].forEach(({ shake, softShake }) => assert.ok(Math.max(shake.duration, softShake.duration) <= 0.4, 'a long shake makes the cracked floor flicker'));
});

test('the 3D sound only uses recipes the game has, and its parts meet at the parry', () => {
  for (const { layers, seconds } of Object.values(SOLID_SCORE)) {
    layers.filter(({ kind }) => kind === 'game').forEach(({ name }) => assert.ok(SOUNDS[name], name));
    assert.ok(seconds > 0);
  }
  assert.equal(SOLID_SCORE.before.seconds, beats.decide);
});

test('every recording in the soundtracks exists, is credited and is needed', () => {
  const folder = new URL('../assets/audio/worldEnd/', import.meta.url);
  const credits = readFileSync(new URL('CREDITS.md', folder), 'utf8');
  const used = new Set([SOLID_SCORE, FLAT_SCORE].flatMap((score) => Object.values(score)).flatMap(({ layers }) => layers).map(({ clip }) => clip).filter(Boolean));
  Recordings.names.forEach((name) => {
    const file = Recordings.world[name].split('/').at(-1);
    assert.ok(existsSync(new URL(file, folder)), `${file} is missing`);
    assert.ok(credits.includes(`\`${file}\``), `${name} has no credit`);
    assert.ok(used.has(name), `${name} is loaded but never heard`);
  });
  used.forEach((name) => assert.ok(Recordings.names.includes(name), `${name} is never loaded`));
});

test('the end of the world runs from the warning to the exact moment Space counts, without a gap', () => {
  const { clip, seconds } = END_OF_WORLD;
  const { duration } = ZEN_ULTIMATE.warning;
  for (const [score, { hush }] of [[SOLID_SCORE, beats], [FLAT_SCORE, FLAT.beats]]) {
    const [warning, scene] = [score.warning, score.before].map(({ layers }) => layers.find((layer) => layer.clip === clip));
    assert.ok(warning.from >= 0);
    assert.ok(Math.abs(warning.from + duration - scene.from) < 1e-9);
    assert.ok(Math.abs(scene.at + scene.length - hush) < 1e-9);
    assert.ok(Math.abs(scene.from + scene.length - seconds) < 1e-9);
    assert.equal(score.warning.level[0][1], score.before.level[0][1]);
    assert.ok(score.warning.seconds >= duration);
  }
});

test('the warning plays its sound in time, stops with a pause and hands over to the scene', async () => {
  const visit = await fresh('flat');
  const { game, state, boss, player } = visit;
  const heard = [];
  state.backstage.set.score = { player: () => ({ accompany: (part, time) => heard.push([part, time]), stop: () => heard.push('stop'), play() {}, halt() {}, release() {}, drift: () => 0 }) };
  player.immortal = true;
  boss.brain.surgeAt = Infinity;
  boss.brain.restUntil = Infinity;
  boss.brain.greed.watch = () => {};
  boss.hp = boss.maxHp * 0.45;
  boss.ultimate.charge = 1;
  until(game, () => boss.ultimate.casting);
  run(game, 0.5);
  assert.equal(heard.at(-1)[0], 'warning');
  assert.ok(Math.abs(heard.at(-1)[1] - boss.scriptTime) < 1e-9);
  state.pause();
  assert.equal(heard.at(-1), 'stop');
  state.paused = false;
  run(game, 0.2);
  assert.equal(heard.at(-1)[0], 'warning');
  until(game, () => state.worldEnd);
  assert.equal(heard.at(-1), 'stop');
});

test('the world goes silent just before the boom and just before you hit the ground', () => {
  for (const part of ['hit', 'parry']) {
    const { points } = SOLID_SCORE[part].layers.find(({ kind }) => kind === 'hush');
    const quietAt = (time) => {
      const last = points.findLastIndex(([at]) => at + beats.decide <= time);
      return points[last][1] === 0 && (points[last + 1] ?? points[last])[1] === 0;
    };
    assert.ok(quietAt(beats.boom - 0.04) && quietAt(beats.land - 0.03), part);
    assert.ok(!quietAt(beats.boom + 0.05) && !quietAt(beats.land + 0.05), part);
  }
});

test('a loading step that has to wait is asked again, and the ones after it stay in line', () => {
  const loading = new LoadingScreen();
  const order = [];
  let asked = 0;
  loading.begin({ title: 'Test', subtitle: '', theme: 'meadow', difficulty: 3, simple: false }, [
    () => { order.push('first'); },
    () => (++asked < 4 ? LoadingScreen.WAIT : order.push('waited')),
    () => { order.push('last'); },
  ]);
  for (let turn = 0; turn < 5; turn++) loading.work();
  assert.deepEqual(order, ['first', 'waited']);
  loading.work();
  assert.deepEqual(order, ['first', 'waited', 'last']);
});
