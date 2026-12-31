import test from 'node:test';
import assert from 'node:assert/strict';
import { STEPS, arena, foe, near, pressE, run, wait } from './helpers/dagger.mjs';
import { recorder } from './helpers/recorder.mjs';
import { quietly } from './helpers/solid.mjs';
import { TICK, solid } from './helpers/dagger3d.mjs';
import { DAGGER_SLIP } from '../data/dagger/slip.js';
import { SLIP_SCRIPT } from '../data/dagger/solid.js';
import { SlipScene } from '../cinematics/dagger/SlipScene.js';
import { SkillCast } from '../cinematics/casts/SkillCast.js';
import { Comfort } from '../systems/Comfort.js';

const { beats } = DAGGER_SLIP;
const coming = (enemy, type) => {
  Object.assign(enemy, { attackType: type, attackStyle: 'slash', state: 'chasing' });
  enemy.beginWindup();
};
const slipping = (setup, type = 'red') => {
  const enemy = setup.enemy ?? foe(setup, 110);
  coming(enemy, type);
  const from = { x: setup.player.x, y: setup.player.y, clock: setup.game.clock };
  pressE(setup);
  run(setup.game, TICK);
  return { enemy, from, scene: setup.state.ultimateScene };
};
const play = (setup, watch = () => {}) => {
  let frames = 0;
  for (; setup.state.ultimateScene && frames < 400; frames++) {
    watch(setup.state.ultimateScene);
    run(setup.game, TICK);
    setup.game.render();
  }
  return frames * TICK;
};

test('E against a red or gold attack plays the short scene, a normal throw does not', () => {
  for (const type of ['red', 'gold']) {
    const setup = arena(STEPS.stormbound);
    assert.ok(slipping(setup, type).scene instanceof SlipScene, type);
    assert.ok(beats.end >= 1.4 && beats.end <= 1.7);
    assert.ok(near(play(setup), beats.end, 0.05));
  }
  const setup = arena(STEPS.stormbound);
  foe(setup, 110);
  pressE(setup);
  run(setup.game, TICK);
  assert.equal(setup.state.ultimateScene, null);
  assert.ok(setup.state.skillCast instanceof SkillCast);
});

test('time stands still in the scene, and the slip gives the same as before', () => {
  const setup = arena(STEPS.stormbound);
  const { player, game } = setup;
  const { enemy, from } = slipping(setup);
  const { clock } = game;
  assert.equal(enemy.state, 'staggered');
  assert.equal(player.passive.clones.length, 1);
  assert.equal(player.pathSkill.chain, null, 'the chain holds only at the end');
  const hp = enemy.hp;
  play(setup);
  assert.ok(game.clock - clock < 0.05, `${game.clock - clock}`);
  assert.equal(player.pathSkill.target, enemy);
  assert.ok(enemy.hp < hp);
  assert.ok((player.x - enemy.x) * (from.x - enemy.x) < 0, 'not behind the enemy');
  assert.equal(player.string.opener?.kind ?? player.string.armed?.id ?? 'reel', 'reel');
  assert.equal(player.hp, player.maxHp);
});

test('a scene that is cut short still gives everything once', () => {
  for (const seconds of [0.05, beats.appear + 0.05, beats.land + 0.05]) {
    const setup = arena(STEPS.stormbound);
    const { enemy } = slipping(setup);
    const hp = enemy.hp;
    wait(setup, seconds);
    setup.state.endUltimate();
    assert.equal(setup.player.pathSkill.target, enemy, `${seconds}`);
    const lost = hp - enemy.hp;
    assert.ok(lost > 0);
    assert.equal(setup.player.body.acted, null);
    setup.state.exit();
    assert.equal(hp - enemy.hp, lost);
  }
});

test('the player is gone in the smoke, then stands behind the enemy, and the order is right', () => {
  const setup = arena(STEPS.stormbound);
  const { scene, enemy } = slipping(setup);
  const seen = [];
  const played = [];
  setup.game.audio.play = (name) => { played.push([name, scene.time]); };
  play(setup, (now) => seen.push([now.time, now.hidesPlayer(), setup.player.x > enemy.x]));
  const at = (time) => seen.find(([when]) => when >= time);
  assert.equal(at(0)[1], false);
  assert.equal(at((beats.vanish + beats.appear) / 2)[1], true);
  assert.deepEqual(at(beats.appear + 0.05).slice(1), [false, true]);
  const names = played.map(([name]) => name);
  DAGGER_SLIP.cues.forEach(({ sound }) => assert.ok(names.includes(sound), sound));
  const breaks = played.filter(([name]) => ['shackleLock', 'slipBreak'].includes(name));
  assert.ok(breaks.length > 0 && breaks.every(([, time]) => near(time, beats.land, 0.05)));
  assert.ok(played.every(([, time]) => time <= beats.crawl[1] || time >= beats.land - 0.03), 'the silence before the break is not silent');
});

test('the attack passes in its own color, and the picture is right at every moment', () => {
  for (const type of ['red', 'gold']) {
    const setup = arena(STEPS.stormbound);
    const { scene } = slipping(setup, type);
    assert.equal(scene.tone, DAGGER_SLIP.tones[type]);
    while (setup.state.ultimateScene) {
      const ctx = recorder();
      scene.renderUnder(ctx);
      scene.renderOver(ctx);
      run(setup.game, TICK);
    }
  }
});

test('in 3D the same moment plays for the same time, and falls back to 2D when it fails', () => {
  const make = () => arena(STEPS.stormbound);
  solid(({ setup, enemy }) => {
    const { scene } = slipping({ ...setup, enemy }, 'gold');
    assert.ok(scene.view, 'no 3D');
    let covered = 0;
    assert.ok(near(play(setup, (now) => { covered += now.covers ? TICK : 0; }), beats.end, 0.05));
    assert.ok(covered > 1, `${covered}`);
    assert.equal(setup.player.pathSkill.target, enemy);
  }, { make });
  solid(({ setup, enemy }) => quietly(() => {
    const { scene } = slipping({ ...setup, enemy });
    wait(setup, 0.4);
    scene.view.picture.render = () => { throw new Error('broken'); };
    play(setup);
    assert.equal(scene.view, null);
    assert.equal(setup.player.pathSkill.target, enemy);
    assert.equal(setup.game.sharpness, 1);
  }), { make });
  solid(({ setup, enemy }) => { assert.equal(slipping({ ...setup, enemy }).scene.view, null); }, { make, flat: true });
});

test('3D and 2D share their beats, and the 3D works for Umbra next to the ultimates', () => {
  for (const name of ['vanish', 'appear', 'land', 'end']) assert.equal(SLIP_SCRIPT.beats[name], beats[name], name);
  solid(({ setup, enemy }) => assert.ok(slipping({ ...setup, enemy }).scene.view));
});

test('at most one flash, and a soft one with Reduced Flashes', () => {
  for (const reduced of [false, true]) {
    const setup = arena(STEPS.stormbound);
    Comfort.reduceFlashes = reduced;
    slipping(setup);
    const lit = [];
    play(setup, (scene) => lit.push(scene.flash()));
    Comfort.reduceFlashes = false;
    assert.equal(lit.filter((value, index) => value > 0.05 && !(lit[index - 1] > 0.05)).length, reduced ? lit.some((value) => value > 0.05) ? 1 : 0 : 1);
    if (reduced) assert.ok(Math.max(...lit) <= 0.25);
  }
});
