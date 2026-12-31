import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { newRun, press, run } from './helpers/headless.mjs';
import { CHARACTER_TABS, JOURNAL_TABS } from '../data/characterTabs.js';
import { CLASSES } from '../data/classes.js';
import { COMBO_STRIP } from '../data/katana/comboPage.js';
import { SCROLL_PAGE } from '../data/katana/scrollPage.js';
import { STAGE } from '../data/katana/scrollScenes.js';
import { COMBO_PAGE } from '../data/reaper/comboList.js';
import { ComboPage } from '../ui/character/ComboPage.js';
import { ScrollTab } from '../ui/character/ScrollTab.js';
import { CONFIG } from '../data/config.js';
import { GUIDE_MOMENTS } from '../data/guide.js';
import { PhoneSizes } from '../systems/PhoneSizes.js';
import { ScreenFit } from '../systems/ScreenFit.js';
import { SaveSystem } from '../systems/SaveSystem.js';
import { TouchMode } from '../systems/TouchMode.js';
import { TouchTargets } from '../systems/TouchTargets.js';
import { CharacterScreen } from '../ui/character/CharacterScreen.js';
import { Journal } from '../ui/character/Journal.js';

const TICK = 1 / 60;
const FINGER = 60;

afterEach(() => {
  PhoneSizes.reset();
  ScreenFit.use({ long: 1280, short: 720, notch: 0 });
  TouchMode.on = false;
  TouchTargets.clear();
  CharacterScreen.lastId = null;
  Journal.lastId = null;
});

const start = ({ phone = false, classId = 'melee', screen = null } = {}) => {
  if (phone) PhoneSizes.use();
  TouchMode.on = phone;
  if (screen) ScreenFit.use(screen);
  const game = newRun(classId);
  const state = game.currentState;
  state.enemies = [];
  state.spawner.update = () => {};
  const { touch, mouse } = game.input;
  const show = (seconds = TICK * 2) => {
    run(game, seconds);
    game.render();
  };
  const tap = ({ x, y, width = 0, height = 0 }) => {
    const point = { x: x + width / 2, y: y + height / 2 };
    if (phone) {
      touch.start(1, point);
      show();
      touch.end(1);
    } else {
      Object.assign(mouse, point);
      press(game, 'Mouse0');
      show(TICK);
      mouse.buttons.delete('Mouse0');
    }
    show();
  };
  const key = (code, seconds = 1) => {
    press(game, code);
    show(seconds);
  };
  show(0.5);
  return { game, state, player: state.player, show, tap, key };
};
const pageOf = (screen) => screen.activeTab.definition.id;

test('the three buttons at the top right open the pause menu, the character and the Journal, by mouse and by finger', () => {
  [false, true].forEach((phone) => {
    const { state, show, tap } = start({ phone });
    const { pauseButton, characterButton, journalButton } = state;
    assert.ok(pauseButton.x + pauseButton.width <= characterButton.x && characterButton.x + characterButton.width <= journalButton.x);
    tap(characterButton);
    show(1);
    assert.equal(state.shownBook, state.characterScreen);
    tap(state.characterScreen.closeButton);
    show(1);
    assert.equal(state.paused, false);
    tap(journalButton);
    show(1);
    assert.equal(state.shownBook, state.journal);
    tap(state.journal.closeButton);
    show(1);
    assert.equal(state.paused, false);
    tap(phone ? pauseButton.spot : pauseButton);
    assert.equal(state.paused, true);
    assert.equal(state.shownBook, null);
  });
});

test('the keys C and B open the two screens and switch between them', () => {
  const { state, key } = start();
  key(CONFIG.characterScreen.key);
  assert.equal(state.shownBook, state.characterScreen);
  key(CONFIG.journal.key);
  assert.equal(state.shownBook, state.journal);
  assert.equal(state.characterScreen.active, false);
  key(CONFIG.characterScreen.key);
  assert.equal(state.shownBook, state.characterScreen);
  key(CONFIG.characterScreen.key);
  assert.equal(state.shownBook, null);
  assert.equal(state.paused, false);
});

test('the lessons are opened from the pause menu, and closing them leads back there', () => {
  const { state, show, tap, key } = start();
  key('Escape', 0.2);
  tap(state.pauseMenu.button('tutorial'));
  show(0.2);
  assert.equal(state.hubOpen, true);
  key('Escape', 0.2);
  assert.equal(state.hubOpen, false);
  assert.equal(state.paused, true);
  key('Escape', 0.2);
  assert.equal(state.paused, false);
});

