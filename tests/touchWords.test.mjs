import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import './helpers/headless.mjs';
import { CLASSES } from '../data/classes.js';
import { TUTORIAL_LESSONS } from '../data/tutorial.js';
import { KEYBOARD_WORDS } from '../data/touchWords.js';
import { TouchMode } from '../systems/TouchMode.js';
import { TouchWords } from '../tutorial/TouchWords.js';
import { TutorialText } from '../tutorial/TutorialText.js';

afterEach(() => { TouchMode.on = false; });

test('texts keep their keys on a computer and name buttons on a phone', () => {
  const text = { standard: 'Press {healKey} to heal. Hold left mouse, then press Space.', simple: 'Click right.' };
  const say = (simple) => TutorialText.pick(text, simple, TutorialText.values());
  assert.match(say(false), /Hold left mouse, then press Space/);
  assert.equal(say(true), 'Click right.');
  TouchMode.on = true;
  assert.equal(say(false), 'Press the heal button to heal. Hold the attack button, then press the guard button.');
  assert.equal(say(true), 'Tap the dash button.');
});

test('a text of its own for touch wins', () => {
  const text = { standard: 'Esc to leave', simple: 'Esc', touch: { standard: 'Pause button to leave', simple: 'Pause' } };
  assert.equal(TutorialText.pick(text, false), 'Esc to leave');
  TouchMode.on = true;
  assert.equal(TutorialText.pick(text, true), 'Pause');
});

test('no lesson tells a phone player to use a key, for any class', () => {
  TouchMode.on = true;
  for (const classDef of CLASSES) {
    for (const { steps } of TUTORIAL_LESSONS) {
      for (const { title, text, hint } of steps) {
        for (const simple of [false, true]) {
          for (const entry of [title, text, hint].filter(Boolean)) {
            const said = TutorialText.pick(entry, simple, TutorialText.values(classDef));
            assert.doesNotMatch(said, KEYBOARD_WORDS, said);
          }
        }
      }
    }
  }
});

test('the four walking keys become one stick', () => {
  assert.equal(TouchWords.caps(['W', 'A', 'S', 'D']).length, 4);
  TouchMode.on = true;
  assert.deepEqual(TouchWords.caps(['W', 'A', 'S', 'D']).map(({ label }) => label), ['STICK']);
  assert.equal(TouchWords.caps(['SPACE'])[0].label, 'GUARD');
});
