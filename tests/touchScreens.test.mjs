import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { newRun, run } from './helpers/headless.mjs';
import { apexVisit, standAt, until } from './helpers/moonglass.mjs';
import { CONFIG } from '../data/config.js';
import { SETTINGS_TABS } from '../data/settingsMenu.js';
import { TOUCH } from '../data/touch.js';
import { KeyGates } from '../systems/KeyGates.js';
import { SaveSystem } from '../systems/SaveSystem.js';
import { TouchMode } from '../systems/TouchMode.js';
import { TouchTargets } from '../systems/TouchTargets.js';
import { InventoryTab } from '../ui/character/InventoryTab.js';
import { SettingsPanel } from '../ui/settings/SettingsPanel.js';

const TICK = 1 / 60;
afterEach(() => {
  TouchMode.on = false;
  TouchTargets.clear();
});

const start = (classId = 'melee') => {
  const game = newRun(classId);
  TouchMode.on = true;
  const { touch } = game.input;
  const show = (seconds = TICK * 2) => {
    run(game, seconds);
    game.render();
  };
  const tap = ({ x, y, width = 0, height = 0 }) => {
    const point = { x: x + width / 2, y: y + height / 2 };
    touch.start(1, point);
    show();
    touch.end(1);
    show();
  };
  const swipe = (from, to) => {
    touch.start(1, from);
    for (let step = 1; step <= 10; step++) {
      touch.move(1, { x: from.x + ((to.x - from.x) * step) / 10, y: from.y + ((to.y - from.y) * step) / 10 });
      run(game, TICK);
    }
    touch.end(1);
    show();
  };
  return { game, touch, show, tap, swipe, state: game.currentState };
};

test('a menu button works when the finger lifts, not when it lands', () => {
  const { game, touch, show } = start();
  game.changeState('Menu');
  show(1);
  const { x, y } = game.currentState.entry('newGame').button;
  touch.start(1, { x: x + 40, y: y + 20 });
  show();
  assert.equal(game.currentStateName, 'Menu');
  touch.end(1);
  show();
  assert.equal(game.currentStateName, 'ClassSelect');
});

test('a tap just beside a button still presses it, and a far one does nothing', () => {
  const { game, show, tap } = start();
  game.changeState('Menu');
  show(1);
  const { x, y } = game.currentState.entry('newGame').button;
  tap({ x: x - TOUCH.snap.reach - 20, y: y + 20 });
  assert.equal(game.currentStateName, 'Menu');
  tap({ x: x - TOUCH.snap.reach + 8, y: y + 20 });
  assert.equal(game.currentStateName, 'ClassSelect');
});

test('sliding a finger does not press anything, and shows the next class', () => {
  const { game, show, swipe } = start();
  game.changeState('ClassSelect');
  show();
  const state = game.currentState;
  assert.equal(state.classDef.id, 'melee');
  swipe({ x: 640, y: 400 }, { x: 340, y: 410 });
  assert.equal(game.currentStateName, 'ClassSelect');
  assert.equal(state.classDef.id, 'ranged');
  swipe({ x: 340, y: 400 }, { x: 640, y: 410 });
  assert.equal(state.classDef.id, 'melee');
});

test('a tap on the class filter switches between beginner and advanced classes', () => {
  const { game, show, tap } = start();
  game.changeState('ClassSelect');
  show();
  const state = game.currentState;
  const ids = () => state.classes.map(({ id }) => id);
  assert.deepEqual(ids(), ['melee', 'ranged', 'summon', 'mage']);
  const { x, y, width, height } = state.filterBox;
  tap({ x: x + width * 0.75, y: y + height / 2 });
  show();
  assert.deepEqual(ids(), ['katana', 'scythe', 'dagger']);
  assert.equal(game.currentStateName, 'ClassSelect');
  tap({ x: x + width * 0.25, y: y + height / 2 });
  show();
  assert.deepEqual(ids(), ['melee', 'ranged', 'summon', 'mage']);
});

