import test from 'node:test';
import assert from 'node:assert/strict';
import { newRun } from './helpers/headless.mjs';
import { CONFIG } from '../data/config.js';
import { CLASSES } from '../data/classes.js';
import { CLASS_LOOKS } from '../data/classLooks.js';
import { DAGGER_FIGURES } from '../data/dagger/figure.js';
import { KATANA_FIGURES } from '../data/katana/figure.js';
import { REAPER_FIGURES } from '../data/reaper/figure.js';
import { ClassSystem } from '../systems/ClassSystem.js';

const luminance = (hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255)
  .map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4))
  .reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0);

test('every upgraded class has its own look, and no look is left over', () => {
  const ids = [...new Set(CLASSES.flatMap(({ paths }) => paths.flatMap((branch) => ClassSystem.fullPaths(branch, 3).flat())))];
  const first = CLASSES.map(({ id }) => id).filter((id) => CLASS_LOOKS[id]);
  assert.deepEqual(Object.keys(CLASS_LOOKS).sort(), [...ids, ...first].sort());
  const { outlineColor } = CONFIG.player;
  const bodies = ids.map((id) => CLASS_LOOKS[id].color);
  assert.equal(new Set([...bodies, ...CLASSES.map(({ color }) => color)]).size, bodies.length + CLASSES.length);
  assert.ok(Object.entries(CLASS_LOOKS).every(([id, look]) => look.accent && (look.weapon || KATANA_FIGURES[id] || REAPER_FIGURES[id] || DAGGER_FIGURES[id]) && luminance(look.edge ?? look.color) > luminance(outlineColor)));
  assert.deepEqual(Object.entries(CLASS_LOOKS).filter(([, look]) => look.edge).map(([id, { edge }]) => [id, edge]), [['umbra', DAGGER_FIGURES.umbra.ink]]);
});

test('only the special classes are dressed before the first upgrade', () => {
  assert.deepEqual(CLASSES.map(({ id }) => id).filter((id) => CLASS_LOOKS[id]), []);
  assert.ok(KATANA_FIGURES.base && REAPER_FIGURES.base && DAGGER_FIGURES.base);
});

test('the look changes at major upgrades only, and never changes size or reach', () => {
  for (const classDef of CLASSES) {
    const { player } = newRun(classDef.id).currentState;
    const { radius, reach, color } = player;
    assert.equal(player.look?.look, CLASS_LOOKS[classDef.id]);
    for (const full of classDef.paths.flatMap((branch) => ClassSystem.fullPaths(branch, 3))) {
      for (const length of [1, 2, 3]) {
        const path = full.slice(0, length);
        player.setPath(path, 0);
        const { look } = player.look;
        assert.equal(look, CLASS_LOOKS[path.at(-1)]);
        player.setPath(path, 4);
        assert.equal(player.look.look, look);
        assert.deepEqual([player.radius, player.reach], [radius, reach]);
        player.render(document.createElement('canvas').getContext('2d'), 0);
      }
    }
    player.setPath([]);
    assert.equal(player.color, color);
  }
});
