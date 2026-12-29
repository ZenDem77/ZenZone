import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { newRun } from './helpers/headless.mjs';
import { allOnScreen, handsOn } from './helpers/fingers.mjs';
import { CLASSES, getClass } from '../data/classes.js';
import { GLOSSARY_TERMS } from '../data/glossary.js';
import { LessonList } from '../tutorial/LessonList.js';
import { PhoneSizes } from '../systems/PhoneSizes.js';
import { ScreenFit } from '../systems/ScreenFit.js';
import { TouchMode } from '../systems/TouchMode.js';
import { TouchTargets } from '../systems/TouchTargets.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { MenuLayout } from '../ui/menu/MenuLayout.js';

const PHONE = { long: 667, short: 375 };

afterEach(() => {
  PhoneSizes.reset();
  ScreenFit.reset();
  TouchMode.on = false;
  TouchTargets.clear();
});

const open = (screen = null) => {
  const phone = screen !== null;
  if (phone) {
    PhoneSizes.use();
    ScreenFit.use(screen);
  }
  TouchMode.on = phone;
  const game = newRun('melee');
  game.changeState('TutorialHub', { returnTo: 'menu', classId: 'melee' });
  const hands = handsOn(game, phone);
  hands.show(0.6);
  const { hub } = game.currentState;
  return { game, hub, ...hands };
};

[['a computer', null], ['a phone', PHONE]].forEach(([name, screen]) => {
  test(`every lesson can be chosen and started on ${name}, and nothing needs scrolling`, () => {
    const found = new Set();
    const { game, hub, tap, show } = open(screen);
    hub.pages.forEach((page, index) => {
      tap(hub.list.rect(index));
      show(0.4);
      allOnScreen(game, page.definition.id);
      page.lessons?.('melee').forEach((lesson, row) => {
        tap(page.rows.rect(MenuLayout.content, row));
        assert.equal(page.chosen, lesson.id);
        found.add(lesson.id);
      });
    });
    assert.deepEqual([...found].sort(), LessonList.for('melee').map(({ id }) => id).sort());
    tap(hub.list.rect(0));
    tap(hub.startButton);
    show(0.3);
    assert.equal(game.currentStateName, 'Tutorial');
  });

  test(`every word of the glossary is reachable on ${name} and its text fits the page`, () => {
    const { game, hub, tap, show } = open(screen);
    hub.showPage('glossary');
    const { page } = hub;
    const { content } = MenuLayout;
    const seen = new Set();
    for (const simple of [false, true]) {
      game.tutorialProgress.simpleMode = simple;
      page.refresh();
      page.pager.page = 0;
      for (;;) {
        for (const chip of page.chips(hub.middle)) {
          tap(chip);
          assert.equal(page.selectedId, chip.entry.id);
          seen.add(chip.entry.id);
          const { lines: text, lineHeight } = page.layout(game.ctx, content.width, TutorialText.values(getClass('melee')));
          assert.ok(text.lines.length * lineHeight < content.height - 90, chip.entry.id);
        }
        if (page.pager.page === page.pager.count - 1) break;
        tap(page.pager.arrows[1]);
        show();
      }
    }
    assert.deepEqual([...seen].sort(), GLOSSARY_TERMS.filter(({ locked }) => !locked).map(({ id }) => id).sort());
  });
});

test('the arrows change the class of the lessons and the red X leaves', () => {
  const { game, hub, tap } = open(PHONE);
  const offered = new Set([hub.classId]);
  for (let index = 0; index < CLASSES.length; index++) {
    tap(hub.classArrows[1]);
    offered.add(hub.classId);
  }
  assert.equal(offered.size, CLASSES.filter(({ ownGuide }) => !ownGuide).length);
  tap(hub.closeButton);
  assert.equal(game.currentStateName, 'Menu');
});
