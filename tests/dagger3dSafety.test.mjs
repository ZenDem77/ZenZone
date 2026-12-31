import test from 'node:test';
import assert from 'node:assert/strict';
import { quietly } from './helpers/solid.mjs';
import { DaggerSolid } from '../cinematics/dagger/solid/DaggerSolid.js';
import { LAST_LINK_SCRIPT } from '../data/dagger/solid.js';
import { Comfort } from '../systems/Comfort.js';
import { TICK, HUGE, close, last, play, press, solid } from './helpers/dagger3d.mjs';

test('when the 3D fails, the 2D goes on from the same moment', () => {
  const harms = [(scene) => { scene.view.picture.render = () => { throw new Error('broken'); }; }, (scene) => { Object.defineProperty(scene.view.picture, 'lost', { get: () => true }); }];
  const moments = [0.5, LAST_LINK_SCRIPT.beats.land, LAST_LINK_SCRIPT.beats.shatter - 0.05];
  harms.forEach((harm) => moments.forEach((moment) => solid(({ setup, player, enemy, game }) => quietly(() => {
    press(setup);
    const scene = last(setup, () => { player.cuts.row.finished = 4; });
    let landed = 0;
    const { land } = player.ultimate.last;
    player.ultimate.last.land = function counted(...given) { landed++; return land.apply(this, given); };
    let before = null;
    play(setup, (now, frame) => {
      if (before === null && now.view === null) before = now.time;
      if (frame === Math.round(moment / TICK)) {
        const { time } = now;
        harm(scene);
        now.checked = time;
      }
    });
    assert.equal(scene.view, null);
    close(before, scene.checked, 0.08, 'goes on where it was');
    assert.equal(landed, 1);
    assert.ok(enemy.hp < HUGE);
    assert.equal(player.domain, null);
    assert.equal(game.ultimates.picture, null);
    assert.equal(game.sharpness, 1);
  }))));
});

test('never more than 3 full flashes in a second, at every quality level', () => DaggerSolid.levels.forEach((level) => [false, true].forEach((reduced) => solid(({ setup, game }) => {
  Comfort.reduceFlashes = reduced;
  game.ultimates.picture.tune(level);
  const bright = [];
  const watch = (scene) => {
    const flash = scene.flash();
    const lens = scene.view?.covers ? scene.view.picture.play.brightness(scene.view.clock) : 1;
    if (reduced) assert.ok(flash <= 0.25);
    bright.push(flash > 0.2 || lens > 1.6);
  };
  press(setup);
  play(setup, watch);
  last(setup, () => { setup.player.cuts.row.finished = 4; });
  play(setup, watch);
  const starts = bright.flatMap((lit, index) => (lit && !bright[index - 1] ? [index * TICK] : []));
  starts.forEach((start) => assert.ok(starts.filter((at) => at >= start && at < start + 1).length <= 3));
}))));
