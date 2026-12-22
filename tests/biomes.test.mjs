import test from 'node:test';
import assert from 'node:assert/strict';
import { newRun, run } from './helpers/headless.mjs';
import { AREAS } from '../data/areas.js';
import { BIOMES, BIOME_SHAPE } from '../data/biomes.js';
import { WEATHER } from '../data/weather.js';
import { AMBIENCE, LOOPS } from '../data/sounds.js';
import { CONFIG } from '../data/config.js';
import { WeatherSystem } from '../systems/WeatherSystem.js';

const onMap = (difficulty) => {
  const game = newRun();
  game.run.difficulty = difficulty;
  game.changeState('Map', { resume: true, rescale: true, player: game.run.player });
  const state = game.currentState;
  state.enemies = [];
  state.spawner.update = () => {};
  return { game, state };
};
const inside = { snow: { x: 1500, y: 1500 }, desert: { x: 7700, y: 5300 } };
const storm = (state) => state.weather.entries.forEach((entry) => Object.assign(entry, { level: entry.settings.cycle.strong, strong: true, left: 1000 }));

test('only Apex has biomes, and every biome has a look, grade, sounds and weather', () => {
  assert.deepEqual(AREAS.map((area) => (area.landscape?.biomes ?? []).map(({ id }) => id)), [[], [], ['snow', 'desert']]);
  const { state } = onMap(3);
  for (const [id, { weather, trees }] of Object.entries(BIOMES)) {
    const { look } = state.map.biomeAt(inside[id]);
    assert.equal(look.id, id);
    trees.forEach((species) => assert.ok(look.trees[species], species));
    assert.ok(CONFIG.mapVisuals.grades[id]);
    assert.ok(LOOPS[AMBIENCE[id].bed]);
    assert.ok(WEATHER[weather]);
  }
});

test('biomes leave the start and the entrance alone, never overlap, and grow their own trees', () => {
  const { map, entrance } = onMap(3).state;
  assert.equal(map.biomeAt(map.center), null);
  assert.equal(map.biomeAt(entrance), null);
  for (let x = 0; x <= map.width; x += 150) {
    for (let y = 0; y <= map.height; y += 150) assert.ok(map.biomes.filter((biome) => biome.weight({ x, y }) > 0).length < 2);
  }
  for (const biome of map.biomes) {
    const trees = map.landscape.trees.filter((tree) => biome.contains(tree));
    assert.ok(trees.length > 10);
    assert.ok(trees.every(({ species }) => biome.settings.trees.includes(species)));
  }
});

test('camps sit fully inside or outside a biome', () => {
  const { map } = onMap(3).state;
  for (const camp of map.landscape.camps) {
    for (const biome of map.biomes) assert.ok(Math.abs(biome.depth(camp)) > 120, `${camp.id} ${biome.id}`);
  }
});

test('snow falls only on the snowfield, sand only over the desert, and rain elsewhere', () => {
  const { state } = onMap(3);
  storm(state);
  const falling = (point) => state.weather.entries.filter((entry) => state.weather.strength(entry, point) > 0).map(({ kind }) => kind);
  assert.deepEqual(falling(inside.snow), ['snow']);
  assert.deepEqual(falling(inside.desert), ['sand']);
  assert.deepEqual(falling(state.map.center), ['rain']);
  assert.deepEqual(state.weather.beds(state.map.center), [{ name: 'rainfall', level: 1 }]);
  assert.deepEqual(state.weather.beds(inside.snow), []);
});

test('weather comes and goes within its limits, and snow never stops', () => {
  const { state } = onMap(3);
  const weather = new WeatherSystem(state.map, 'rain');
  const seen = new Map(weather.entries.map((entry) => [entry, []]));
  for (let i = 0; i < 8000; i++) {
    weather.update(0.1);
    seen.forEach((levels, entry) => levels.push(entry.level));
  }
  seen.forEach((levels, { settings }) => {
    assert.ok(Math.abs(Math.min(...levels) - settings.cycle.calm) < 1e-9);
    assert.equal(Math.max(...levels), settings.cycle.strong);
  });
  assert.ok(WEATHER.snow.cycle.calm > 0);
});

test('entering a biome changes the footsteps and announces it once, even along its edge', () => {
  const { game, state } = onMap(3);
  const shown = [];
  state.areaNotice.show = (text) => { if (text.includes('Frostveil')) shown.push(text); };
  assert.equal(state.soundscape, 'highland');
  const [snow] = state.map.biomes;
  const walk = (depth) => {
    let x = 0;
    while (snow.depth({ x, y: 1500 }) > depth) x += 2;
    Object.assign(state.player, { x, y: 1500 });
    game.update();
  };
  for (const depth of [90, 20, -20, 30, -40, 90]) walk(depth);
  assert.equal(shown.length, 1);
  assert.equal(AMBIENCE[state.soundscape].step, 'stepSnow');
  walk(-BIOME_SHAPE.enterDepth - 20);
  walk(90);
  assert.equal(shown.length, 2);
});

test('the smaller maps have no biome weather and still run', () => {
  const casual = onMap(1);
  assert.deepEqual(casual.state.weatherBeds(casual.state.player), []);
  run(casual.game, 0.5);
  const challenger = onMap(2);
  assert.equal(challenger.state.weather.entries.length, 0);
  run(challenger.game, 0.5);
});
