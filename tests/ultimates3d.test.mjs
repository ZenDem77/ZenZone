import test from 'node:test';
import assert from 'node:assert/strict';
import { graphics, newRun } from './helpers/headless.mjs';
import { fakeGl } from './helpers/fakeGl.mjs';
import { ImpactFrames } from '../cinematics/ultimates/ImpactFrames.js';
import { CONFIG } from '../data/config.js';
import { CLASSES } from '../data/classes.js';
import { SOUNDS } from '../data/sounds.js';
import { SOLID_ULTIMATE } from '../data/ultimates/solid.js';
import { ClassSystem } from '../systems/ClassSystem.js';
import { Comfort } from '../systems/Comfort.js';
import { InkFrames } from '../cinematics/ultimates/solid/InkFrames.js';
import { LoadingScreen } from '../ui/LoadingScreen.js';

const FINALS = CLASSES.flatMap((classDef) => classDef.paths.map((branch) => ({ classDef, branch })));
const withGl = (action) => {
  const made = [];
  graphics.make = () => made[made.push(fakeGl()) - 1];
  try {
    return action(made);
  } finally {
    graphics.make = () => null;
  }
};
const quietly = (action) => {
  const { warn } = console;
  console.warn = () => {};
  try {
    return action();
  } finally {
    console.warn = warn;
  }
};
const prepare = ({ game, state }) => game.ultimates.steps(state).forEach((step) => {
  for (let i = 0; i < 50 && step() === LoadingScreen.WAIT; i++);
});
const arena = ({ classDef, branch }) => {
  const game = newRun(classDef.id);
  const state = game.currentState;
  Object.assign(state, { enemies: [], camps: null });
  state.spawner.update = () => {};
  state.grantTitles = () => {};
  const { player } = state;
  player.levelCap = 100;
  player.level = 80;
  player.setPath(ClassSystem.fullPath(branch, 3));
  player.hp = player.maxHp;
  const foes = [[150, 0], [220, 40]].map(([x, y]) => {
    const enemy = state.spawner.createEnemy('elite', { x: player.x + x, y: player.y + y });
    state.enemies.push(Object.assign(enemy, { maxHp: 1e9, hp: 1e9, dormantUntil: Infinity, level: 80 }));
    return enemy;
  });
  return { game, state, player, foes };
};
const cast = ({ game, state, player }) => {
  const heard = [];
  state.sound = (name) => { heard.push(name); };
  player.aimPoint = { x: player.x + 200, y: player.y };
  player.aimAngle = 0;
  player.ultimate.resume({ charge: 1, readyAt: -Infinity });
  assert.equal(player.ultimate.use(game.clock, state), true);
  return heard;
};
const play = ({ game, state }, watch = () => {}, draws = () => true) => {
  let frames = 0;
  for (; frames < 400 && state.ultimateScene; frames++) {
    watch(state.ultimateScene, frames);
    if (!state.ultimateScene) break;
    game.update();
    if (draws(frames)) game.render();
  }
  assert.equal(state.ultimateScene, null);
  assert.equal(game.sharpness, 1);
  return frames;
};
const hurt = ({ foes }) => foes.map((foe) => 1e9 - foe.hp);
const left = (gl) => [...gl.fake.living].filter(([, count]) => count !== 0);