test('two fingers zoom a page in and out, and changing the screen resets it', () => {
  const { game, touch, show } = start();
  game.changeState('ClassSelect');
  show();
  touch.start(1, { x: 500, y: 300 }, { x: 500, y: 300 });
  touch.start(2, { x: 600, y: 300 }, { x: 600, y: 300 });
  touch.move(1, { x: 400, y: 300 }, { x: 400, y: 300 });
  touch.move(2, { x: 700, y: 300 }, { x: 700, y: 300 });
  show();
  assert.ok(game.touchZoom.scale > 2, `${game.touchZoom.scale}`);
  assert.equal(game.sharpness, TOUCH.zoom.sharpness);
  touch.end(1);
  touch.end(2);
  show();
  assert.equal(game.currentStateName, 'ClassSelect');
  game.changeState('Menu');
  show();
  assert.equal(game.touchZoom.scale, 1);
  assert.equal(game.sharpness, 1);
});

test('the pause menu and settings are finger-sized, and the volume follows a sliding finger', () => {
  const { game, touch, show, state } = start('scythe');
  state.pause();
  show();
  const phone = 360 / CONFIG.canvas.height;
  const sized = () => {
    for (const { width, height } of TouchTargets.list) assert.ok((Math.min(width, height) + TOUCH.snap.reach) * phone >= 38, `${width}x${height}`);
  };
  sized();
  const { pauseMenu } = state;
  for (const { x, y, width, height } of pauseMenu.buttons) {
    assert.ok(x > pauseMenu.panel.x && x + width < pauseMenu.panel.x + pauseMenu.panel.width && y + height < pauseMenu.panel.y + pauseMenu.panel.height);
  }
  const panel = pauseMenu.settingsPanel;
  for (const { id } of SETTINGS_TABS) {
    panel.open(id);
    show();
    sized();
  }
  panel.open('sound');
  show();
  const control = panel.controls.volume;
  const { y } = control.pointFor(0);
  touch.start(1, control.pointFor(0.2));
  show();
  const quiet = game.audio.effectiveVolume;
  touch.move(1, { x: control.pointFor(0.8).x, y: y + 200 });
  show();
  assert.ok(game.audio.effectiveVolume > quiet);
  touch.end(1);
  show();
});

test('the settings page changes its layout when a finger replaces the mouse', () => {
  const { game } = start();
  TouchMode.on = false;
  const panel = new SettingsPanel(game);
  const { width } = panel.panel;
  TouchMode.on = true;
  panel.open();
  panel.update(game.input);
  assert.ok(panel.panel.width > width);
});

test('materials can be added and taken back with taps', () => {
  const { game, show, tap, state } = start();
  game.run.player.inventory.add('shard1', 12);
  state.openCharacterScreen();
  show(1);
  const book = state.characterScreen;
  book.selectTab(book.indexOf('level'));
  show();
  const tab = book.activeTab;
  const used = () => tab.selection.shard1 ?? 0;
  const before = used();
  const layout = tab.layout(book.contentRect, game.run.player);
  tap(tab.chipRect(layout.chips, 0));
  assert.equal(used(), before + 1);
  tap(tab.buttons.putBack);
  assert.ok(used() <= before);
});

test('the glossary is split into pages of big words that taps and swipes turn', () => {
  const { game, show, tap, swipe } = start();
  game.startTutorial();
  show(1);
  const { hub } = game.currentState;
  hub.pages.forEach((page, index) => {
    tap(hub.list.rect(index));
    assert.equal(hub.page, page);
  });
  const { page: glossary } = hub;
  const place = hub.middle;
  assert.ok(glossary.pager.count > 1);
  assert.ok(glossary.chips(place).every(({ height }) => height >= 55));
  swipe({ x: 500, y: 300 }, { x: 250, y: 300 });
  assert.equal(glossary.pager.page, 1);
  const wanted = glossary.chips(place)[4];
  tap(wanted);
  assert.equal(glossary.selectedId, wanted.entry.id);
  tap(glossary.pager.arrows[0]);
  assert.equal(glossary.pager.page, 0);
});

