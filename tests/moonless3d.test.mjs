import test from 'node:test';
import assert from 'node:assert/strict';
import { FINALS, arena, cast, enemyAt, hurt, left, play, prepare, quietly, withGl } from './helpers/solid.mjs';
import { Track } from '../cinematics/worldEnd/Track.js';
import { FallingHalf } from '../cinematics/ultimates/solid/moonless/FallingHalf.js';
import { MoonSolid } from '../cinematics/ultimates/solid/moonless/MoonSolid.js';
import { Ruin } from '../cinematics/ultimates/solid/Ruin.js';
import { InkFrames } from '../cinematics/ultimates/solid/InkFrames.js';
import { FlickerScene } from '../cinematics/flicker/FlickerScene.js';
import { CONFIG } from '../data/config.js';
import { FLICKER_SCENE } from '../data/katana/flicker.js';
import { flickerScript } from '../data/katana/flickerSolid.js';
import { MOONLESS_SCRIPT } from '../data/ultimates/moonless.js';
import { MOONLESS_LOOK } from '../data/ultimates/moonlessLook.js';
import { SOLID_ULTIMATE } from '../data/ultimates/solid.js';
import { Boss } from '../entities/Boss.js';
import { DungeonSpawner } from '../systems/DungeonSpawner.js';

const ENTRY = FINALS.find(({ branch }) => branch.finals[0].ultimate.name === 'Moonless Night');
const { beats, shots, hidden, ink } = MOONLESS_SCRIPT;
const FRAME = 1 / 60;
const { unit } = SOLID_ULTIMATE;
const solid = (action, spots) => withGl((made) => {
  const visit = arena(ENTRY, spots);
  prepare(visit);
  assert.equal(visit.game.ultimates.trouble, null);
  const heard = cast(visit);
  const { picture } = visit.game.ultimates;
  return action({ ...visit, visit, heard, picture, scene: picture.play, made });
});
const at = (time) => (_, frame) => frame === Math.round(time / FRAME);
const some = (...times) => (frame) => times.some((time) => Math.abs(frame - time / FRAME) < 1.5);

test('Moonless Night in 3D always lasts 8 seconds and hits as hard as in 2D', () => {
  const flat = arena(ENTRY);
  cast(flat);
  const flatFrames = play(flat);
  assert.ok(Math.abs(flatFrames * FRAME - 3.45) < 0.03, `${flatFrames}`);
  solid(({ visit, game, scene, picture, made }) => {
    const { ultimateScene } = visit.state;
    assert.ok(Math.abs(scene.beats.land - ultimateScene.landAt) < 1e-9 && ultimateScene.duration === 8);
    const frames = play(visit, ({ view }) => assert.ok(view));
    assert.ok(Math.abs(frames * FRAME - 8) < 0.03, `${frames}`);
    assert.deepEqual(hurt(visit), hurt(flat));
    game.clock += 100;
    cast(visit);
    assert.ok(Math.abs(play(visit, () => {}, () => false) * FRAME - 8) < 0.03, 'the second one is just as long');
    const { gl } = picture;
    game.ultimates.free();
    assert.deepEqual(left(gl), [], `${made.length}`);
  });
});

test('Moonless Night hits once, at the moment the cuts open', () => solid(({ visit, scene }) => {
  play(visit, ({ time }) => hurt(visit).forEach((amount) => assert.equal(amount > 0, time >= scene.tempo.snap, `${time}`)));
  assert.equal(scene.tempo.snap, beats.land);
}));

