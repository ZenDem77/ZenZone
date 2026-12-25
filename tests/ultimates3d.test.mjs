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
import { SoundLibrary } from '../systems/SoundLibrary.js';
import { VoiceLimiter } from '../systems/VoiceLimiter.js';
import { RuinScar } from '../effects/RuinScar.js';
import { InkFrames } from '../cinematics/ultimates/solid/InkFrames.js';
import { Tempo } from '../cinematics/ultimates/Tempo.js';
import { RuinShape } from '../cinematics/ultimates/solid/RuinShape.js';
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
const cast = ({ game, state, player }, angle = 0) => {
  const heard = [];
  state.sound = (name) => { heard.push(name); };
  player.aimPoint = { x: player.x + Math.cos(angle) * 200, y: player.y + Math.sin(angle) * 200 };
  player.aimAngle = angle;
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
  assert.ok(state.ultimateScene === null);
  assert.equal(game.sharpness, 1);
  return frames;
};
const hurt = ({ foes }) => foes.map((foe) => 1e9 - foe.hp);

const tempoOf = ({ branch }) => new Tempo(branch.finals[0].ultimate.solid.script.slow, SOLID_ULTIMATE.slow.steps);
const left = (gl) => [...gl.fake.living].filter(([, count]) => count !== 0);

