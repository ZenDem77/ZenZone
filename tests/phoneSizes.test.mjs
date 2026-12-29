import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { newRun, run } from './helpers/headless.mjs';
import { bossRoom } from './helpers/bossRoom.mjs';
import { stunned } from './helpers/moonglass.mjs';
import { CONFIG } from '../data/config.js';
import { GUIDE_MOMENTS } from '../data/guide.js';
import { CLASS_SELECT_TEXT } from '../data/menuText.js';
import { PHONE_SIZES } from '../data/phoneSizes.js';
import { STORY_PROMPTS } from '../data/storyText.js';
import { TOUCH } from '../data/touch.js';
import { KEYBOARD_WORDS } from '../data/touchWords.js';
import { GuideTarget } from '../guide/GuideTarget.js';
import { Spotlight } from '../guide/Spotlight.js';
import { PhoneSizes } from '../systems/PhoneSizes.js';
import { ScreenFit } from '../systems/ScreenFit.js';
import { TouchMode } from '../systems/TouchMode.js';
import { TouchTargets } from '../systems/TouchTargets.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { BigPage } from '../ui/BigPage.js';
import { StunCounter } from '../ui/arena/StunCounter.js';
import { Enlarged } from '../ui/Enlarged.js';
import { SkillCluster } from '../ui/SkillCluster.js';

afterEach(() => {
  PhoneSizes.reset();
  ScreenFit.reset();
  TouchMode.on = false;
  TouchTargets.clear();
});

const phone = () => {
  PhoneSizes.use();
  TouchMode.on = true;
};
const tall = () => {
  const page = new BigPage();
  page.fit({ x: 0, y: 0, width: 500, height: 900 }, { x: 100, y: 50, width: 1000, height: 600 });
  return page;
};

test('phone sizes leave no trace on a computer', () => {
  const before = JSON.stringify(PHONE_SIZES.map(([target]) => target));
  PhoneSizes.use();
  assert.notEqual(JSON.stringify(PHONE_SIZES.map(([target]) => target)), before);
  assert.equal(PhoneSizes.scale('prompt') > 1, true);
  PhoneSizes.reset();
  assert.equal(JSON.stringify(PHONE_SIZES.map(([target]) => target)), before);
  assert.equal(PhoneSizes.scale('prompt'), 1);
});

test('a page wider than its text scrolls with the finger and stops at both ends', () => {
  const page = tall();
  assert.equal(page.scale, 2);
  assert.equal(page.most, 1200);
  page.pull(300);
  assert.equal(page.scroll, 300);
  assert.deepEqual(page.toPage({ x: 300, y: 50 }), { x: 100, y: 150 });
  page.pull(5000);
  assert.equal(page.scroll, 1200);
  page.pull(-9000);
  assert.equal(page.scroll, 0);
});

test('an enlarged page never answers to a tap outside it', () => {
  const page = tall();
  const { x, y } = page.toPage({ x: 40, y: 300 });
  assert.equal(x < 0 && y < 0, true);
  assert.equal(page.seen({ x: 10, y: 800, width: 50, height: 50 }), null);
});

test('buttons inside an enlarged panel are tapped where they are seen', () => {
  phone();
  const big = Enlarged.of('prompt');
  const button = { x: 600, y: 400, width: 100, height: 40 };
  const seen = big.toScreen(button);
  const tap = big.toPage({ x: seen.x + seen.width / 2, y: seen.y + seen.height / 2 });
  assert.ok(Math.abs(tap.x - 650) < 1e-6 && Math.abs(tap.y - 420) < 1e-6);
});

test('the skill buttons keep apart and stay on screen at phone size', () => {
  phone();
  const spots = Object.keys(CONFIG.skillCluster.icons).map((slot) => SkillCluster.place(slot));
  spots.forEach((spot, index) => {
    assert.ok(spot.x + spot.radius <= CONFIG.canvas.width && spot.y + spot.radius <= CONFIG.canvas.height);
    spots.slice(index + 1).forEach((other) => assert.ok(Math.hypot(spot.x - other.x, spot.y - other.y) > spot.radius + other.radius));
  });
});