test('Moonless Night carries on in 2D when the 3D breaks at any beat, and lands once', () => {
  [0.1, 0.9, 1.6, 2.4, 3.05, 4.2, 5.02, 5.2, 5.44, 5.48, 5.55, 6.6, 7.8].forEach((time, index) => solid(({ visit, game, player }) => quietly(() => {
    const { ultimate } = player;
    const { land } = ultimate;
    let landed = 0;
    ultimate.land = (...rest) => { landed++; land.apply(ultimate, rest); };
    const breaks = at(time);
    const moment = Math.round(time / FRAME);
    const frames = play(visit, ({ view, time: now }, frame) => {
      if (breaks(null, frame)) {
        if (index % 2) view.picture.gl.fake.lost = true;
        else view.picture.render = () => { throw new Error('broken'); };
      }
      if (frame > moment + 1) assert.equal(view, null);
      if (frame === moment + 2) assert.ok(now <= 3.45);
    }, (frame) => Math.abs(frame - moment) < 3);
    assert.equal(landed, 1, `${time}`);
    assert.ok(frames * FRAME <= 8.03);
    assert.ok(game.ultimates.trouble);
  })));
});

test('the 2D backup picks up at the matching moment of the story', () => {
  const times = Array.from({ length: 801 }, (_, step) => Track.at(MOONLESS_SCRIPT.flat, step / 100));
  assert.ok(times.every((time, index) => index === 0 || time >= times[index - 1]));
  assert.ok(times[0] === 0 && Math.abs(times.at(-1) - 3.45) < 1e-9);
  const { freeze, closeUp, slashes } = CONFIG.ultimate.timing;
  const strikes = freeze + closeUp + CONFIG.ultimate.impact.frames.reduce((sum, { hold }) => sum + hold, 0);
  assert.ok(Math.abs(Track.at(MOONLESS_SCRIPT.flat, beats.land) - strikes - slashes) < 0.011);
  assert.ok(Track.at(MOONLESS_SCRIPT.flat, hidden[0] - 0.01) < freeze + closeUp + 0.2);
});

test('only what the hit defeats comes apart: survivors, legends and bosses stay whole', () => withGl(() => {
  const visit = arena(ENTRY, [[150, 0, { hp: 1 }], [170, 90, { tier: 'common', hp: 1 }], [230, -60, {}], [260, 40, { tier: 'legend', hp: 1 }]]);
  const { game, state, player } = visit;
  prepare(visit);
  const zen = new Boss(player.x + 200, player.y - 130);
  const matt = DungeonSpawner.create('matt', { x: player.x + 120, y: player.y + 170 }, 80, game.run);
  [zen, matt].forEach((boss) => state.enemies.push(Object.assign(boss, { hp: 1, update() {} })));
  cast(visit);
  const { picture } = game.ultimates;
  const [elite, common, tough, legend] = visit.foes;
  let looked = 0;
  play(visit, ({ time }) => {
    if (!picture.foes || Math.abs(picture.time - 6.3) > 0.02 || time < 6.3) return;
    looked++;
    const stands = new Map(picture.foes.map(({ index, solid: body }) => [picture.ground.foes[index], body.pieces.length]));
    assert.deepEqual([elite, common, tough, legend, zen, matt].map((enemy) => stands.get(enemy)), [2, 2, 1, 1, 1, 1]);
  }, some(0.1, 0.2, 0.3, 6.3));
  assert.ok(looked > 0);
  assert.ok(tough.alive);
}));

test('an enemy that came apart in the scene does not die a second time, and still pays out', () => {
  const spots = [[150, 0, { hp: 1 }], [220, 40, { tier: 'legend', hp: 1 }]];
  const after = (visit) => {
    const { state, player } = visit;
    const before = { exp: player.exp, level: player.level };
    const died = [];
    const { spawn } = state.deathEffects;
    state.deathEffects.spawn = (enemy) => { died.push(enemy.tierId); spawn.call(state.deathEffects, enemy); };
    play(visit, () => {}, some(5.5, 6.3));
    for (let i = 0; i < 6; i++) visit.game.update();
    assert.equal(state.enemies.length, 0);
    return { died: died.sort(), gained: [player.level - before.level, player.exp - before.exp], kills: visit.game.run.kills };
  };
  const flat = arena(ENTRY, spots);
  cast(flat);
  const seen = after(flat);
  assert.deepEqual(seen.died, ['elite', 'legend']);
  const told = solid(({ visit }) => after(visit), spots);
  assert.deepEqual(told, { ...seen, died: ['legend'] });
});

