import test from 'node:test';
import assert from 'node:assert/strict';
import { REAPER_SCYTHES } from '../data/reaper/scythe.js';
import { ScytheShape } from '../entities/reaper/ScytheShape.js';
import { ScytheModel } from '../cinematics/worldEnd/solid/shapes/ScytheModel.js';
import { Shapes } from '../cinematics/worldEnd/solid/shapes/Shapes.js';

const LOOKS = ['base', 'laughing', 'psycho', 'death'].map((id) => REAPER_SCYTHES[id]);
const numbers = (points) => points.flat().every(Number.isFinite);

test('the scythe grows with every class', () => {
  const size = ({ blade, pole }) => [blade.reach, blade.thick, blade.bones, blade.thorn, pole.spine[1] - pole.spine[0]];
  LOOKS.slice(1).forEach((look, index) => size(look).forEach((value, part) => assert.ok(value > size(LOOKS[index])[part] || (part === 4 && value >= size(LOOKS[index])[part]))));
});

test('the solid scythe is not built inside out', () => {
  const mesh = ScytheModel.card(ScytheShape.joint(REAPER_SCYTHES.death), 20, 0.1);
  for (let start = 0; start < mesh.length; start += 18) {
    const [a, b, c] = [0, 6, 12].map((step) => mesh.slice(start + step, start + step + 3));
    const [p, q] = [b, c].map((point) => point.map((value, axis) => value - a[axis]));
    const across = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
    assert.ok(across.reduce((sum, value, axis) => sum + value * mesh[start + 3 + axis], 0) > 0);
  }
});

test('the bones on the shaft leave both hands a plain grip', () => {
  LOOKS.forEach((look) => ScytheShape.poleBones(look).forEach(({ outline }) => assert.ok(Math.min(...outline.map(([x]) => x)) > 0)));
});

test('every part of every scythe can be built as a solid shape', () => {
  LOOKS.forEach((look) => {
    const outlines = [ScytheShape.blade(look), ScytheShape.blade(look, 0.62), ScytheShape.joint(look), ScytheShape.spike(look), ...ScytheShape.bladeBones(look).map(({ outline }) => outline), ...ScytheShape.poleBones(look).map(({ outline }) => outline), ...(look.second ? [ScytheShape.second(look).outline] : [])];
    outlines.forEach((outline) => {
      assert.ok(numbers(outline));
      const card = Shapes.card(outline, 1);
      assert.ok(card.length > 0 && card.every(Number.isFinite));
    });
    assert.deepEqual(ScytheShape.tip(look).map(Math.round), [look.head - look.blade.back, look.blade.reach]);
  });
});
