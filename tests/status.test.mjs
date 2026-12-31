import test from 'node:test';
import assert from 'node:assert/strict';
import { TOTEM_BREAK } from '../data/items.js';
import { newRun } from './helpers/headless.mjs';
import { CLASSES } from '../data/classes.js';
import { STATUS_EFFECTS } from '../data/statusEffects.js';
import { ClassSystem } from '../systems/ClassSystem.js';
import { StatusSystem } from '../systems/StatusSystem.js';
import { TutorialText } from '../tutorial/TutorialText.js';

const arena = (finalId) => {
  const classDef = CLASSES.find((entry) => entry.paths.some(({ finals }) => finals.some(({ id }) => id === finalId)));
  const game = newRun(classDef.id);
  const state = game.currentState;
  Object.assign(state, { enemies: [], camps: null });
  state.water.inWater = () => false;
  const { player } = state;
  player.levelCap = 100;
  player.level = 80;
  player.setPath(classDef.paths.flatMap((branch) => ClassSystem.fullPaths(branch, 3)).find((path) => path.includes(finalId)));
  player.hp = player.maxHp;
  return { state, player, clock: game.clock };
};

const CASES = {
  lucky: ['dawnbringer', ({ state }) => { state.game.run.lucky = true; }],
  poison: ['dawnbringer', ({ player, clock }) => player.poison.add(clock)],
  heal: ['dawnbringer', ({ player, clock }) => player.healSkill.start(clock)],
  oathguard: ['dawnbringer', ({ state, player, clock }) => player.passive.onDefense(clock, state)],
  aegis: ['dawnbringer', ({ state, player, clock }) => player.pathSkill.activate(clock, state)],
  lastDawn: ['dawnbringer', ({ player, clock }) => player.ultimate.empower(clock)],
  bloodrage: ['warbringer', ({ player }) => { player.hp = player.maxHp * 0.5; }],
  galeStep: ['stormlord', ({ state, player, clock }) => player.pathSkill.activate(clock, state, { x: 1, y: 0 })],
  greatHunt: ['wildSovereign', ({ player, clock }) => player.ultimate.empower(clock)],
  fallingMountain: ['titanWarden', ({ player, clock }) => player.ultimate.empower(clock)],
  oneHeart: ['wildheart', ({ player, clock }) => player.ultimate.empower(clock)],
  unbroken: ['kensei', ({ state, player, clock }) => player.passive.onDefense(clock, state)],
  eyeOfTheStorm: ['stormlord', ({ player, clock }) => player.ultimate.empower(clock)],
  hysterics: ['death', ({ player, clock }) => player.passive.onFinish(clock)],
  agonyDivine: ['death', ({ state, player, clock }) => player.ultimate.land(clock, state)],
  secondShadow: ['umbra', ({ state, player, clock }) => player.passive.send(clock, state)],
  secondShadowRests: ['umbra', ({ player, clock }) => { player.passive.readyAt = clock + player.passive.settings.rest; }],
  liveWire: ['umbra', ({ state, player, clock }) => player.liveWire.call(clock, state)],
  liveWireFade: ['umbra', ({ state, player, clock }) => {
    player.liveWire.call(clock, state);
    player.liveWire.fade(clock, state);
  }],
  nowhereToRun: ['umbra', ({ state, player, clock }) => player.ultimate.land(clock, state)],
  worseAndWorse: ['death', ({ state, player, clock }) => player.worseAndWorse.onFinish(clock, state)],
  notDoneYet: ['death', ({ player, clock }) => { player.notDoneYet.readyAt = clock + player.notDoneYet.settings.rest; }],
  totem: ['astralHunter', ({ player }) => player.inventory.add('totem', 1)],
  totemRest: ['astralHunter', ({ player, clock }) => { player.inventory.add('totem', 1); player.totem.readyAt = clock + TOTEM_BREAK.rest; }],
  stun: ['astralHunter', ({ player, clock }) => Object.assign(player, { staggeredUntil: clock + 1, staggerDuration: 1 })],
  chilled: ['astralHunter', ({ state }) => { state.groundSpeed = () => 0.6; }],
  wading: ['astralHunter', ({ state }) => { state.water.inWater = () => true; }],
};

test('every status effect shows only while it is active, with its numbers filled in', () => {
  assert.deepEqual(Object.keys(CASES).sort(), Object.keys(STATUS_EFFECTS).sort());
  for (const [id, [finalId, start]] of Object.entries(CASES)) {
    const scene = arena(finalId);
    const { state, player, clock } = scene;
    assert.deepEqual(StatusSystem.collect(player, state, clock), [], `${id} before`);
    start(scene);
    const [status, ...others] = StatusSystem.collect(player, state, clock);
    assert.equal(status.id, id);
    assert.equal(others.length, 0);
    assert.ok(status.glyph?.length > 0, `${id} has a symbol`);
    for (const simple of [false, true]) assert.doesNotMatch(TutorialText.pick(status.text, simple, status.values), /[{}]|NaN|undefined/, id);
    if (status.remaining === undefined) continue;
    assert.ok(Math.abs(status.remaining - status.duration) < 1e-6, id);
    assert.deepEqual(StatusSystem.collect(player, state, clock + status.duration).map((entry) => entry.id), id === 'totemRest' ? ['totem'] : [], `${id} after`);
  }
});

test('hovering finds the icon under the mouse and nothing past the last one', () => {
  const { statusBar } = arena('dawnbringer').state;
  assert.equal(statusBar.indexAt(statusBar.position(1), 3), 1);
  assert.equal(statusBar.indexAt(statusBar.position(3), 3), null);
  assert.equal(statusBar.indexAt({ x: 0, y: 0 }, 3), null);
});