test('nobody is still flashing white or shaking from the hit when the fight goes on', () => solid(({ visit, game }) => {
  play(visit, () => {}, () => false);
  visit.foes.forEach((enemy) => assert.ok(enemy.hitFlashUntil <= game.clock && !enemy.recoilHit));
}));

test('the camera, the light and the Ronin always change on the same frame', () => {
  const turns = [...shots.map(({ start }) => start), ...hidden, beats.ink, beats.land].filter((time) => time > 0 && time !== beats.ink && time !== beats.land);
  let time = 0;
  for (let frame = 0; frame <= 480; frame++, time += FRAME) turns.forEach((turn) => assert.ok(Math.abs(time - turn) > 1e-3, `${turn}`));
  const { light, lens } = MOONLESS_SCRIPT;
  const jumps = [...Object.values(light.key), light.ambient, light.face, ...Object.values(lens)].flatMap((keys) => keys.slice(1).flatMap(([key], index) => (key - keys[index][0] < 0.002 ? [key] : [])));
  assert.ok(jumps.length > 4);
  jumps.forEach((jump) => assert.ok([...turns, beats.land].some((turn) => Math.abs(turn - jump) < 2e-3), `${jump}`));
});

test('the scene starts and ends exactly on the view of the game, and the hit starts where the silence stopped', () => solid(({ visit, scene, picture }) => {
  const { player, camera } = visit.state;
  const { ultimateScene } = visit.state;
  [0, 7.9].forEach((time) => {
    const eye = picture.see(time, ultimateScene.shown);
    [[0, 0], [200, 90], [-300, -120]].forEach(([x, y]) => {
      const spot = eye.project(picture.ground.place({ x: player.x + x, y: player.y + y }));
      const { x: middleX, y: middleY, zoom } = ultimateScene.shown;
      assert.ok(Math.abs(spot.x - (640 + (player.x + x - middleX) * zoom)) < 1.5 && Math.abs(spot.y - (360 + (player.y + y - middleY) * zoom)) < 1.5, `${time}`);
    });
  });
  assert.ok(camera);
  const [before, after] = [beats.land - 1e-6, beats.land].map((time) => scene.shot(time));
  ['at', 'look'].forEach((part) => assert.ok(Math.hypot(...before[part].map((value, axis) => value - after[part][axis])) < 0.25, part));
}));

test('nothing shakes while the moon is up or in the silence, and the hit shakes the most', () => solid(({ visit, scene }) => {
  const shaken = (time) => scene.shake(time) + Math.hypot(...scene.jog(time));
  const most = (from, to) => Math.max(...Array.from({ length: Math.round((to - from) * 100) }, (_, step) => shaken(from + step / 100)));
  assert.ok(most(0, 1.9) < 1e-6);
  assert.ok(most(3.6, beats.land - 0.01) < 1e-3, `${most(3.6, beats.land - 0.01)}`);
  assert.ok(most(1.92, 2.09) > 0 && most(1.92, 2.09) < most(2.1, 3) && most(2.1, 3) < most(beats.land, 5.7));
  play(visit, () => {}, () => false);
}));

test('five impact frames right after the click, never more than 3 flashes in a second', () => {
  const total = ink.reduce((sum, { hold }) => sum + hold, 0);
  assert.equal(ink.length, 5);
  assert.ok(Math.abs(beats.ink + total - beats.land) < 1e-9 && Math.abs(beats.ink - 5.1) < 1e-9);
  const bright = { dark: 0, calm: 0, color: 1, pale: 2 };
  const levels = ink.map(({ style }) => bright[InkFrames.tone(style)]);
  const steps = levels.slice(1).map((level, index) => Math.sign(level - levels[index])).filter(Boolean);
  assert.ok(steps.filter((step, index) => step !== steps[index - 1]).length <= 3);
  assert.equal(MOONLESS_SCRIPT.view.fill, 0);
});