test('the first tips point at the pause button and never at a button that is gone', () => {
  const { state } = start();
  const pages = GUIDE_MOMENTS.flatMap((moment) => moment.pages);
  const lessons = pages.filter(({ text }) => /choose Tutorial/.test(text.simple));
  assert.ok(lessons.length > 0);
  lessons.forEach(({ target }) => assert.equal(target, 'pauseButton'));
  ['pauseButton', 'characterButton', 'journalButton'].forEach((name) => {
    assert.ok(pages.some(({ target }) => target === name), name);
    assert.ok(state.guideTarget(name), name);
  });
});

test('the first item that can be used gets a tip about the Journal', () => {
  const { game, state, player } = start();
  game.run.guide.skipped = false;
  const asked = () => game.guide.moment?.definition.id === 'usableItem' || game.guide.queue.some(({ definition }) => definition.id === 'usableItem');
  player.inventory.add('shard1', 2);
  game.guide.triggers.observe(state);
  assert.equal(asked(), false);
  player.inventory.add('campfireKit', 1);
  game.guide.triggers.observe(state);
  assert.equal(asked(), true);
});

test('every page is on exactly one of the two screens', () => {
  const ids = [...CHARACTER_TABS, ...JOURNAL_TABS].map(({ id }) => id);
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual([...ids].sort(), ['class', 'companion', 'inventory', 'level', 'memories', 'quests', 'scroll', 'skills', 'stats', 'titles']);
});

test('the Journal shows a dot for something new, opens on it, and forgets it once read', () => {
  const { game, state, player, key } = start();
  const news = () => state.journal.tabs.filter((tab) => state.journal.isFresh(tab, state.characterContext())).map(({ definition }) => definition.id);
  key(CONFIG.journal.key);
  assert.deepEqual(news(), []);
  key(CONFIG.journal.key);
  player.inventory.add('shard1', 3);
  game.run.titles.earned.push('hunter');
  key(CONFIG.journal.key);
  assert.equal(pageOf(state.journal), 'titles');
  assert.deepEqual(news(), []);
  key(CONFIG.journal.key);
  key(CONFIG.journal.key);
  assert.equal(pageOf(state.journal), 'titles');
});

test('the character opens on Level when a level can be bought, else on the page used last', () => {
  const { game, state, player, key } = start();
  const { characterScreen: screen } = state;
  key(CONFIG.characterScreen.key);
  assert.equal(pageOf(screen), 'stats');
  screen.selectTab(screen.indexOf('skills'));
  key(CONFIG.characterScreen.key);
  key(CONFIG.characterScreen.key);
  assert.equal(pageOf(screen), 'skills');
  key(CONFIG.characterScreen.key);
  player.inventory.add('shard1', 50);
  key(CONFIG.characterScreen.key);
  assert.equal(pageOf(screen), 'level');
  assert.ok(screen.isFresh(screen.activeTab, state.characterContext()));
  assert.ok(game.run);
});

test('pages, stats and skills answer to a tap, and choosing a skill does not make the character attack', () => {
  [false, true].forEach((phone) => {
    const { state, tap, show } = start({ phone });
    const { characterScreen: screen } = state;
    state.openCharacterScreen();
    show(1);
    tap(screen.tabRect(screen.indexOf('stats')));
    const stats = screen.activeTab;
    tap(stats.tileRect(screen.contentRect, 2));
    assert.equal(stats.chosen, CONFIG.stats[2].key);
    tap(screen.tabRect(screen.indexOf('skills')));
    assert.equal(pageOf(screen), 'skills');
    let swings = 0;
    const { figure } = screen;
    const swing = figure.swing.bind(figure);
    figure.swing = () => { swings++; swing(); };
    const skills = screen.activeTab;
    const pages = skills.pages(state.player);
    tap(skills.tileRect(screen.contentRect, 1, pages.length));
    assert.equal(skills.chosen, pages[1].slot);
    show(1);
    tap({ x: figure.center.x, y: figure.center.y });
    assert.equal(swings, 0, 'the character steps aside on this page');
    tap(screen.tabRect(screen.indexOf('stats')));
    show(1);
    tap({ x: figure.center.x, y: figure.center.y });
    assert.equal(swings, 1);
    show(1);
  });
});

test('only a click on the character itself makes it attack, on every page and for every class', () => {
  for (const phone of [false, true]) for (const { id: classId } of CLASSES) {
    const { state, player, tap, show } = start({ phone, classId });
    const { characterScreen: screen } = state;
    player.inventory.add('shard1', 20);
    let swings = 0;
    screen.figure.swing = () => { swings++; };
    screen.pages.map((_, index) => index).forEach((index) => {
      if (!screen.active) state.openCharacterScreen();
      show(1);
      if (index >= screen.tabs.length) return;
      screen.selectTab(index);
      TouchMode.on = true;
      show(1);
      const { closeButton } = screen;
      const spots = TouchTargets.list.filter(({ x, y }) => x !== closeButton.x || y !== closeButton.y).map((spot) => ({ ...spot }));
      assert.ok(spots.length > 0);
      TouchMode.on = phone;
      for (const spot of spots) {
        if (!screen.active || state.game.currentState !== state) break;
        screen.selectTab(index);
        tap(spot);
        assert.equal(swings, 0, `${classId} ${screen.activeTab.definition.id} ${phone} ${JSON.stringify(spot)}`);
      }
    });
  }
});

