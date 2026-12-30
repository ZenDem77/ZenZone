import test from 'node:test';
import assert from 'node:assert/strict';
import { STEPS, foe, run, wait } from './helpers/dagger.mjs';
import { left, quietly } from './helpers/solid.mjs';
import { zenRoom } from './helpers/zenRoom.mjs';
import { DaggerSolid } from '../cinematics/dagger/solid/DaggerSolid.js';
import { LastLinkPlay } from '../cinematics/dagger/solid/LastLinkPlay.js';
import { NowherePlay } from '../cinematics/dagger/solid/NowherePlay.js';
import { DAGGER_SCENES } from '../data/dagger/scenes.js';
import { LAST_LINK_SCRIPT, NOWHERE_SCRIPT } from '../data/dagger/solid.js';
import { LAST_LINK_SCORES } from '../data/dagger/lastLinkScore.js';
import { TICK, HUGE, close, last, play, press, ready, solid } from './helpers/dagger3d.mjs';

test('both scenes play in 3D, with their own lengths', () => solid(({ setup, player }) => {
  const first = press(setup);
  assert.ok(first.view.picture instanceof DaggerSolid && first.view.picture.play instanceof NowherePlay);
  close(play(setup), 2.4, 0.04, 'Nowhere to Run');
  assert.ok(player.domain);
  const second = last(setup, () => { player.cuts.row.finished = 4; });
  assert.ok(second.view.picture.play instanceof LastLinkPlay);
  const long = play(setup);
  assert.ok(long <= 5.03 + 0.03, `${long}`);
  assert.ok(long > 4.5);
  assert.equal(player.domain, null);
}));

test('2D and 3D have the same damage, order and end', () => {
  const seen = [false, true].map((flat) => solid(({ setup, player, enemy, state }) => {
    const order = [];
    const { ultimate } = player;
    [ultimate, ultimate.last].forEach((entry, index) => {
      const { land } = entry;
      entry.land = function hears(...given) { order.push(index); return land.apply(this, given); };
    });
    press(setup);
    const opened = play(setup) > 0 && player.domain !== null;
    last(setup);
    play(setup);
    return { order, opened, hurt: Math.round((HUGE - enemy.hp) * 10), closed: player.domain === null, links: player.current.links, stunned: enemy.isStaggered?.(setup.game.clock) ?? null, scene: state.ultimateScene === null, acted: player.body.acted ?? null };
  }, { flat }));
  assert.deepEqual(seen[0], seen[1]);
  assert.deepEqual(seen[0].order, [0, 1]);
  assert.ok(seen[0].hurt > 0);
});

test('a break in the first scene still opens the domain once', () => [0.5, NOWHERE_SCRIPT.beats.land, 2.2].forEach((moment) => solid(({ setup, player }) => quietly(() => {
  const scene = press(setup);
  play(setup, (now, frame) => { if (frame === Math.round(moment / TICK)) scene.view && (scene.view.picture.render = () => { throw new Error('broken'); }); });
  assert.equal(scene.view, null);
  assert.ok(player.domain);
  assert.equal(player.place.led, null);
}))));

test('both pictures are ready before the first use and freed on leaving', () => solid(({ setup, state, game, made }) => {
  const [gl] = made;
  assert.equal(made.length, 1);
  const programs = () => gl.fake.living.get('Program');
  const compiled = programs();
  press(setup);
  play(setup);
  last(setup);
  play(setup);
  assert.equal(made.length, 1, 'one set for both');
  assert.equal(programs(), compiled, 'nothing compiled late');
  for (let visit = 0; visit < 5; visit++) {
    game.ultimates.free();
    ready({ game, state });
  }
  game.ultimates.free();
  made.forEach((one) => assert.deepEqual(left(one), []));
}));

test('with Cinematics on 2D no 3D is made', () => solid(({ setup, made }) => {
  assert.equal(press(setup).view, null);
  assert.equal(made.length, 0);
  close(play(setup), DAGGER_SCENES.nowhere.full.end, 0.04);
}, { flat: true }));

test('Nowhere to Run used again in the same fight plays its short 2D version', () => solid(({ setup, player, game }) => {
  press(setup);
  play(setup);
  player.ultimate.end(game.clock);
  player.lastCombatAt = game.clock;
  wait(setup, 0.6);
  player.lastCombatAt = game.clock;
  const scene = press(setup);
  assert.equal(scene.view, null);
  close(play(setup), DAGGER_SCENES.nowhere.quick.end, 0.04);
}));

test('first and last picture match the fight', () => solid(({ setup, enemy, state, player }) => {
  const matches = (scene, time) => {
    const { picture } = scene.view;
    const eye = picture.see(time, scene.shown);
    assert.ok(eye.forward[1] < -0.999, 'straight above');
    [enemy, player].forEach((one) => {
      const [seen, real] = [eye.project(picture.ground.place(one)), state.camera.worldToScreen(one)];
      close(seen.x, real.x, 3, 'x');
      close(seen.y, real.y, 3, 'y');
    });
  };
  wait(setup, 0.4);
  const scene = press(setup);
  matches(scene, 0.02);
  play(setup, (now) => { if (now.view && now.view.clock > NOWHERE_SCRIPT.beats.end - 0.04) matches(now, now.view.clock); });
  matches(last(setup), 0.02);
  play(setup);
}));

test('five quality levels, the last ones without the mirror', () => {
  assert.equal(DaggerSolid.levels.length, 5);
  assert.ok(DaggerSolid.levels[0].mirror && !DaggerSolid.levels.at(-1).mirror);
  DaggerSolid.levels.slice(1).forEach((level, index) => assert.ok(level.size <= DaggerSolid.levels[index].size));
});