test('the impact frames show none of the debris or hanging stones of the scene', () => solid(({ visit, scene, picture }) => {
  const drawn = [];
  play(visit, ({ time }) => { if (time > beats.ink + 0.03 && time < beats.land - 0.03) drawn.push([scene.inking, picture.broken, picture.rocks === picture.pebbles, picture.deep]); });
  assert.ok(drawn.length > 10);
  assert.ok(drawn.every(([inking, broken, plain, deep]) => inking && !broken && plain && !deep));
}));

test('no enemy covers the Ronin or fills the picture in the impact frames', () => {
  const around = Array.from({ length: 12 }, (_, index) => [Math.cos(index * 0.524) * (60 + (index % 3) * 35), Math.sin(index * 0.524) * (60 + (index % 3) * 35)]);
  solid(({ visit, picture }) => {
    const shown = ink.map(() => []);
    play(visit, ({ time, reel }) => {
      if (time < beats.ink + 0.02 || time > beats.land - 0.02) return;
      const { index } = reel.at(time - beats.ink);
      const depth = (spot) => [0, 1, 2].reduce((sum, axis) => sum + (spot[axis] - picture.eye.at[axis]) * picture.eye.forward[axis], 0);
      if (picture.clear === ink[index].clear) shown[index].push(...picture.foes.map(({ at: spot, size }) => [depth(spot) - size, depth([0, 1, 0])]));
    });
    shown.forEach((foes, index) => {
      assert.ok(foes.length > 0, `frame ${index} still shows enemies`);
      foes.forEach(([near, hero]) => assert.ok(near > (index < 2 ? hero : 2.5), `frame ${index}: ${near} in front of ${hero}`));
    });
  }, around);
});

test('an enemy in front of the camera turns see-through, the one being cut never does', () => solid(({ visit, scene, picture }) => {
  const { player } = visit.state;
  const [blocker] = picture.ground.foes;
  const home = { x: blocker.x, y: blocker.y };
  const { at: eye } = scene.shot(4.6);
  const aim = scene.subject(4.6);
  const seen = { silent: 0, cut: 0 };
  play(visit, ({ time }) => {
    const silent = time > 4.5 && time < 4.7;
    const spot = [0, 2].map((axis) => eye[axis] * 0.55 + aim[axis] * 0.45);
    Object.assign(blocker, silent ? { x: player.x + spot[0] * unit, y: player.y + spot[1] * unit } : home);
    const shown = picture.foes?.find(({ index }) => index === 0);
    if (!shown) return;
    if (picture.time > 4.55 && picture.time < 4.68) seen.silent = Math.max(seen.silent, shown.thin);
    const now = scene.cuts.findLast((cut) => picture.time >= cut.at);
    if (now?.mark === blocker && picture.time < hidden[1]) seen.cut = Math.max(seen.cut, shown.thin);
  }, (frame) => frame * FRAME < 3.2 || (frame * FRAME > 4.4 && frame * FRAME < 4.8));
  assert.ok(seen.silent > 0.5, `${seen.silent}`);
  assert.ok(seen.cut < 0.05, `${seen.cut}`);
}));

test('flying rocks never fill the picture of Moonless Night', () => solid(({ visit, picture }) => play(visit, () => {
  if (!picture.eye || picture.time < beats.land + 0.03 || picture.time > 7.3) return;
  const { data } = picture.rocks;
  const { eye } = picture;
  for (let index = 0; index < data.length; index += 8) {
    const ahead = [0, 1, 2].reduce((sum, axis) => sum + (data[index + axis] - eye.at[axis]) * eye.forward[axis], 0);
    assert.ok(data[index + 3] <= Math.max(0, ahead) * 0.12 + 0.17, `${picture.time}`);
  }
}, (frame) => frame * FRAME > beats.land && frame % 3 === 0)));

