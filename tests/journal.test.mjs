import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { newRun } from './helpers/headless.mjs';
import { allOnScreen, handsOn } from './helpers/fingers.mjs';
import { CONFIG } from '../data/config.js';
import { ITEMS } from '../data/items.js';
import { KEEPSAKE_IDS } from '../data/keepsakes.js';
import { TITLE_LIMIT, TITLES } from '../data/titles.js';
import { PhoneSizes } from '../systems/PhoneSizes.js';
import { ScreenFit } from '../systems/ScreenFit.js';
import { StoryProgress } from '../systems/StoryProgress.js';
import { TouchMode } from '../systems/TouchMode.js';
import { TouchTargets } from '../systems/TouchTargets.js';
import { InventoryTab } from '../ui/character/InventoryTab.js';
import { KeepsakePart } from '../ui/character/KeepsakePart.js';
import { MemoriesTab } from '../ui/character/MemoriesTab.js';

const NARROW = { long: 667, short: 375 };
const WIDE = { long: 844, short: 390, notch: 47 };

afterEach(() => {
  PhoneSizes.reset();
  ScreenFit.reset();
  TouchMode.on = false;
  TouchTargets.clear();
});

const open = ({ screen = null, prepare = () => {} } = {}) => {
  const phone = screen !== null;
  if (phone) {
    PhoneSizes.use();
    ScreenFit.use(screen);
  }
  TouchMode.on = phone;
  const game = newRun('melee');
  const { player } = game.run;
  game.run.difficulty = 3;
  Object.assign(player, { levelCap: 100, level: 85, hp: player.maxHp });
  Object.assign(game.run.companion, { found: true, named: true, points: 999 });
  prepare(game.run, player);
  game.changeState('Map', { resume: true, rescale: true, player });
  const state = game.currentState;
  state.enemies = [];
  state.spawner.update = () => {};
  const hands = handsOn(game, phone);
  hands.show(0.5);
  state.openJournal();
  hands.show(0.6);
  const { journal } = state;
  const turnTo = (id) => {
    hands.tap(journal.tabRect(journal.indexOf(id)));
    hands.show(0.4);
    return journal.activeTab;
  };
  return { game, state, journal, player, turnTo, area: journal.contentRect, ...hands };
};

const everything = (run, player) => {
  Object.values(ITEMS).forEach((item, index) => player.inventory.add(item.id, 3 + index * 11));
  Object.keys(TITLES).forEach((id) => run.titles.earn(id));
  run.keepsakes.push(...KEEPSAKE_IDS);
  Object.assign(run.story, { fires: ['matt', 'qyrie', 'terence', 'frank'], door: true, ended: true });
  run.quests.finished.push('pages');
};

[['a computer', null], ['a narrow phone', NARROW], ['a wide phone', WIDE]].forEach(([name, screen]) => {
  test(`every page and part of a full Journal fits ${name} without scrolling`, () => {
    const { game, journal, turnTo, show } = open({ screen, prepare: everything });
    assert.equal(journal.tabs.length, 5);
    for (const { definition } of journal.tabs) {
      const tab = turnTo(definition.id);
      assert.equal(journal.activeTab.definition.id, definition.id);
      for (const id of tab.parts?.map((part) => part.id) ?? [null]) {
        if (id) tab.show(id);
        show(0.3);
        allOnScreen(game, `${definition.id} ${id}`);
      }
    }
  });
});

test('arrow keys turn the parts of a page first and then the pages, and Esc leaves', () => {
  const { journal, key, turnTo } = open({ prepare: everything });
  const tab = turnTo('quests');
  key('ArrowRight');
  assert.equal(tab.partId, 'story');
  key('ArrowRight');
  assert.equal(tab.partId, 'trust');
  key('ArrowRight');
  assert.notEqual(journal.activeTab, tab);
  key('Escape');
  assert.equal(journal.phase, 'closing');
});

test('the bag holds every item the game has, a tap chooses and only the big button uses', () => {
  const { journal, player, turnTo, tap, show, area, game } = open({ screen: NARROW, prepare: everything });
  assert.ok(Object.keys(ITEMS).length <= InventoryTab.room);
  const tab = turnTo('inventory');
  InventoryTab.entries(player).forEach(({ item }, index) => {
    const before = player.inventory.count(item.id);
    tap(tab.slotRect(area, index));
    assert.equal(tab.chosen, item.id);
    assert.equal(player.inventory.count(item.id), before);
    assert.equal(journal.actionButton.shown, item.type === 'usable', item.id);
  });
  tap(tab.slotRect(area, InventoryTab.entries(player).findIndex(({ item }) => item.id === 'luckyClover')));
  const held = player.inventory.count('luckyClover');
  tap(journal.actionButton);
  show(1);
  assert.equal(player.inventory.count('luckyClover'), held - 1);
  assert.equal(game.run.lucky, true);
});