test('tapping the name opens the phone keyboard and what is typed arrives once', () => {
  const { game, show, tap } = start();
  const made = [];
  const { createElement } = document;
  document.body = { append() {} };
  document.createElement = (name) => {
    if (name !== 'input') return createElement(name);
    const heard = {};
    const field = { style: {}, value: '', addEventListener: (type, action) => { heard[type] = action; }, focus() { field.focused = true; }, blur() { field.focused = false; heard.blur(); }, setSelectionRange() {}, heard };
    made.push(field);
    return field;
  };
  try {
    game.changeState('NameJourney', { classId: 'melee', slot: 2 });
    show(1);
    const target = TouchTargets.list.find(({ keyboard }) => keyboard);
    tap(target);
    const [field] = made;
    assert.equal(field.focused, true);
    assert.ok(game.touchZoom.active);
    field.value = 'Dawn';
    field.heard.input();
    show();
    assert.equal(game.currentState.textEntry.value, 'Dawn');
    tap({ x: 60, y: 690 });
    assert.equal(field.focused, false);
    assert.equal(game.touchZoom.active, false);
  } finally {
    document.createElement = createElement;
    delete document.body;
  }
});

test('the world map pans with one finger and zooms with two', () => {
  const { game, touch, show, state } = start();
  state.openMap();
  show(0.5);
  const map = state.worldMap;
  assert.equal(game.touchLayout().mode, 'map');
  const { zoom } = map;
  touch.start(1, { x: 500, y: 300 }, { x: 500, y: 300 });
  touch.start(2, { x: 700, y: 300 }, { x: 700, y: 300 });
  for (let step = 1; step <= 10; step++) {
    touch.move(1, { x: 500 - step * 20, y: 300 }, { x: 500 - step * 20, y: 300 });
    touch.move(2, { x: 700 + step * 20, y: 300 }, { x: 700 + step * 20, y: 300 });
    show();
  }
  touch.end(1);
  touch.end(2);
  show();
  assert.ok(map.zoom > zoom);
  assert.equal(map.view.pin(), null);
  const { x } = map.center;
  touch.start(3, { x: 700, y: 300 });
  for (let step = 1; step <= 10; step++) {
    touch.move(3, { x: 700 - step * 20, y: 300 });
    show();
  }
  touch.end(3);
  show();
  assert.ok(map.center.x > x);
  assert.equal(game.touchZoom.scale, 1);
});

test('a lesson can be walked, struck by hand and left with fingers', () => {
  const { game, touch, show, tap } = start();
  game.changeState('Tutorial', { lessonId: 'moving', classId: 'melee', returnTo: 'menu' });
  show(1);
  const state = game.currentState;
  assert.equal(state.stepIndex, 0);
  touch.start(1, { x: 200, y: 520 });
  touch.move(1, { x: 260, y: 520 });
  show();
  touch.end(1);
  assert.equal(state.tracker.done, true);
  const { options } = state;
  tap(options.dummyButton);
  assert.equal(options.dummyMode, 'manual');
  assert.ok(options.buttons.includes(options.strikeButton));
  tap(state.pauseButton);
  show();
  assert.notEqual(game.currentStateName, 'Tutorial');
});

test('the lesson about levels shows the character button', () => {
  const { game, show, tap } = start();
  game.changeState('Tutorial', { lessonId: 'levels', classId: 'melee', returnTo: 'menu' });
  show(1);
  const state = game.currentState;
  state.restartStepWithRoom(2);
  show(0.5);
  tap(state.characterButton);
  assert.equal(state.characterScreen.active, true);
});