test('the buttons at the top never start an attack, and neither does closing a screen with a click', () => {
  for (const { id: classId } of CLASSES) for (const name of ['pauseButton', 'characterButton', 'journalButton']) {
    const { game, state, player, tap, show } = start({ classId });
    game.run.guide.skipped = true;
    state.closeGuide?.();
    let attacks = 0;
    player.fireAttack = () => { attacks++; };
    player.heavy.press = () => { attacks++; };
    player.heavy.beginCharge = () => { attacks++; };
    tap(state[name]);
    show(1);
    assert.ok(state.paused, `${classId} ${name}`);
    const book = state.shownBook;
    if (book) tap(book.closeButton);
    show(1);
    if (book) assert.equal(state.paused, false);
    assert.equal(attacks, 0, `${classId} ${name}`);
  }
});

test('everything on the character screen fits a finger and stays on narrow and wide phones', () => {
  [{ long: 640, short: 360, notch: 0 }, { long: 780, short: 360, notch: 40 }].forEach((screenSize) => {
    const { state, player, show } = start({ phone: true, screen: screenSize });
    state.game.run.difficulty = 2;
    player.inventory.add('shard1', 20);
    const { characterScreen: screen } = state;
    state.openCharacterScreen();
    show(1);
    screen.tabs.forEach((tab, index) => {
      screen.selectTab(index);
      show(0.5);
      assert.ok(TouchTargets.list.length > screen.tabs.length, tab.definition.id);
      TouchTargets.list.forEach(({ x, y, width, height }) => {
        assert.ok(Math.min(width, height) >= FINGER, `${tab.definition.id} ${width}x${height}`);
        assert.ok(x >= ScreenFit.edge - 1 && x + width <= ScreenFit.right + 1 && y >= 0 && y + height <= CONFIG.canvas.height, `${tab.definition.id} leaves the screen`);
      });
    });
  });
});

test('the crystals and their details open with a tap on a phone', () => {
  const { state, tap, show } = start({ phone: true });
  state.game.run.difficulty = 2;
  const { characterScreen: screen } = state;
  state.openCharacterScreen();
  show(1);
  const [label] = screen.crystals.labels(screen.closeButton.x);
  tap(label);
  show(0.2);
  assert.equal(screen.crystals.shown, label.item);
  tap({ x: screen.place.x, y: 400 });
  assert.equal(screen.crystals.shown, null);
});

test('opening the two screens never touches what is saved', () => {
  const { game, state, show } = start();
  game.saveRun();
  const before = JSON.stringify(SaveSystem.load(1));
  [state.characterScreen, state.journal].forEach((screen) => {
    state.showBook(screen);
    show(1);
    screen.close();
    show(1);
  });
  game.saveRun();
  const after = SaveSystem.load(1);
  assert.deepEqual({ ...after, playtime: 0, savedAt: 0 }, { ...JSON.parse(before), playtime: 0, savedAt: 0 });
});

test('loading the save again while a screen is open starts with both closed', () => {
  ['characterScreen', 'journal'].forEach((name) => {
    const { game, state, show } = start();
    game.saveRun();
    state.showBook(state[name]);
    show(1);
    game.exitRun(false);
    assert.ok(game.continueRun(1));
    show(TICK);
    assert.equal(game.currentState.shownBook, null);
    assert.equal(game.currentState.paused, false);
  });
});

test('no screen opens while a lesson hides it', () => {
  const { game, state, show, key } = start();
  game.startLessonFromRun({ lessonId: 'moving' });
  show(0.5);
  key(CONFIG.journal.key);
  assert.equal(game.currentState.shownBook, null);
  assert.equal(state.shownBook, null);
});