test('a quest is given up only with a second press, and choosing another one forgets the first press', () => {
  const { game, journal, turnTo, tap, area } = open({ screen: NARROW, prepare: ({ quests }) => ['apples', 'bait'].forEach((id) => quests.accept(id, false)) });
  const { quests } = game.run;
  const { part } = turnTo('quests');
  tap(part.rows.rect(area, 1));
  assert.equal(part.chosen, 'apples');
  tap(journal.dropButton);
  assert.equal(part.asked, true);
  tap(part.rows.rect(area, 2));
  assert.deepEqual([part.chosen, part.asked], ['bait', false]);
  assert.equal(quests.active.length, 2);
  tap(journal.actionButton);
  assert.equal(quests.tracked, 'bait');
  assert.equal(journal.actionButton.enabled, false);
  tap(journal.dropButton);
  tap(journal.dropButton);
  assert.deepEqual(quests.active.map(({ id }) => id), ['apples']);
});

test('a story chapter can be read once it is known, and a later one cannot be chosen', () => {
  const { turnTo, tap, area, game } = open({ prepare: ({ quests }) => quests.finished.push(...StoryProgress.chapters.slice(0, 2)) });
  const tab = turnTo('quests');
  tab.show('story');
  const { part } = tab;
  tap(part.rows.rect(area, 0));
  assert.equal(part.chosen, StoryProgress.chapters[0]);
  tap(part.rows.rect(area, StoryProgress.chapters.length - 1));
  assert.equal(part.chosen, StoryProgress.chapters[0]);
  assert.equal(StoryProgress.petals(game.run), 2);
});

test('a title is worn with the big button, which says why when there is no room', () => {
  const { game, journal, turnTo, tap, area } = open({ screen: WIDE, prepare: everything });
  const { titles } = game.run;
  titles.worn = [];
  const tab = turnTo('titles');
  for (let index = 0; index < TITLE_LIMIT; index++) {
    tap(tab.rows.rect(area, index));
    assert.equal(titles.worn.length, index);
    tap(journal.actionButton);
    assert.equal(titles.worn.length, index + 1);
  }
  tap(tab.rows.rect(area, TITLE_LIMIT));
  assert.equal(journal.actionButton.enabled, false);
  assert.match(journal.actionButton.label, /off first/);
  tap(journal.actionButton);
  assert.equal(titles.worn.length, TITLE_LIMIT);
  tap(tab.rows.rect(area, 0));
  tap(journal.actionButton);
  assert.equal(titles.worn.length, TITLE_LIMIT - 1);
});

test('Snow wears and takes off a keepsake with the big button', () => {
  const { game, journal, turnTo, tap, area } = open({ screen: NARROW, prepare: everything });
  const { companion } = game.run;
  const tab = turnTo('companion');
  tap({ ...tab.choiceBox(area), x: tab.choiceBox(area).x + tab.choiceBox(area).width / 2, width: tab.choiceBox(area).width / 2 });
  assert.equal(tab.partId, 'keepsakes');
  const id = KEEPSAKE_IDS[1];
  tap(tab.part.cell(area, KeepsakePart.ids.indexOf(id)));
  assert.equal(companion.worn, null);
  tap(journal.actionButton);
  assert.equal(companion.worn, id);
  tap(journal.actionButton);
  assert.equal(companion.worn, null);
});

test('the list in Memories opens on the page itself, and a tap puts it away', () => {
  const { game, journal, turnTo, tap, area } = open({ screen: NARROW, prepare: everything });
  const tab = turnTo('memories');
  tap(tab.rows.rect(area, MemoriesTab.ids.indexOf('list')));
  assert.equal(tab.reading, false);
  tap(journal.actionButton);
  assert.equal(tab.reading, true);
  allOnScreen(game, 'list');
  tap(area);
  assert.equal(tab.reading, false);
});

test('the red X and the Journal key both close it, and the page used last opens again', () => {
  const { state, journal, turnTo, tap, show } = open({ screen: NARROW });
  turnTo('companion');
  tap(journal.closeButton);
  show(0.6);
  assert.equal(journal.active, false);
  state.openJournal();
  show(0.6);
  assert.equal(journal.activeTab.definition.id, 'companion');
  assert.equal(CONFIG.journal.key, 'KeyB');
});
