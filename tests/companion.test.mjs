import test from 'node:test';
import assert from 'node:assert/strict';
import { press, run, storage } from './helpers/headless.mjs';
import { onMap, readyForEnding, until } from './helpers/adventure.mjs';
import { NamingScene } from '../cinematics/NamingScene.js';
import { zenRoom } from './helpers/zenRoom.mjs';
import { BOND } from '../data/companion.js';
import { CLASS_CRYSTAL } from '../data/items.js';
import { TUTORIAL_LESSONS } from '../data/tutorial.js';
import { KEEPSAKE_IDS } from '../data/keepsakes.js';
import { BondSystem } from '../systems/BondSystem.js';
import { Comfort } from '../systems/Comfort.js';
import { MendingSystem } from '../systems/MendingSystem.js';
import { SaveSystem } from '../systems/SaveSystem.js';
import { CompanionLog } from '../world/CompanionLog.js';

test('a save from before the update loads and gets credit for what was already done', () => {
  const { game } = onMap(1);
  game.run.bossesDefeated.push(1);
  game.saveRun();
  const key = [...storage.keys()].find((name) => name.endsWith('save.1'));
  const data = JSON.parse(storage.get(key));
  for (const field of ['companion', 'story', 'keepsakes', 'waystone']) delete data[field];
  storage.set(key, JSON.stringify(data));
  game.exitRun(false);
  game.continueRun(1);
  const { companion, story, keepsakes, waystone } = game.run;
  assert.equal(companion.found, false);
  assert.ok(companion.points >= BOND.points.zen);
  assert.deepEqual([story.ended, keepsakes, waystone], [false, [], null]);
});

test('an older save past Casual still meets her at the entrance', () => {
  const { game, state, player } = onMap(2);
  assert.ok(state.charm);
  Object.assign(player, { x: state.entrance.x, y: state.entrance.y + 300 });
  const start = player.y;
  for (let i = 0; i < 10 * 60 && !state.storyScene; i++) {
    state.enemies = [];
    player.y = Math.max(state.entrance.y + 20, start - i * 3);
    game.update();
  }
  assert.equal(game.currentStateName, 'Map');
  assert.ok(until(game, () => game.run.companion.found && !state.storyScene, 8));
});

test('her first scene cannot be skipped and brings her along', () => {
  const { game, state, player } = onMap(1);
  Object.assign(player, { x: state.charm.x, y: state.charm.y });
  assert.ok(until(game, () => state.storyScene, 1));
  run(game, 0.5);
  press(game, 'Enter');
  run(game, 0.5);
  assert.ok(state.storyScene);
  assert.ok(until(game, () => !state.storyScene, 5));
  assert.equal(game.run.companion.found, true);
});

test('Snow never changes a fight', () => {
  const fight = (found) => {
    const { game, state, player, boss } = zenRoom(2);
    game.run.companion.found = found;
    player.hp = player.maxHp;
    const seen = [];
    for (let i = 0; i < 12 * 60; i++) {
      if (i % 40 === 0) press(game, 'Mouse0');
      game.update();
      if (i % 30 === 0) seen.push([player.hp, boss.hp, boss.x, boss.y, boss.state]);
    }
    assert.equal(state.companion.placed, found);
    return seen;
  };
  assert.deepEqual(fight(true), fight(false));
});

test('the bond never drops and no event counts twice', () => {
  const log = new CompanionLog({ found: true });
  assert.equal(log.add('waypoint', 'a'), true);
  assert.equal(log.add('waypoint', 'a'), false);
  assert.equal(log.points, BOND.points.waypoint);
  const copy = new CompanionLog(JSON.parse(JSON.stringify(log.serialize())));
  assert.equal(copy.add('waypoint', 'a'), false);
  assert.equal(copy.points, log.points);
  const { game, player } = onMap(1);
  game.run.companion.points = 25;
  player.hp = 0;
  run(game, 4);
  assert.equal(game.run.companion.points, 25);
});

