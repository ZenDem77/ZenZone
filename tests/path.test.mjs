import test from 'node:test';
import { WorldTrip } from '../systems/WorldTrip.js';
import assert from 'node:assert/strict';
import { run } from './helpers/headless.mjs';
import { onMap, until } from './helpers/adventure.mjs';
import { CHARACTER_TABS, JOURNAL_TABS } from '../data/characterTabs.js';
import { DUNGEON_THEMES, GATE_RULES } from '../data/dungeons.js';
import { GUIDE_MOMENTS } from '../data/guide.js';
import { CLASS_CRYSTAL } from '../data/items.js';
import { PATH_HINTS } from '../data/pathHints.js';
import { BondSystem } from '../systems/BondSystem.js';

const step = ({ game, state }) => { state.enemies = []; game.update(); };
const atDoor = (setup) => {
  const { state, player } = setup;
  Object.assign(player, { x: state.entrance.x, y: state.entrance.y });
  for (let i = 0; i < 60 && setup.game.currentState === state; i++) step(setup);
};
const chimes = (state) => state.mapMarkers().filter(({ type }) => type === 'chime');
const openPages = (game) => {
  const state = game.currentState;
  const pagesOf = (screen) => {
    const ids = screen.tabs.map(({ definition }) => definition.id);
    screen.close();
    run(game, 1);
    return ids;
  };
  state.openCharacterScreen();
  const character = pagesOf(state.characterScreen);
  state.openJournal();
  return { character, journal: pagesOf(state.journal), showsTitles: state.journal.portrait.showsTitles };
};

test('on Casual the door stays quiet until she is found, and the map then shows where something chimes', () => {
  const setup = onMap(1);
  const { game, state, player } = setup;
  assert.equal(chimes(state).length, 0);
  atDoor(setup);
  assert.equal(game.currentStateName, 'Map');
  assert.equal(state.storyScene, null);
  assert.equal(chimes(state).length, 1);
  game.render();
  Object.assign(player, { x: state.charm.x, y: state.charm.y });
  assert.ok(until(game, () => game.run.companion.found && !state.storyScene, 10));
  assert.equal(chimes(state).length, 0);
  atDoor(setup);
  assert.equal(game.currentStateName, 'BossRoom');
});

test('the mark on the map survives a save', () => {
  const setup = onMap(1);
  setup.player.levelCap = 20;
  atDoor(setup);
  assert.ok(setup.game.exitRun(true));
  assert.ok(setup.game.continueRun(1));
  assert.equal(chimes(setup.game.currentState).length, 1);
});

test('the charm can always be walked to from the start', () => {
  const { state, player } = onMap(1);
  const { map, charm } = state;
  const size = 20;
  const key = (x, y) => `${x},${y}`;
  const start = [Math.round(map.center.x / size), Math.round(map.center.y / size)];
  const seen = new Set([key(...start)]);
  const queue = [start];
  let reached = false;
  while (queue.length > 0 && !reached) {
    const [x, y] = queue.shift();
    reached = Math.hypot(x * size - charm.x, y * size - charm.y) <= size;
    for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
      if (seen.has(key(nx, ny)) || map.blocksEntity({ x: nx * size, y: ny * size, radius: player.radius })) continue;
      seen.add(key(nx, ny));
      queue.push([nx, ny]);
    }
  }
  assert.ok(reached);
});