[{ long: 844, short: 390, notch: 47 }, { long: 667, short: 375 }].forEach((screen) => {
  test(`the stun counter covers no fighter, boss bar, stick or button at ${screen.long}x${screen.short}`, () => {
    phone();
    ScreenFit.use(screen);
    const { game, state, player, boss } = stunned();
    TouchTargets.clear();
    game.render();
    const { x, y, width, height } = StunCounter.rect;
    const apart = (left, top, wide, tall) => left >= x + width || left + wide <= x || top >= y + height || top + tall <= y;
    [player, boss].forEach((fighter) => {
      const at = state.camera.worldToScreen(fighter);
      assert.ok(apart(at.x - fighter.radius, at.y - fighter.radius, fighter.radius * 2, fighter.radius * 2));
    });
    const bar = CONFIG.bossRoom.bossHpBar;
    assert.ok(apart(CONFIG.canvas.width / 2 - bar.width / 2, 0, bar.width, bar.y + bar.height * 3));
    const { radius, rest } = TOUCH.stick;
    assert.ok(apart(ScreenFit.edge + rest.x - radius, rest.y - radius, radius * 2, radius * 2));
    const { buttons } = game.touchLayout();
    assert.ok(buttons.length > 3);
    buttons.forEach((button) => assert.ok(apart(button.x - button.radius, button.y - button.radius, button.radius * 2, button.radius * 2), JSON.stringify(button)));
    TouchTargets.list.forEach((target) => assert.ok(apart(target.x, target.y, target.width, target.height), JSON.stringify(target)));
    assert.ok(x >= ScreenFit.edge);
  });
});

test('no stick is drawn while an ultimate scene hides the readouts', () => {
  phone();
  const game = newRun('melee');
  run(game, 0.2);
  let drawn = 0;
  game.touchHud.renderStick = () => { drawn += 1; };
  game.render();
  assert.equal(drawn, 1);
  game.currentState.hudAlpha = () => 0;
  game.render();
  assert.equal(drawn, 1);
});

test('the door memory and the class cards name no key on a phone', () => {
  TouchMode.on = true;
  const said = [TutorialText.pick(CLASS_SELECT_TEXT.defense, false, { skill: 'Parry' }), TutorialText.pick(STORY_PROMPTS.walk, false)];
  said.forEach((text) => assert.doesNotMatch(text, KEYBOARD_WORDS));
});

test('a new title waits until the notice above it is gone', () => {
  phone();
  const game = newRun();
  const state = game.currentState;
  state.areaNotice.show('A dungeon gate has opened');
  state.awardTitle('wanderer');
  run(game, 1);
  assert.equal(state.titleCard.age, 0);
  run(game, CONFIG.worldMap.notice.duration + 0.5);
  assert.equal(state.areaNotice.text, null);
  assert.ok(state.titleCard.age > 0);
});

test('a new title waits for the save notice on a computer too, but not for a place name', () => {
  const game = newRun();
  const state = game.currentState;
  state.notice.show(CONFIG.save.updateNotice.text);
  state.awardTitle('wanderer');
  run(game, 1);
  assert.equal(state.titleCard.age, 0);
  state.notice.clear();
  state.areaNotice.show('Whispering Meadow');
  run(game, 0.5);
  assert.ok(state.titleCard.age > 0);
});

test('a new title waits for the dungeon banner on a phone', () => {
  phone();
  const { game, state } = bossRoom('frank');
  game.run.player.guard(game.clock, Infinity);
  state.notice.clear();
  state.titleCard.clear();
  state.banner.show('Room 3 of 5');
  state.awardTitle('wanderer');
  run(game, 0.5);
  assert.equal(state.banner.text, 'Room 3 of 5');
  assert.equal(state.titleCard.age, 0);
  for (let i = 0; i < 40 && state.banner.text; i++) run(game, 0.5);
  run(game, 0.5);
  assert.ok(state.titleCard.age > 0);
});