test('with every chapter open, nothing on the scroll and combo pages covers anything else', () => {
  for (const classId of ['katana', 'scythe', 'dagger']) for (const few of [true, false]) {
    const { game, state, show } = start({ classId });
    const { characterScreen: screen } = state;
    const { scroll } = game.run;
    scroll.all.slice(few ? -9 : 0).forEach(({ id }) => scroll.open(id));
    state.openCharacterScreen();
    show(1);
    const tab = screen.tabs.find((page) => page instanceof ScrollTab);
    const layout = tab.layout(screen.panelRect, tab.entries(scroll));
    const { left, width, top, goal, practice, signs, stage, words } = layout;
    const gap = (signs.at(-1).x - signs[0].x) / (signs.length - 1);
    assert.ok(gap >= FINGER, `${classId} signs ${gap}`);
    assert.ok(signs[0].x - SCROLL_PAGE.signs.hit >= left - 1);
    assert.ok(top >= signs.at(-1).y + SCROLL_PAGE.signs.hit);
    const { size, label } = COMBO_STRIP;
    assert.ok(stage.scale >= (1.1), `${classId} video ${stage.scale}`);
    assert.ok(Math.abs(stage.width / STAGE.width - stage.scale) < 1e-9);
    assert.ok(stage.x + stage.width < words.left);
    assert.ok(top + stage.height + SCROLL_PAGE.bar.combo + size + label.below + label.size <= goal - SCROLL_PAGE.goal.size / 2, `${classId} strip`);
    const { note, text } = COMBO_PAGE;
    const foot = ComboPage.noteRect(layout, { rows: Array(4).fill(null) });
    assert.ok(foot.height >= note.least * text.line * 2, `${classId} note ${foot.height}`);
    assert.ok(ComboPage.underVideo(layout).room >= text.least * text.line * 2, `${classId} text`);
    assert.ok(practice.x + practice.width <= left + width + 1);
  }
});

test('the scroll and the notes take the whole page, and the character comes back on the next one', () => {
  for (const classId of ['katana', 'scythe', 'dagger']) for (const phone of [false, true]) {
    const { game, state, show, tap } = start({ classId, phone });
    game.run.scroll.open(game.run.scroll.all[0].id);
    state.openCharacterScreen();
    show(1);
    const { characterScreen: screen } = state;
    const drawn = [];
    const { render } = screen.figure;
    screen.figure.render = (...rest) => { drawn.push(1); render.apply(screen.figure, rest); };
    const before = { ...screen.place };
    screen.selectTab(screen.indexOf('scroll'));
    show(1);
    drawn.length = 0;
    show();
    assert.equal(drawn.length, 0, `${classId} is hidden`);
    assert.ok(screen.panelRect.x > screen.list.right);
    assert.ok(screen.panelRect.width > 900);
    tap({ x: (screen.list.right + screen.panelRect.x) / 2, y: 400 });
    assert.equal(screen.figure.hoveredCharacter, false);
    assert.deepEqual({ ...screen.place }, before, 'it waits at the same size');
    screen.selectTab(0);
    show(1);
    drawn.length = 0;
    show();
    assert.ok(drawn.length > 0);
    PhoneSizes.reset();
  }
});

test('a finger picks a combo in the notes and its video starts', () => {
  const { game, state, show, tap } = start({ classId: 'scythe', phone: true });
  game.run.scroll.open(game.run.scroll.all[0].id);
  game.run.player.setPath(['laughing', 'psycho']);
  state.openCharacterScreen();
  const { characterScreen: screen } = state;
  screen.selectTab(screen.indexOf('scroll'));
  show(1);
  const tab = screen.activeTab;
  tab.show('combos', 1, game.run.player);
  show();
  const rects = ComboPage.rowRects(tab.layout(screen.panelRect, tab.entries(game.run.scroll)), tab.page);
  assert.equal(rects.length, 4);
  rects.forEach((rect) => assert.ok(rect.height >= FINGER));
  const first = tab.stage;
  tap(rects[2]);
  assert.equal(tab.row, 2);
  assert.notEqual(tab.stage, first);
  assert.equal(tab.stage.scene.script.filter(([, act]) => tab.stage.scene.presses.includes(act)).length, tab.page.rows[2].keys.length);
  tab.show('combos', 2, game.run.player);
  assert.equal(tab.row, 0, 'a new page starts at its first combo');
});

test('the combo page stands first in every book, also when it opens later than the others', () => {
  for (const [classId, combo, path] of [['katana', 'combo', ['duelist', 'blademaster', 'kensei']], ['scythe', 'combos', ['laughing', 'psycho', 'death']], ['dagger', 'linkCombos', ['shadowbound', 'stormbound', 'umbra']]]) {
    const { game, state, show } = start({ classId });
    const { scroll, player } = game.run;
    state.openCharacterScreen();
    show(1);
    const tab = state.characterScreen.tabs.find((page) => page instanceof ScrollTab);
    for (let rank = 0; rank <= 3; rank++) {
      player.setPath(path.slice(0, rank));
      player.scroll.unlock(player);
      const lessons = scroll.all.filter((chapter) => chapter.rank <= rank && chapter.id !== combo).map(({ id }) => id);
      const order = tab.entries(scroll).map(({ id }) => id);
      assert.deepEqual(order, classId === 'katana' && rank < 2 ? lessons : [combo, ...lessons]);
    }
    const { signs } = tab.layout(state.characterScreen.panelRect, tab.entries(scroll));
    assert.equal(signs[0].id, combo);
    assert.ok(signs[0].x < signs[1].x);
  }
});