FINALS.forEach((entry) => {
  const { name } = entry.branch.final.ultimate;
  test(`${name} in 3D lasts as long as in 2D, hits the same enemies and cleans up`, () => {
    const flat = arena(entry);
    cast(flat);
    assert.equal(flat.state.ultimateScene.view, null);
    const flatFrames = play(flat);
    withGl(([...made]) => {
      const solid = arena(entry);
      prepare(solid);
      assert.equal(solid.game.ultimates.trouble, null);
      const heard = cast(solid);
      const scene = solid.state.ultimateScene;
      const beats = scene.view.picture.play.beats;
      assert.ok(Math.abs(beats.land - scene.landAt) < 1e-9 && Math.abs(beats.end - scene.duration) < 1e-9);
      assert.equal(play(solid, ({ view }) => assert.ok(view)), flatFrames);
      hurt(solid).forEach((amount, index) => assert.ok(amount > 0 && hurt(flat)[index] > 0));
      assert.ok(heard.includes(`${entry.branch.final.ultimate.sound}Solid`));
      heard.forEach((sound) => assert.ok(SOUNDS[sound], sound));
      const { gl } = solid.game.ultimates.picture;
      assert.ok(gl.fake.drawn > 1000);
      solid.game.ultimates.free();
      assert.deepEqual(left(gl), [], `${made}`);
    });
  });

  test(`${name} carries on in 2D when the 3D breaks at any beat, and lands once`, () => {
    [10, 40, 90, 150, 185].forEach((moment) => withGl(() => quietly(() => {
      const visit = arena(entry);
      prepare(visit);
      cast(visit);
      let landed = 0;
      const { ultimate } = visit.player;
      const { land } = ultimate;
      ultimate.land = (...rest) => { landed++; land.apply(ultimate, rest); };
      const lost = moment % 20 === 10;
      play(visit, ({ view }, frame) => {
        if (frame === moment && lost) view.picture.gl.fake.lost = true;
        else if (frame === moment) view.picture.render = () => { throw new Error('broken'); };
        if (frame > moment + 1) assert.equal(view, null);
      }, (frame) => frame % 10 === 0 || Math.abs(frame - moment) < 3);
      assert.equal(landed, 1);
      assert.ok(visit.game.ultimates.trouble);
      cast(visit);
      assert.equal(visit.state.ultimateScene.view, null);
    })));
  });

  test(`${name} has one 3D ink picture for each impact frame`, () => {
    const { ink, cues } = entry.branch.final.ultimate.solid.script;
    assert.equal(ink.length, CONFIG.ultimate.impact.frames.length);
    const starts = ImpactFrames.starts().filter((_, index) => CONFIG.ultimate.impact.frames[index].hit).map((start) => CONFIG.ultimate.timing.freeze + CONFIG.ultimate.timing.closeUp + start);
    const inked = cues.filter(({ name: sound }) => /^ink|^solidInk|Ink$/.test(sound));
    starts.forEach((start) => assert.ok(inked.some(({ at }) => Math.abs(at - start) < 0.011), `${start}`));
    assert.equal(SOLID_ULTIMATE.ink.frames.length, ink.length);
  });
});

test('a rock next to the player never stands in front of an impact frame camera', () => withGl(() => {
  const visit = arena(FINALS[0]);
  const { state, player } = visit;
  prepare(visit);
  const { picture } = visit.game.ultimates;
  const shapes = [];
  const { fill } = picture.blocks;
  picture.blocks.fill = (data) => { shapes.push(data.length); fill.call(picture.blocks, data); };
  const { unit } = SOLID_ULTIMATE;
  const rock = (x, z) => { state.map.obstacles = [{ x: player.x + x * unit, y: player.y + z * unit, width: 10, height: 10 }]; };
  const { at } = FINALS[0].branch.final.ultimate.solid.script.ink[1];
  rock(at[0], at[2]);
  cast(visit);
  assert.equal(shapes.pop(), 6);
  play(visit);
  visit.game.clock += 100;
  rock(-9, 12);
  cast(visit);
  assert.ok(shapes.pop() > 6);
}));

test('loading prepares an impact frame and the HUD, so neither stutters when the ultimate plays', () => withGl(() => {
  const visit = arena(FINALS[0]);
  const { state } = visit;
  let drawn = 0;
  const { renderHudLayer } = state;
  state.renderHudLayer = (...rest) => { drawn++; renderHudLayer.apply(state, rest); };
  prepare(visit);
  assert.equal(drawn, 1);
  assert.notEqual(visit.game.ultimates.inkFrames.painted, null);
}));

test('loading draws the HUD with the buff the ultimate gives, then takes it back', () => withGl(() => {
  FINALS.forEach((final) => {
    const visit = arena(final);
    const { state } = visit;
    const { ultimate } = state.player;
    const { clock } = visit.game;
    ultimate.empower(clock);
    const gives = ultimate.status(clock) !== null;
    ultimate.reset();
    let shown = null;
    const { renderHudLayer } = state;
    state.renderHudLayer = (...rest) => { shown = ultimate.status(visit.game.clock) !== null; renderHudLayer.apply(state, rest); };
    prepare(visit);
    assert.equal(shown, gives);
    assert.equal(ultimate.status(visit.game.clock), null);
  });
}));