FINALS.forEach((entry) => {
  const { name } = entry.branch.finals[0].ultimate;
  test(`${name} in 3D takes its slow motion, never twice the 2D time, hits the same enemies and cleans up`, () => {
    const flat = arena(entry);
    cast(flat);
    assert.ok(flat.state.ultimateScene.view === null);
    const flatFrames = play(flat);
    withGl(([...made]) => {
      const solid = arena(entry);
      prepare(solid);
      assert.equal(solid.game.ultimates.trouble, null);
      const heard = cast(solid);
      const scene = solid.state.ultimateScene;
      const beats = scene.view.picture.play.beats;
      assert.ok(Math.abs(beats.land - scene.landAt) < 1e-9 && Math.abs(beats.end - scene.duration) < 1e-9);
      const frames = play(solid, ({ view }) => assert.ok(view));
      assert.ok(frames > flatFrames + 60 && frames <= flatFrames * SOLID_ULTIMATE.slow.most, `${frames} frames against ${flatFrames}`);
      hurt(solid).forEach((amount, index) => assert.ok(amount > 0 && hurt(flat)[index] > 0));
      assert.ok(heard.includes(`${entry.branch.finals[0].ultimate.sound}Solid`));
      heard.forEach((sound) => assert.ok(SOUNDS[sound], sound));
      const { gl } = solid.game.ultimates.picture;
      assert.ok(gl.fake.drawn > 1000);
      solid.game.ultimates.free();
      assert.deepEqual(left(gl), [], `${made}`);
    });
  });

  test(`${name} carries on in 2D when the 3D breaks at any beat, and lands once`, () => {
    [10, 40, 90, 150, 185, 210, 260].forEach((moment) => withGl(() => quietly(() => {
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
      assert.ok(visit.state.ultimateScene.view === null);
    })));
  });

  test(`${name} has one 3D ink picture for each impact frame`, () => {
    const { ink, cues } = entry.branch.finals[0].ultimate.solid.script;
    assert.equal(ink.length, CONFIG.ultimate.impact.frames.length);
    const starts = ImpactFrames.starts().filter((_, index) => CONFIG.ultimate.impact.frames[index].hit).map((start) => CONFIG.ultimate.timing.freeze + CONFIG.ultimate.timing.closeUp + start);
    const inked = cues.filter(({ name: sound }) => /^ink|^solidInk|Ink$/.test(sound));
    starts.forEach((start) => assert.ok(inked.some(({ at }) => Math.abs(at - start) < 0.011), `${start}`));
    assert.equal(SOLID_ULTIMATE.ink.frames.length, ink.length);
  });

  test(`${name} never repeats a sound so fast that the game drops it`, () => {
    const tempo = tempoOf(entry);
    const cues = entry.branch.finals[0].ultimate.solid.script.cues.map(({ at, slow, ...cue }) => ({ ...cue, at: tempo.start + (slow ?? tempo.since(at)) }));
    const heardAt = (at) => Math.ceil(at * 60 - 1e-6) / 60;
    cues.forEach(({ at, name: sound }) => {
      const before = cues.filter((cue) => cue.name === sound && cue.at < at).map((cue) => heardAt(at) - heardAt(cue.at));
      before.forEach((gap) => assert.ok(gap - 0.004 > (SOUNDS[sound].gap ?? CONFIG.audio.repeatGap), `${sound} at ${at}`));
    });
  });

  test(`${name} never asks for more copies of a sound than the game can play`, () => {
    const tempo = tempoOf(entry);
    const voices = new VoiceLimiter();
    entry.branch.finals[0].ultimate.solid.script.cues
      .map(({ at, slow, name: sound }) => ({ sound, at: tempo.start + (slow ?? tempo.since(at)) }))
      .sort((a, b) => a.at - b.at)
      .forEach(({ sound, at }) => assert.ok(voices.claim(sound, SOUNDS[sound], at, SoundLibrary.duration(SOUNDS[sound])), `${sound} at ${at}`));
  });

  test(`${name} is clearly slow right before the hit and back to full speed during it`, () => {
    const tempo = tempoOf(entry);
    const beat = CONFIG.ultimate.timing;
    const land = beat.freeze + beat.closeUp + ImpactFrames.duration + beat.slashes;
    assert.ok(tempo.start < land && land < tempo.snap && tempo.snap < tempo.end);
    let slow = 0;
    for (let passed = 0; passed < tempo.since(land); passed += 0.01) if (tempo.rateAt(tempo.at(passed)) <= 0.15) slow += 0.01;
    assert.ok(slow >= 1, `${slow}`);
    assert.ok(tempo.since(tempo.end) - tempo.since(tempo.snap) < 0.1);
    assert.ok(tempo.end - land < beat.release * 0.1);
  });

  test(`${name} hits when the time snaps back, not while it is slow`, () => withGl(() => {
    const visit = arena(entry);
    prepare(visit);
    const heard = cast(visit);
    const boom = `${entry.branch.finals[0].ultimate.sound}Solid`;
    const { snap } = tempoOf(entry);
    play(visit, ({ time }) => {
      assert.equal(heard.includes(boom), time >= snap);
      hurt(visit).forEach((amount) => assert.equal(amount > 0, time >= snap));
    });
  }));

  test(`${name} moves its camera without a jump when the time snaps back`, () => withGl(() => {
    const visit = arena(entry);
    prepare(visit);
    cast(visit);
    const { play: scene } = visit.game.ultimates.picture;
    const { snap } = scene.tempo;
    const [before, after] = [snap - 1e-6, snap].map((time) => scene.shot(time));
    ['at', 'look'].forEach((part) => assert.ok(Math.hypot(...before[part].map((value, axis) => value - after[part][axis])) < 0.25, part));
    assert.ok(Math.abs(before.fov - after.fov) < 0.5 && Math.abs(before.roll - after.roll) < 0.5);
    play(visit);
  }));

  test(`${name} breaks the ground the same way wherever it lands, and only after the impact frames`, () => withGl(() => {
    const visit = arena(entry);
    prepare(visit);
    const { most } = SOLID_ULTIMATE.ruin;
    const ruins = [[0, 0, 0], [900, -400, 2.4]].map(([x, y, angle]) => {
      visit.game.clock += 100;
      Object.assign(visit.player, { x: visit.player.x + x, y: visit.player.y + y });
      visit.foes.forEach((foe, far) => Object.assign(foe, { x: visit.player.x + Math.cos(angle) * (150 + far * 50), y: visit.player.y + Math.sin(angle) * (150 + far * 50) }));
      cast(visit, angle);
      const { play: scene } = visit.game.ultimates.picture;
      const { ruin, beats } = scene;
      assert.ok(ruin.bowls.length <= most.bowls && ruin.cuts.length <= most.cuts);
      assert.ok(ruin.wounds.every(({ from }) => from >= beats.strikes));
      assert.equal(ruin.at(beats.strikes).uRuin[3], 0);
      assert.equal(ruin.at(beats.end).uRuin[3], 1);
      play(visit);
      return RuinShape.build(ruin, SOLID_ULTIMATE.ruin.seed);
    });
    assert.ok(ruins[0].length > 0 && ruins[0].every(Number.isFinite));
    assert.equal(ruins[0].length, ruins[1].length);
    assert.ok(ruins[0].every((value, index) => Math.abs(value - ruins[1][index]) < 0.01));
  }));

  test(`${name} leaves a scar on the real ground in 3D only, and it fades`, () => {
    const flat = arena(entry);
    cast(flat);
    play(flat);
    assert.equal(flat.state.deathEffects.craters.length, 0);
    withGl(() => {
      const solid = arena(entry);
      prepare(solid);
      cast(solid);
      play(solid);
      assert.equal(solid.state.deathEffects.craters.length, 1);
      const { hold, fade } = SOLID_ULTIMATE.ruin.scar;
      for (let i = 0; i < (hold + fade + 0.5) * 60; i++) {
        solid.game.update();
        solid.game.render();
      }
      assert.equal(solid.state.deathEffects.craters.length, 0);
    });
  });
});