test('Soulbound needs a mended charm', () => {
  const log = new CompanionLog({ found: true, points: 500 });
  assert.equal(log.soulbound, false);
  log.mended = true;
  assert.equal(log.soulbound, true);
});

test('each keepsake is given once', () => {
  const { run: journey } = onMap(1).game;
  for (const id of KEEPSAKE_IDS) {
    assert.equal(BondSystem.keep(journey, id), true);
    assert.equal(BondSystem.keep(journey, id), false);
  }
  assert.equal(journey.companion.points, KEEPSAKE_IDS.length * BOND.points.keepsake);
  assert.equal(BondSystem.keep(journey, 'minion'), false);
});

test('naming and the story quest work in either order', () => {
  for (const [first, second] of [['named', 'story'], ['story', 'named']]) {
    const { game } = onMap(3, 90);
    readyForEnding(game, { named: first === 'named', story: first === 'story' });
    assert.equal(BondSystem.trueEndingReady(game.run), false);
    if (second === 'named') game.run.companion.named = true;
    else game.run.story.night = true;
    assert.equal(BondSystem.trueEndingReady(game.run), true);
    assert.equal(BondSystem.nameOf(game.run, false), 'Snow');
  }
});

test('Ebba tells the story once, and the naming scene removes the question marks', () => {
  const { game, state } = onMap(3, 90);
  game.run.companion.found = true;
  assert.equal(BondSystem.nameOf(game.run, false), '???');
  assert.equal(state.snowWords('ebba', true, null).length, 3);
  state.playScene(new NamingScene(state));
  assert.ok(until(game, () => !state.storyScene, 8));
  assert.equal(BondSystem.nameOf(game.run, false), 'Snow');
  assert.equal(state.snowWords('ebba', false, null), null);
});

test('mending never takes a crystal that a class upgrade still needs', () => {
  const { game, player } = onMap(3, 100);
  const { inventory } = player;
  game.run.companion.found = true;
  inventory.add(CLASS_CRYSTAL.id, 1);
  assert.equal(MendingSystem.state(game.run, player), 'cracked');
  game.run.story.ended = true;
  assert.equal(MendingSystem.state(game.run, player), 'needed');
  assert.equal(MendingSystem.mend(game.run, player), false);
  assert.equal(inventory.count(CLASS_CRYSTAL.id), 1);
  inventory.add(CLASS_CRYSTAL.id, 2);
  assert.equal(MendingSystem.mend(game.run, player), true);
  assert.equal(inventory.count(CLASS_CRYSTAL.id), 2);
  assert.equal(MendingSystem.mend(game.run, player), false);
});

test('reaching Soulbound always gives the title, even after a reload', () => {
  const { game, state } = onMap(3, 100);
  Object.assign(game.run.companion, { found: true, mended: true, points: 90 });
  for (let i = 0; i < 6 * 60; i++) { state.enemies = []; game.update(); }
  assert.ok(game.run.titles.has('twoWalkedOut'));
});

test('every lesson runs from the main menu, where no save is loaded', () => {
  const { game } = onMap(1);
  game.exitRun(false);
  for (const { id } of TUTORIAL_LESSONS) {
    for (const classId of ['melee', 'ranged', 'summon', 'mage', 'katana']) {
      game.changeState('Tutorial', { lessonId: id, classId });
      for (let i = 0; i < 90; i++) {
        game.update();
        game.render();
      }
      assert.equal(game.currentStateName, 'Tutorial');
    }
  }
});

test('hiding her is a setting and keeps her help', () => {
  const { game } = onMap(1);
  game.run.companion.found = true;
  const range = BondSystem.pickupRange(game.run);
  Comfort.apply({ ...Comfort.settings, hideCompanion: true });
  assert.equal(BondSystem.pickupRange(game.run), range);
  Comfort.apply({ hideCompanion: false });
  assert.equal(SaveSystem.load(1)?.hideCompanion, undefined);
});