test('a finger can install an update', () => {
  const { game, show, tap } = start();
  game.run = null;
  game.changeState('Menu');
  let installed = 0;
  game.updateNotice.offer(() => { installed++; });
  show();
  tap(game.updateNotice.firstButton);
  assert.equal(installed, 1);
});

test('a finger can choose in the window for a save opened in another tab', () => {
  const { game, show, tap } = start();
  game.saveRun();
  const other = () => {
    localStorage.setItem(SaveSystem.openKey(1), 'another tab');
    game.checkTab();
    show();
    assert.equal(game.otherTab.active, true);
  };
  other();
  tap(game.otherTab.playButton);
  assert.equal(game.otherTab.active, false);
  assert.equal(game.currentStateName, 'Map');
  show(1);
  other();
  tap(game.otherTab.menuButton);
  assert.equal(game.otherTab.active, false);
  assert.equal(game.currentStateName, 'Menu');
});

test('new items are used from the bag with taps, and a gate key asks first', () => {
  const { game, show, tap } = start();
  const { player } = game.run;
  game.run.difficulty = 3;
  Object.assign(player, { levelCap: 100, level: 85 });
  game.changeState('Map', { resume: true, rescale: true, player });
  const state = game.currentState;
  const clear = () => {
    state.enemies = [];
    state.spawner.update = () => {};
  };
  clear();
  show(1);
  clear();
  const spot = { point: { x: player.x + 120, y: player.y }, reason: null };
  KeyGates.search = () => spot;
  const choose = (id) => {
    player.inventory.add(id, 1);
    state.openJournal();
    show(1);
    const book = state.journal;
    book.selectTab(book.indexOf('inventory'));
    show(1);
    const tab = book.activeTab;
    tap(tab.slotRect(book.contentRect, InventoryTab.entries(player).findIndex(({ item }) => item.id === id)));
    assert.equal(tab.chosen, id);
    return () => tap(book.actionButton);
  };
  choose('luckyClover')();
  show(1);
  assert.equal(game.run.lucky, true);
  const use = choose('gateKeyS');
  use();
  assert.ok(game.run.gates.extra === null);
  use();
  show(1);
  assert.equal(game.run.gates.extra.rank, 'S');
  choose('meatBait')();
  show(1);
  assert.equal(player.inventory.count('meatBait'), 0);
  assert.ok(state.bait.meat);
});

test('with only fingers: open the list, swipe to a boss, fight, and leave from the pause menu', () => {
  const visit = apexVisit();
  TouchMode.on = true;
  const { game, state, place } = visit;
  standAt(visit, place.edge);
  const { touch } = game.input;
  const show = (seconds = TICK * 2) => {
    run(game, seconds);
    game.render();
  };
  const tap = ({ x, y, width = 0, height = 0 }) => {
    touch.start(1, { x: x + width / 2, y: y + height / 2 });
    show();
    touch.end(1);
    show();
  };
  show();
  tap(state.touchButtons().find(({ slot }) => slot === 'action'));
  assert.equal(state.bossListOpen, true);
  touch.start(1, { x: 800, y: 300 });
  for (let step = 1; step <= 10; step++) {
    touch.move(1, { x: 800 - step * 30, y: 300 });
    run(game, TICK);
  }
  touch.end(1);
  show();
  assert.equal(state.bossList.entry.id, 'yori');
  tap(state.bossList.fightButton);
  assert.ok(until(game, () => game.currentStateName === 'Arena'));
  const arena = game.currentState;
  arena.intro.skip();
  show(0.5);
  tap(arena.pauseButton.spot);
  assert.equal(arena.paused, true);
  const { buttons } = arena.pauseMenu;
  buttons.forEach(({ height, y }) => assert.ok(height >= 60 && y + height <= 700));
  tap(arena.pauseMenu.button('leave'));
  assert.equal(game.currentStateName, 'Map');
  assert.equal(state.paused, false);
  [...state.bossList.buttons, ...arena.resultView.buttons].forEach(({ width, height }) => assert.ok(Math.min(width, height) >= 60));
});