test('the slow motion runs the same at any frame rate, and time never goes back', () => {
  FINALS.forEach((entry) => {
    const tempo = tempoOf(entry);
    const ends = [30, 60, 144].map((rate) => {
      let time = 2.5;
      for (let step = 0; step < rate * 2; step++) {
        const next = tempo.advance(time, 1 / rate);
        assert.ok(next > time);
        time = next;
      }
      return time;
    });
    ends.forEach((end) => assert.ok(Math.abs(end - ends[0]) < 1e-6));
    assert.ok(Math.abs(tempo.advance(1, 0.5) - 1.5) < 1e-9 && Math.abs(tempo.advance(3, 0.2) - 3.2) < 1e-9);
    assert.ok(Math.abs(tempo.at(tempo.since(2.85)) - 2.85) < 1e-9);
  });
});

test('the slow motion adds nothing to the impact frames', () => withGl(() => {
  FINALS.forEach((final) => {
    const visit = arena(final);
    prepare(visit);
    cast(visit);
    const { picture } = visit.game.ultimates;
    const { play: scene } = picture;
    const asked = [];
    ['hang', 'gleam', 'quiet'].forEach((layer) => {
      const own = scene[layer];
      scene[layer] = (...rest) => { asked.push(scene.inking); return own.apply(scene, rest); };
    });
    const hushes = [];
    play(visit, ({ time }) => { if (time > scene.beats.ink + 0.03 && time < scene.beats.strikes - 0.03) hushes.push(scene.inking, scene.hush(2.85)); });
    assert.ok(hushes.length > 60 && hushes.every((value) => value === true || value === 0));
    assert.ok(asked.length > 30 && asked.every((inking) => !inking));
  });
}));

test('an enemy in front of the camera turns see-through in the slow motion only', () => withGl(() => {
  FINALS.forEach((final) => {
    const visit = arena(final);
    const { state, player } = visit;
    prepare(visit);
    cast(visit);
    const { picture } = visit.game.ultimates;
    const { play: scene, ground } = picture;
    const { unit } = SOLID_ULTIMATE;
    const middle = scene.shot(2.88).at;
    const [blocker] = ground.foes;
    scene.foe = () => ({ lift: 0, lean: 0 });
    const seen = [];
    play(visit, ({ time, view }) => {
      if (!view) return;
      Object.assign(blocker, { x: player.x + middle[0] * unit, y: player.y + middle[2] * unit });
      if (picture.foes?.length && Math.abs(picture.time - time) < 0.2) seen.push([picture.time, scene.inking, picture.foes[0].thin]);
    });
    assert.ok(seen.some(([time, , thin]) => time > 2.85 && time < 2.9 && thin > 0.9), final.branch.id);
    assert.ok(seen.every(([time, inking, thin]) => thin === 0 || (!inking && time > scene.tempo.start && time < scene.tempo.end)));
    assert.ok(state.enemies.includes(blocker));
  });
}));