const FINGER = 60;
const bookPage = (id, prepare = () => {}) => {
  phone();
  const game = newRun();
  prepare(game.run);
  const state = game.currentState;
  state.openJournal();
  run(game, 1);
  const book = state.journal;
  book.selectTab(book.indexOf(id));
  run(game, 1);
  game.render();
  const [{ view }] = TouchTargets.pages;
  return TouchTargets.list.filter(({ x, y, width, height }) => x >= view.x && x + width <= view.x + view.width && y > view.y && y + height < view.y + view.height);
};

test('the small points on the class page take a whole finger', () => {
  phone();
  const game = newRun();
  game.run.difficulty = 2;
  const { characterScreen: screen } = game.currentState;
  game.currentState.openCharacterScreen();
  run(game, 1);
  screen.selectTab(screen.indexOf('class'));
  run(game, 1);
  game.render();
  const panel = screen.panelRect;
  const spots = TouchTargets.list.filter(({ x, y }) => x >= panel.x && y >= panel.y);
  assert.ok(spots.length > 4);
  spots.forEach(({ width, height }) => assert.ok(Math.min(width, height) >= FINGER, `${width}x${height}`));
});

test('the bond bar of the companion takes a whole finger', () => {
  const spots = bookPage('companion', ({ companion }) => Object.assign(companion, { found: true, named: true }));
  assert.ok(spots.length > 0);
  spots.forEach(({ width, height }) => assert.ok(Math.min(width, height) >= FINGER, `${width}x${height}`));
});

test('the mute buttons in the settings take a whole finger', () => {
  phone();
  const { controls } = CONFIG.menus.settings.touch;
  assert.ok(controls.slider.icon >= FINGER);
});

const light = (hex) => [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16) / 255).map((part) => (part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4)).reduce((sum, part, index) => sum + part * [0.2126, 0.7152, 0.0722][index], 0);

test('the small lines on the end screen stand out from the paper', () => {
  const paper = light(CONFIG.theme.panel);
  [CONFIG.endScreen.story.color, CONFIG.endScreen.hint.color].forEach((color) => assert.ok((paper + 0.05) / (light(color) + 0.05) >= 4.5, color));
});

test('a tip never covers the player it is about, even on a narrow phone', () => {
  phone();
  const game = newRun();
  const state = game.currentState;
  run(game, 1);
  const tips = GUIDE_MOMENTS.flatMap((definition) => definition.pages.map((entry, page) => ({ definition, page, target: entry.target }))).filter(({ target }) => target === 'player' || target === 'stun');
  assert.ok(tips.length >= 3);
  [false, true].forEach((simple) => tips.forEach(({ definition, page }) => {
    game.tutorialProgress.simpleMode = simple;
    game.guide.moment = { definition, context: {}, page };
    const view = game.guide.pageView(state);
    const { x, y, width, height } = game.guide.card.measure(view);
    game.guide.moment = null;
    assert.equal(GuideTarget.overlaps({ left: x, top: y, right: x + width, bottom: y + height }, Spotlight.obstacle(view.target)), false, `${definition.id} ${page + 1}`);
  }));
});

test('tapping an item on a phone brings its Use button into view', () => {
  phone();
  const game = newRun();
  const state = game.currentState;
  const { player } = state;
  state.enemies = [];
  state.spawner.update = () => {};
  player.inventory.add('meatBait', 1);
  const show = (seconds) => {
    run(game, seconds);
    game.render();
  };
  state.openJournal();
  show(1);
  const book = state.journal;
  book.selectTab(book.indexOf('inventory'));
  show(1);
  const tab = book.activeTab;
  const page = book.phone.tabPage;
  const { x, y, size } = tab.slotRect(tab.grid(book.contentRect), 0);
  const slot = page.toScreen({ x, y, width: size, height: size });
  game.input.touch.start(1, { x: slot.x + slot.width / 2, y: slot.y + slot.height / 2 });
  show(1 / 30);
  game.input.touch.end(1);
  show(0.5);
  assert.equal(tab.selectedId, 'meatBait');
  const { y: top, height } = page.toScreen(tab.usePanel(book.contentRect));
  assert.ok(top >= page.view.y && top + height <= page.view.y + page.view.height + 1);
});