test('the camera stays above the ground and the target is never behind it at the hit', () => solid(({ setup }) => {
  for (let i = 0; i < 9; i++) foe(setup, 90 + i * 26, (i % 3) * 60 - 60, { tier: ['common', 'elite', 'legend'][i % 3] });
  press(setup);
  const watch = (scene) => {
    const eye = scene.view?.picture.eye;
    if (!eye) return;
    assert.ok([...eye.at, ...eye.forward].every(Number.isFinite));
    assert.ok(eye.at[1] > 0.3, `below the ground ${eye.at}`);
  };
  play(setup, watch);
  const scene = last(setup);
  const { picture } = scene.view;
  play(setup, watch);
  const { land } = LAST_LINK_SCRIPT.beats;
  [land + 0.01, land + 0.2, land + 0.6].forEach((time) => {
    const seen = picture.see(time, scene.shown).project(picture.ground.place(scene.target, 0.8));
    assert.ok(seen.depth > 2 && seen.x > 200 && seen.x < 1080 && seen.y > 90 && seen.y < 630, `${time}: ${seen.x} ${seen.y}`);
  });
}));

test('the shadows strike one after another in 3D, twelve of them after four combos', () => solid(({ setup, player }) => {
  press(setup);
  const scene = last(setup, () => { player.cuts.row.finished = 4; });
  const { play: acting } = scene.view.picture;
  const { volley, face } = LAST_LINK_SCRIPT.beats;
  assert.equal(acting.shades(volley[0] - 0.02).length, 12);
  const reach = (time) => acting.shades(time).map(({ at }) => Math.hypot(at[0] - acting.heart[0], at[2] - acting.heart[2]));
  const home = reach(volley[0] - 0.001);
  volley.forEach((at, index) => assert.equal(reach(at + 0.03).filter((far) => home.every((one) => Math.abs(one - far) > 0.5)).length > 0, true, `${index}`));
  const moving = (at) => acting.dancers.filter(({ hitsAt }) => hitsAt <= at).length;
  assert.deepEqual(volley.map((at) => moving(at + 1e-6)), volley.map((_, index) => index + 1));
  assert.ok(acting.shades(face + 0.2).length === 0, 'gone before the close look ends');
  play(setup);
}));

test('both play in 3D against Zen', () => solid(({ setup, enemy, player }) => {
  Object.assign(player, { x: enemy.x - 150, y: enemy.y });
  run(setup.game, TICK);
  assert.ok(press(setup).view);
  play(setup);
  assert.ok(player.domain && enemy.held);
  const before = enemy.hp;
  assert.ok(last(setup).view);
  play(setup);
  assert.ok(enemy.hp < before);
}, { make: () => zenRoom(1, { classId: 'dagger', level: 80, path: STEPS.umbra }) }));

test('the score of Last Link is silent before the hit, and the hit is its loudest moment', () => {
  const { land, shatter } = LAST_LINK_SCRIPT.beats;
  const [{ scene, release }] = LAST_LINK_SCORES;
  assert.ok(scene.seconds >= LAST_LINK_SCRIPT.beats.end);
  const loud = (layer) => (Array.isArray(layer.gain) ? Math.max(...layer.gain.map(([, value]) => value)) : layer.gain ?? 1);
  const starts = scene.layers.filter(({ at }) => at >= land - DAGGER_SCENES.last.silence && at < land - 1e-6);
  assert.deepEqual(starts, [], 'nothing starts in the silence');
  scene.layers.filter(({ at }) => at < land - 0.2).forEach((layer) => {
    if (layer.length) assert.ok(layer.at + layer.length <= land - DAGGER_SCENES.last.silence + 0.03, `${layer.clip ?? layer.kind} ends before the silence`);
  });
  const sum = (from, to) => scene.layers.filter(({ at }) => at >= from && at < to).reduce((total, layer) => total + loud(layer), 0);
  assert.ok(sum(land - 0.001, land + 0.05) > 1.5 * sum(shatter - 0.01, shatter + 0.05));
  assert.ok(release.at > land);
});

test('the shadows are built once and only moved, so a frame rebuilds nobody but the player', () => solid(({ setup }) => {
  const scene = last(setup);
  const { hero, statues } = scene.view.picture;
  const real = hero.ready;
  let built = 0;
  hero.ready = (...args) => {
    built++;
    return real.apply(hero, args);
  };
  const { stand, land } = LAST_LINK_SCRIPT.beats;
  let most = 0;
  play(setup, ({ view }) => {
    if (view.clock > stand[0] && view.clock < land + 0.1) most = Math.max(most, built);
    built = 0;
  });
  assert.ok(most > 0 && most <= 4, `${most}`);
  assert.ok(statues.shapes.every(({ solids }) => solids.length > 0 && solids.length <= 6));
}));

test('a statue stands in the pose of its strike, as large as the player', () => solid(({ setup }) => {
  const scene = last(setup);
  const { hero, statues } = scene.view.picture;
  assert.deepEqual([...new Set(statues.shapes.map(({ id }) => id))].sort(), ['backstab', 'behind', 'left', 'reel', 'right', 'rush']);
  statues.shapes.forEach(({ box }) => {
    assert.ok(box.low[1] > -0.2 * hero.size && box.high[1] > 1.8 * hero.size && box.high[1] < 4 * hero.size, `${box.low} ${box.high}`);
    assert.ok(box.low[2] < -1.2 * hero.size);
  });
}));
