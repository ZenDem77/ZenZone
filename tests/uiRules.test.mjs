import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { newRun, press } from './helpers/headless.mjs';
import { handsOn } from './helpers/fingers.mjs';
import { ARENA_BOSSES } from '../data/arenaBosses/index.js';
import { BLESSINGS, BLESSING_VIEW } from '../data/blessings.js';
import { CONFIG } from '../data/config.js';
import { FATE_TOSS } from '../data/usableItems.js';
import { TUTORIAL_UI } from '../data/tutorial.js';
import { PhoneSizes } from '../systems/PhoneSizes.js';
import { TouchMode } from '../systems/TouchMode.js';
import { TouchTargets } from '../systems/TouchTargets.js';
import { BlessingPicker } from '../ui/BlessingPicker.js';
import { OtherTab } from '../ui/OtherTab.js';
import { ArenaResult } from '../ui/arena/ArenaResult.js';
import { BossList } from '../ui/arena/BossList.js';
import { CloseButton } from '../ui/character/CloseButton.js';
import { DangerButton } from '../ui/menu/DangerButton.js';
import { DeletedPanel } from '../ui/saves/DeletedPanel.js';
import { DeletePrompt } from '../ui/saves/DeletePrompt.js';
import { SettingsPanel } from '../ui/settings/SettingsPanel.js';
import { LessonControls } from '../tutorial/LessonControls.js';

const OFFERS = Object.keys(BLESSINGS).slice(0, 3);

afterEach(() => {
  PhoneSizes.reset();
  TouchMode.on = false;
  TouchTargets.clear();
});

const picking = ({ phone = false, coins = 0 } = {}) => {
  if (phone) PhoneSizes.use();
  TouchMode.on = phone;
  const game = newRun();
  const picker = new BlessingPicker();
  picker.open(OFFERS, { count: () => 0, has: () => false }, coins);
  const { input } = game;
  const update = (seconds = 1) => {
    const taken = picker.update(seconds, input);
    input.endTick();
    input.mouse.buttons.clear();
    return taken;
  };
  const click = (rect) => {
    const { x, y, width, height } = picker.big.toScreen(rect);
    Object.assign(input.mouse, { x: x + width / 2, y: y + height / 2 });
    press(game, 'Mouse0');
    return update(0);
  };
  const key = (code) => {
    press(game, code);
    return update(0);
  };
  update();
  return { picker, click, key };
};

[false, true].forEach((phone) => {
  test(`a tap only chooses a blessing and the big button takes it${phone ? ' on a phone' : ''}`, () => {
    const { picker, click } = picking({ phone });
    assert.equal(click(picker.takeButton), null);
    assert.equal(picker.active, true);
    OFFERS.forEach((id, index) => {
      assert.equal(click(picker.cardRect(index)), null);
      assert.equal(picker.chosen, id);
    });
    assert.equal(click(picker.takeButton), OFFERS[2]);
    assert.equal(picker.active, false);
  });
});

test('a number key chooses a blessing, and Enter or the same key again takes it', () => {
  const [first, second] = BLESSING_VIEW.keys;
  const again = picking();
  assert.equal(again.key('Enter'), null);
  assert.equal(again.key(first), null);
  assert.equal(again.key(second), null);
  assert.equal(again.key(second), OFFERS[1]);
  const entered = picking();
  entered.key(first);
  assert.equal(entered.key('Enter'), OFFERS[0]);
});

test('a coin toss stands apart from the main button and forgets the chosen card', () => {
  const { picker, click, key } = picking({ phone: true, coins: 1 });
  key(BLESSING_VIEW.keys[0]);
  assert.ok(picker.tossButton.quiet && !picker.takeButton.quiet);
  assert.ok(picker.tossButton.x + picker.tossButton.width < picker.takeButton.x);
  assert.equal(click(picker.tossButton), BlessingPicker.TOSS);
  picker.toss(OFFERS);
  assert.equal(picker.chosen, null);
  assert.ok(FATE_TOSS.duration > 0);
});

test('windows and pages close with the same red X at the top right', () => {
  const game = newRun();
  const settings = new SettingsPanel(game);
  settings.open();
  const deleted = new DeletedPanel(game);
  const list = new BossList();
  list.open({ entries: ARENA_BOSSES });
  const state = game.currentState;
  handsOn(game, false).key(CONFIG.worldMap.key);
  assert.equal(state.worldMap.active, true);
  for (const { closeButton } of [settings, deleted, list, state.worldMap, state.journal, state.characterScreen]) {
    assert.ok(closeButton instanceof CloseButton);
    assert.ok(closeButton.x + closeButton.width / 2 > CONFIG.canvas.width / 2 && closeButton.y + closeButton.height / 2 < CONFIG.canvas.height / 3);
  }
});

test('the main button stands right of the quiet ones', () => {
  const game = newRun();
  const { playButton, menuButton } = new OtherTab(game);
  assert.ok(menuButton.x + menuButton.width < playButton.x && menuButton.quiet && !playButton.quiet);
  const { buttons } = new ArenaResult();
  assert.deepEqual(buttons.filter(({ quiet }) => !quiet).map(({ action }) => action), ['again']);
  assert.equal(buttons.at(-1).action, 'again');
  const prompt = new DeletePrompt();
  assert.ok(prompt.holdButton instanceof DangerButton);
  assert.ok(prompt.holdButton.x + prompt.holdButton.width < prompt.keepButton.x);
});

test('a lesson has one main button that goes on when the task is done and skips the step before that', () => {
  const controls = new LessonControls();
  controls.place(CONFIG.canvas.width / 2, 100);
  const input = { mouse: { x: controls.main.x + 5, y: controls.main.y + 5 }, wasPressed: (code) => (code === 'Mouse0' ? 0 : null) };
  controls.show(false, { goes: false, skips: true });
  assert.deepEqual([controls.main.label, controls.main.quiet, controls.handleInput(input)], [TUTORIAL_UI.skip.standard, true, 'skip']);
  controls.show(false, { goes: true, skips: true });
  assert.deepEqual([controls.main.label, controls.main.quiet, controls.handleInput(input)], [TUTORIAL_UI.next.standard, false, 'next']);
  controls.show(false, { goes: false, skips: false });
  assert.equal(controls.handleInput(input), null);
});

test('the map closes with a tap on its red X', () => {
  PhoneSizes.use();
  TouchMode.on = true;
  const game = newRun();
  const { show, tap, key } = handsOn(game, true);
  show(0.5);
  key(CONFIG.worldMap.key);
  show(0.5);
  const { worldMap } = game.currentState;
  assert.equal(worldMap.active, true);
  tap(worldMap.closeButton);
  show(0.5);
  assert.equal(worldMap.active, false);
});