test('loading tries the scene with a crowd of stand-ins, so slow computers are found before the fight', () => withGl(() => {
  const visit = arena(ENTRY);
  const crowds = [];
  const steps = visit.game.ultimates.steps(visit.state);
  steps.forEach((step) => {
    for (let i = 0; i < 50 && step() === 'wait'; i++);
    const { picture } = visit.game.ultimates;
    if (picture?.play?.deep && picture.foes) crowds.push(picture.foes.filter(({ solid: body }) => body).length);
  });
  assert.ok(visit.game.ultimates.isReady(visit.state));
  assert.equal(Math.max(...crowds), MOONLESS_LOOK.trial.count);
  assert.equal(visit.state.enemies.length, 2, 'the stand-ins never join the fight');
}));

test('a slow computer drops the extras in order and keeps solid enemies, then falls back to 2D', () => withGl(() => {
  const { levels } = MOONLESS_LOOK;
  const order = ['lines', 'blur', 'beams', 'mirror'].map((name) => levels.findIndex((level) => !level[name]));
  assert.deepEqual(order, order.toSorted((a, b) => a - b));
  const visit = arena(ENTRY);
  const seen = [];
  visit.game.timeOf = (action) => {
    action();
    const { level, deep, settingsNow, bodies } = visit.game.ultimates.picture;
    if (deep) seen.push(level);
    if (deep && !level.beams) assert.deepEqual([...settingsNow.uBeam], [0, 0, 0, 0]);
    if (deep && !level.mirror) assert.equal(settingsNow.uMirrorSet[2], 0);
    if (deep) assert.ok(bodies.shapes.length > 0);
    return 1;
  };
  prepare(visit);
  assert.deepEqual([...new Set(seen)], levels.slice(levels.indexOf(seen[0])));
  assert.match(visit.game.ultimates.trouble.message, /slowly/);
}));

test('the mark stays on the ground for about 6 seconds after the scene, the dust for up to 2', () => {
  const flat = arena(ENTRY);
  cast(flat);
  play(flat);
  assert.equal(flat.state.deathEffects.craters.length, 0);
  solid(({ visit, game, state }) => {
    play(visit, () => {}, some(5.5, 7.9));
    assert.equal(state.deathEffects.craters.length, 2);
    assert.ok(state.deathEffects.craters.every(({ age }) => age > 0 && age < 0.4));
    const wait = (seconds) => {
      for (let i = 0; i < seconds * 60; i++) {
        game.update();
        if (i % 20 === 0) game.render();
      }
      return state.deathEffects.craters.length;
    };
    assert.equal(wait(2.2), 1);
    assert.equal(wait(3.2), 1);
    assert.equal(wait(1.2), 0);
  });
});

test('the ground of the scene is printed onto the map once cold and once glowing, at its real place and size', () => solid(({ visit, state, picture, scene }) => {
  const takes = [];
  const { print } = picture;
  picture.print = (take) => {
    const made = print.call(picture, take);
    takes.push({ ...take, ...made });
    return made;
  };
  play(visit, () => {}, some(5.5, 6.1, 6.2, 7.9));
  assert.deepEqual(takes.map(({ melt }) => melt > 0), [false, true]);
  const [mark] = state.deathEffects.craters;
  assert.equal(mark.prints.length, 2);
  takes.forEach(({ x, y, reach, picture: { width, height } }) => {
    assert.ok(Math.hypot(x - scene.ground.origin.x - scene.ruin.heart[0] * unit, y - scene.ground.origin.y - scene.ruin.heart[2] * unit) < 1e-6);
    assert.ok(Math.abs(reach - scene.ruin.reach * unit) < 1e-6 && width === height);
  });
}));

test('the shaders of Moonless Night keep the broken ground until the scene hands over', () => {
  const { water, slab } = MoonSolid.sources('moonless');
  assert.ok(water[1].includes('mix(1., broken, uPrint)') && !water[1].includes('uSoil * .2, smoothstep'));
  assert.ok(!slab[1].includes(', uPlain), 1.)'));
});