test('on Challenger the door stays quiet until Matt’s keepsake is found, and every gate leads to him', () => {
  const setup = onMap(2, 40);
  const { game, state } = setup;
  game.run.companion.found = true;
  state.charm = null;
  atDoor(setup);
  assert.equal(game.currentStateName, 'Map');
  for (let round = 0; round < 15; round++) {
    game.run.gates.open = [];
    game.run.gates.waiting = [GATE_RULES.respawn];
    Object.assign(setup.player, state.map.center);
    for (let i = 0; i < 60 * 15 && game.run.gates.open.length === 0; i++) step(setup);
    assert.equal(game.run.gates.open.length, 1);
    assert.equal(DUNGEON_THEMES[game.run.gates.open[0].theme].boss, 'matt');
  }
  BondSystem.keep(game.run, 'matt');
  game.run.gates.open = [];
  game.run.gates.waiting = [GATE_RULES.respawn];
  for (let i = 0; i < 180; i++) step(setup);
  assert.equal(game.run.gates.open.length, 0);
  assert.ok(until(game, () => !state.storyScene, 12));
  state.enemies = [];
  atDoor(setup);
  assert.equal(game.currentStateName, 'BossRoom');
});

test('an old win cannot be used to walk past them, and Apex asks for nothing', () => {
  for (const [difficulty, meet] of [[1, (journey) => { journey.companion.found = true; }], [2, (journey) => BondSystem.keep(journey, 'matt')]]) {
    const { game, player } = onMap(difficulty);
    game.run.markBossDefeated();
    WorldTrip.begin(game, player);
    assert.equal(game.currentStateName, 'Map');
    assert.equal(game.run.difficulty, difficulty);
    meet(game.run);
    WorldTrip.begin(game, player);
    assert.equal(game.currentStateName, 'Crossing');
    assert.equal(game.run.difficulty, difficulty + 1);
  }
  const apex = onMap(3, 80);
  apex.game.run.companion.found = true;
  apex.state.charm = null;
  atDoor(apex);
  assert.equal(apex.game.currentStateName, 'BossRoom');
});

test('the first-run guide announces each page once it opens, and gates and towns when they appear', () => {
  const { game, state } = onMap(1);
  game.run.guide.skipped = false;
  const asked = () => new Set([...game.guide.queue.map(({ definition }) => definition.id), ...(game.guide.moment ? [game.guide.moment.definition.id] : []), ...game.run.guide.seen]);
  game.guide.triggers.observe(state);
  assert.ok(!['companionPage', 'titlesPage', 'classPage'].some((id) => asked().has(id)));
  game.run.companion.found = true;
  game.run.titles.earned.push('hunter');
  game.run.player.inventory.add(CLASS_CRYSTAL.id);
  game.guide.triggers.observe(state);
  assert.ok(['companionPage', 'titlesPage', 'classPage'].every((id) => asked().has(id)));
  const words = (id) => GUIDE_MOMENTS.find((moment) => moment.id === id).pages.map(({ text }) => text.standard).join(' ');
  assert.match(words('challenger'), /Dungeon gates/);
  assert.match(words('apex'), /villages.*Quests.*Memories/);
});

test('the hints never say that something is needed', () => {
  Object.values(PATH_HINTS).forEach(({ text }) => assert.doesNotMatch(Object.values(text).join(' '), /must|need|require|locked|first|before|cannot|can’t/i));
});

test('the character screen and the Journal only show pages that can be used, and never hide one that is in use', () => {
  const basic = ['stats', 'level', 'skills'];
  const { game } = onMap(1);
  assert.deepEqual(openPages(game), { character: basic, journal: ['inventory'], showsTitles: false });
  game.run.companion.found = true;
  game.run.titles.earned.push('hunter');
  game.run.player.inventory.add(CLASS_CRYSTAL.id);
  assert.deepEqual(openPages(game), { character: [...basic, 'class'], journal: ['inventory', 'companion', 'titles'], showsTitles: true });
  assert.deepEqual(openPages(onMap(2, 40).game), { character: [...basic, 'class'], journal: ['inventory', 'titles'], showsTitles: true });
  const apex = onMap(3, 80).game;
  apex.run.companion.found = true;
  const { character, journal } = openPages(apex);
  assert.deepEqual(character, CHARACTER_TABS.map(({ id }) => id).filter((id) => id !== 'scroll'));
  assert.deepEqual(journal, JOURNAL_TABS.map(({ id }) => id));
});