test('the debris made for the strikes never shows up in the impact frames', () => withGl(() => {
  FINALS.forEach((final) => {
    const visit = arena(final);
    prepare(visit);
    cast(visit);
    const { picture } = visit.game.ultimates;
    const { play: scene } = picture;
    const { stones } = scene;
    let asked = 0;
    scene.stones = (...rest) => { asked++; stones.apply(scene, rest); };
    const drawn = [];
    play(visit, ({ time, view }) => { if (view && time > scene.beats.ink + 0.03 && time < scene.beats.strikes - 0.03) drawn.push([asked, picture.broken, picture.rocks === picture.pebbles]); });
    assert.ok(drawn.length > 30);
    assert.ok(drawn.every(([count, broken, plain]) => count === drawn[0][0] && !broken && plain));
  });
}));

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
  const { at } = FINALS[0].branch.finals[0].ultimate.solid.script.ink[1];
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

test('leaving in the middle of a 3D ultimate brings the canvas back to its normal size', () => withGl(() => {
  const visit = arena(FINALS[0]);
  visit.game.canvas.style.width = `${CONFIG.canvas.width * 2}px`;
  prepare(visit);
  cast(visit);
  for (let i = 0; i < 90; i++) visit.game.update();
  assert.ok(visit.game.sharpness > 1);
  visit.game.exitRun(false);
  assert.equal(visit.game.sharpness, 1);
  assert.equal(visit.game.canvas.width, CONFIG.canvas.width);
}));

test('flying rocks never fill the picture when they pass the camera', () => withGl(() => {
  FINALS.forEach((final) => {
    const visit = arena(final);
    prepare(visit);
    cast(visit);
    const { picture } = visit.game.ultimates;
    play(visit, ({ time, view }) => {
      if (!view || time < picture.play.beats.land + 0.03 || time > SOLID_ULTIMATE.view.leave[0]) return;
      const { data } = picture.rocks;
      const { eye } = picture;
      for (let index = 0; index < data.length; index += 8) {
        const ahead = [0, 1, 2].reduce((sum, axis) => sum + (data[index + axis] - eye.at[axis]) * eye.forward[axis], 0);
        assert.ok(data[index + 3] <= Math.max(0, ahead) * 0.12 + 0.17, `${final.branch.id} ${time}`);
      }
    });
  });
}));

test('the scar of an ultimate stays off rocks, water and everything outside the map', () => {
  const pond = { x: 300, y: 0, extent: 90, shoreWidth: 10, trace() {} };
  const river = { x: Infinity, y: Infinity, extent: 0, flows: true, shoreWidth: 10, samples: [{ x: 0, y: 260, half: 20 }], trace() {} };
  const near = { x: -80, y: -200, width: 300, height: 60 };
  const far = { x: 900, y: 900, width: 50, height: 50 };
  assert.equal(RuinScar.solids({ obstacles: [near, far], ponds: [pond, river] }, 0, 0, 250).length, 3);
  assert.equal(RuinScar.solids({ obstacles: [near, far] }, 0, 0, 100).length, 0);
  assert.equal(RuinScar.solids({ obstacles: [far], ponds: [pond, river] }, 900, 940, 100).length, 1);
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
  assert.ok(visit.state.ultimateScene.view === null);
  play(visit);
}));

test('a class changed during a run gets its own 3D ultimate without a loading screen', () => withGl(() => {
  const visit = arena(FINALS[0]);
  prepare(visit);
  visit.player.setPath(ClassSystem.fullPath(FINALS[1].branch, 3));
  assert.equal(visit.game.ultimates.isReady(visit.state), false);
  for (let i = 0; i < 300 && !visit.game.ultimates.isReady(visit.state); i++) visit.game.update();
  assert.equal(visit.game.ultimates.isReady(visit.state), true);
  assert.equal(visit.game.ultimates.picture.kind, FINALS[1].branch.finals[0].ultimate.solid.script.kind);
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