test('loading keeps a shield the player already has', () => withGl(() => {
  const visit = FINALS.map((final) => arena(final)).find(({ state }) => 'shieldUntil' in state.player.ultimate);
  const { ultimate } = visit.state.player;
  ultimate.empower(visit.game.clock);
  ultimate.shield = 7;
  const until = ultimate.shieldUntil;
  prepare(visit);
  assert.equal(ultimate.shield, 7);
  assert.equal(ultimate.shieldUntil, until);
}));

test('the zoom punch of an impact frame never shows the edge of the picture', () => {
  const { width, height } = CONFIG.canvas;
  CONFIG.ultimate.impact.frames.forEach(({ hold }, index) => {
    for (let held = 0; held < hold; held += 1 / 60) {
      InkFrames.render({ drawImage: (canvas, x, y, wide, high) => assert.ok(x <= 0 && y <= 0 && x + wide >= width - 1e-6 && y + high >= height - 1e-6) }, null, index, held);
    }
  });
});

test('the 3D impact frames never change brightness more than 3 times back and forth in a second', () => {
  const bright = { dark: 0, calm: 0, color: 1, pale: 2 };
  const turns = () => {
    const levels = CONFIG.ultimate.impact.frames.map((_, index) => bright[InkFrames.tone(index)]);
    const steps = levels.slice(1).map((level, index) => Math.sign(level - levels[index])).filter(Boolean);
    return steps.filter((step, index) => step !== steps[index - 1]).length;
  };
  assert.ok(turns() <= 3);
  Comfort.toggleFlashes();
  assert.equal(turns(), 0);
  Comfort.toggleFlashes();
});

test('a slow computer lowers the quality step by step and then keeps the 2D ultimate', () => withGl(() => {
  const visit = arena(FINALS[0]);
  const seen = new Set();
  visit.game.timeOf = (action) => {
    action();
    const { size } = visit.game.ultimates.picture.level;
    seen.add(size);
    return 1;
  };
  prepare(visit);
  assert.ok(seen.size > 1);
  assert.match(visit.game.ultimates.trouble.message, /slowly/);
  cast(visit);
  assert.equal(visit.state.ultimateScene.view, null);
  play(visit);
}));

test('a class changed during a run gets its own 3D ultimate without a loading screen', () => withGl(() => {
  const visit = arena(FINALS[0]);
  prepare(visit);
  visit.player.setPath(ClassSystem.fullPath(FINALS[1].branch, 3));
  assert.equal(visit.game.ultimates.isReady(visit.state), false);
  for (let i = 0; i < 300 && !visit.game.ultimates.isReady(visit.state); i++) visit.game.update();
  assert.equal(visit.game.ultimates.isReady(visit.state), true);
  assert.equal(visit.game.ultimates.picture.kind, FINALS[1].branch.final.ultimate.solid.script.kind);
}));

test('loading steps that never run do not block the 3D ultimate', () => withGl(() => {
  const visit = arena(FINALS[0]);
  visit.game.ultimates.steps(visit.state);
  for (let i = 0; i < 300 && !visit.game.ultimates.isReady(visit.state); i++) visit.game.update();
  assert.equal(visit.game.ultimates.isReady(visit.state), true);
}));

test('a crowd larger than the 3D can show still plays and hits everyone', () => withGl(() => {
  const visit = arena(FINALS[1]);
  const { state, player } = visit;
  for (let index = 0; index < SOLID_ULTIMATE.foes.most + 10; index++) {
    const enemy = state.spawner.createEnemy('common', { x: player.x + Math.cos(index) * 120, y: player.y + Math.sin(index) * 120 });
    state.enemies.push(Object.assign(enemy, { maxHp: 1, hp: 1, dormantUntil: Infinity }));
  }
  prepare(visit);
  cast(visit);
  assert.equal(state.ultimateScene.view.picture.ground.foes.length, SOLID_ULTIMATE.foes.most);
  play(visit);
  assert.equal(state.enemies.filter(({ maxHp, alive }) => maxHp === 1 && alive).length, 0);
}));