test('Moonless Night plays with nobody but a far enemy, a crowd and enemies all around', () => {
  const around = Array.from({ length: SOLID_ULTIMATE.foes.most + 6 }, (_, index) => [Math.cos(index * 2.4) * (60 + index * 9), Math.sin(index * 2.4) * (60 + index * 9), { tier: 'common', hp: index % 2 ? 1 : 1e9 }]);
  [[[400, 0]], [[-30, 10]], around].forEach((spots) => solid(({ visit, picture }) => {
    play(visit, () => {
      if (picture.eye) assert.ok([...picture.eye.at, ...picture.eye.forward].every(Number.isFinite) && picture.eye.at[1] > 0.2, `${picture.time}`);
    }, (frame) => frame % 8 === 0 || frame < 40);
    hurt(visit).forEach((amount) => assert.ok(amount > 0));
  }, spots));
});

test('Flicker keeps its own settings, whatever happens to Moonless Night', () => {
  const told = () => JSON.stringify(flickerScript(FlickerScene.beats(FLICKER_SCENE.full)));
  const before = told();
  const { flash, colors, moon } = MOONLESS_SCRIPT;
  const kept = [flash.poses, colors.hot, moon.lift];
  try {
    Object.assign(flash, { poses: [] });
    Object.assign(colors, { hot: [0, 0, 0] });
    Object.assign(moon, { lift: 9 });
    assert.equal(told(), before);
  } finally {
    Object.assign(flash, { poses: kept[0] });
    Object.assign(colors, { hot: kept[1] });
    Object.assign(moon, { lift: kept[2] });
  }
});

test('the rift crosses the whole attack area, and the Ronin never stands in it', () => {
  const { radius } = ENTRY.branch.finals[0].ultimate;
  [0, 1.1, 2.4, -2.2].forEach((angle) => solid(({ scene: { ruin } }) => {
    const { line: [from, to], wide, deep } = ruin.main;
    assert.ok(Math.hypot(to[0] - from[0], to[1] - from[1]) * unit > 800);
    assert.ok(wide * 2 * unit > 95 && deep > 3);
    assert.ok(ruin.gapTo([0, 0, 0]) > 1);
    ruin.cuts.forEach((cut) => {
      assert.ok(Ruin.edge(cut, [0, 0]) > 0.7);
      cut.line.forEach((end) => assert.ok(Math.hypot(...end) * unit < radius + 25));
    });
  }, [[Math.cos(angle) * 200, Math.sin(angle) * 200]]));
});

test('whoever survives over the rift keeps rock under their feet', () => {
  const spots = Array.from({ length: 10 }, (_, index) => [Math.cos(index * 0.63) * 120, Math.sin(index * 0.63) * 120, { tier: 'elite', hp: 1e9 }]);
  solid(({ visit, scene }) => {
    const over = visit.foes.filter((foe) => scene.ruin.gapTo(scene.ground.place(foe)) < 0);
    assert.ok(over.length > 0);
    over.forEach((foe) => {
      const [x, , z] = scene.ground.place(foe);
      assert.ok(scene.isles.some(([across, along, size]) => Math.hypot(x - across, z - along) < 0.01 && size > 0));
    });
  }, spots);
});

test('a half that falls into the rift sinks to its bed and never jumps back out', () => {
  const settings = MOONLESS_LOOK.body.fall;
  const points = [[-0.5, -0.4, 0], [0.5, -0.4, 0], [0, 0.6, 0.1]];
  const half = new FallingHalf({ axes: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], at: [0, 1, 0], points, size: 1, floor: ([x]) => (x < 1 ? -3 : 0) }, { speed: [1.1, 0, 0], spin: [0, 0, 1] }, settings);
  let high = half.at[1];
  for (let step = 0; step < 480; step++) {
    half.step(1 / 240, step / 240);
    assert.ok(half.at[1] < high + 0.1);
    high = half.at[1];
  }
  assert.ok(half.at[0] > 1 && half.at[1] < -1.8);
});
