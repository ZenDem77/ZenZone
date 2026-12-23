import test from 'node:test';
import assert from 'node:assert/strict';
import './helpers/headless.mjs';
import { CONFIG } from '../data/config.js';
import { CLASSES } from '../data/classes.js';
import { CLASS_LOOKS } from '../data/classLooks.js';
import { ENEMY_TIERS } from '../data/enemies.js';
import { CueFocusSystem } from '../systems/CueFocusSystem.js';

const toLab = (hex) => {
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255)
    .map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));
  const curve = (value) => (value > 0.008856 ? Math.cbrt(value) : 7.787 * value + 16 / 116);
  const x = curve((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047);
  const y = curve(0.2126 * r + 0.7152 * g + 0.0722 * b);
  const z = curve((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
};
const distance = (a, b) => Math.hypot(...toLab(a).map((value, index) => value - toLab(b)[index]));

test('players, enemies, attack colors and enemy HP stand out from the grass', () => {
  const { palette } = CONFIG.mapVisuals;
  const { telegraph, enemyHealthBar } = CONFIG.theme;
  const subjects = [...CLASSES.map(({ color }) => color), ...Object.values(CLASS_LOOKS).map(({ color }) => color), ...Object.values(ENEMY_TIERS).map(({ color }) => color), CONFIG.boss.color, telegraph.red, telegraph.gold, enemyHealthBar];
  for (const color of subjects) {
    for (const ground of [palette.grass, palette.grassLight]) assert.ok(distance(color, ground) >= 40, `${color} on ${ground}: ${distance(color, ground).toFixed(0)}`);
  }
});

test('map decorations keep away from the red and gold attack colors', () => {
  const { flowers, pinwheels, particles } = CONFIG.mapVisuals;
  const { red, gold } = CONFIG.theme.telegraph;
  for (const color of [...flowers.colors, flowers.centerColor, ...pinwheels.colors, pinwheels.hubColor, ...particles.leaves.colors]) {
    assert.ok(distance(color, red) >= 60 && distance(color, gold) >= 50, color);
  }
});

test('the backdrop darkens only while a colored attack cue is on screen', () => {
  const enemy = { alive: true, x: 100, y: 100, isFlashing: () => true };
  const world = { enemies: [enemy], projectiles: [], camera: { visibleBounds: () => ({ left: 0, top: 0, right: 1280, bottom: 720 }) } };
  const focus = new CueFocusSystem();
  focus.update(1, world);
  assert.equal(focus.opacity, CONFIG.feel.cueFocus.opacity);
  enemy.x = 5000;
  focus.update(1, world);
  assert.equal(focus.opacity, 0);
});
