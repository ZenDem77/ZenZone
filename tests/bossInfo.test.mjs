import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { run } from './helpers/headless.mjs';
import { handsOn } from './helpers/fingers.mjs';
import { apexVisit, arenaFight } from './helpers/moonglass.mjs';
import { recorder } from './helpers/recorder.mjs';
import { ARENA_PASH } from '../data/arenaBosses/pash.js';
import { ARENA_YORI } from '../data/arenaBosses/yori.js';
import { BOSS_ICONS } from '../data/bossIcons.js';
import { CONFIG } from '../data/config.js';
import { INFO_SCREEN } from '../data/moonglassScreen.js';
import { PATCH_NOTES } from '../data/patchNotes.js';
import { BossIcon } from '../render/BossIcon.js';
import { PhoneSizes } from '../systems/PhoneSizes.js';
import { ScreenFit } from '../systems/ScreenFit.js';
import { TouchMode } from '../systems/TouchMode.js';
import { TouchTargets } from '../systems/TouchTargets.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { BossInfo } from '../ui/arena/BossInfo.js';
import { NotesPage } from '../ui/notes/NotesPage.js';

const BOSSES = [ARENA_PASH, ARENA_YORI];

afterEach(() => {
  PhoneSizes.reset();
  ScreenFit.reset();
  TouchMode.on = false;
  TouchMode.pressing = false;
  TouchTargets.clear();
});

for (const entry of BOSSES) {
  test(`the info page of ${entry.id} fits, fills every number and names no key, in both text styles`, () => {
    for (const simple of [false, true]) {
      const say = (words) => TutorialText.pick(words, simple, BossInfo.values(entry));
      entry.info.forEach((groups, index) => {
        const { parts, height } = BossInfo.lay(recorder(), groups, INFO_SCREEN.columns[index].width, say);
        assert.ok(INFO_SCREEN.body.y + height <= INFO_SCREEN.body.bottom, `column ${index}: ${height}`);
        for (const { text } of parts) assert.doesNotMatch(text, /[{}]|undefined|NaN|\b(Space|Shift|click|mouse|press)\b/i, text);
      });
    }
    const colors = entry.info.flat().flatMap(({ rows }) => rows).map(({ color }) => color).filter(Boolean);
    assert.deepEqual(colors, ['red', 'gold', 'blue']);
  });
}

for (const phone of [false, true]) {
  test(`Info opens from the boss screen and the pause menu and closes again${phone ? ' on a phone' : ''}`, () => {
    if (phone) {
      ScreenFit.use({ long: 844, short: 390, notch: 47 });
      PhoneSizes.use();
      TouchMode.on = true;
    }
    for (const { id } of BOSSES) {
      const { game, state } = apexVisit();
      const hands = handsOn(game, phone);
      state.openBossList(id);
      hands.show(0.5);
      const { bossList } = state;
      hands.tap(bossList.infoButton);
      assert.equal(bossList.info.entry?.id, id);
      assert.ok(bossList.active);
      hands.tap(bossList.info.closeButton);
      assert.ok(!bossList.info.active && bossList.active);

      const fight = arenaFight({ id });
      const held = handsOn(fight.game, phone);
      const { pauseMenu } = fight.state;
      fight.state.pause();
      held.show(0.5);
      held.tap(pauseMenu.button('info'));
      assert.equal(pauseMenu.info.entry?.id, id);
      held.tap(pauseMenu.info.closeButton);
      assert.ok(!pauseMenu.info.active && fight.state.paused);
      pauseMenu.buttons.forEach(({ x, width, height }) => assert.ok(Math.min(width, height) >= 64 && x >= ScreenFit.edge && x + width <= ScreenFit.right));
    }
  });
}

test('Escape closes only the info page first, and the fight never starts behind it', () => {
  const { game, state } = apexVisit();
  const hands = handsOn(game, false);
  state.openBossList('yori');
  hands.show(0.5);
  hands.tap(state.bossList.infoButton);
  hands.key('Enter');
  hands.key('ArrowLeft');
  assert.deepEqual([game.currentStateName, state.bossList.entry.id, state.bossList.info.active], ['Map', 'yori', true]);
  hands.key('Escape');
  assert.ok(state.bossList.active && !state.bossList.info.active);
  const fight = arenaFight({ id: 'yori' });
  const held = handsOn(fight.game, false);
  fight.state.pause();
  held.show(0.3);
  held.tap(fight.state.pauseMenu.button('info'));
  held.key('Escape');
  assert.ok(fight.state.paused && !fight.state.pauseMenu.info.active);
  held.key('Escape');
  assert.equal(fight.state.paused, false);
  run(fight.game, 0.1);
});

test('every boss has an icon that can be drawn, and only known bosses stand in the patch notes', () => {
  assert.deepEqual(Object.keys(BOSS_ICONS).sort(), ['frank', 'kiyo', 'matt', 'pash', 'qyrie', 'terence', 'yori', 'zen']);
  for (const id of Object.keys(BOSS_ICONS)) BossIcon.render(recorder(), id, 0, 0);
  const pictured = PATCH_NOTES.flatMap(({ sections }) => sections.flatMap(({ entries }) => entries)).map(({ boss }) => boss).filter(Boolean);
  assert.ok(pictured.includes('yori'));
  for (const id of pictured) assert.ok(BOSS_ICONS[id] && !BOSS_ICONS[id].secret, id);
});

test('a boss in the patch notes gets a picture and its own name', () => {
  const page = new NotesPage();
  const ctx = recorder();
  const words = [];
  ctx.fillText = (text) => words.push(text);
  page.lay(ctx, { sections: [{ id: 'foes', name: 'Bosses', entries: [{ boss: 'qyrie', text: 'Changed.' }] }] }, 800);
  page.render(ctx, { x: 0, y: 0, width: 800, height: CONFIG.canvas.height }, 0);
  assert.ok(words.includes(BossIcon.nameOf('qyrie')));
});

test('the notes show the icon and the name of every boss, and nothing else about Kiyo', () => {
  const entry = PATCH_NOTES.flatMap(({ sections }) => sections.flatMap(({ entries }) => entries)).find(({ gallery }) => gallery);
  const known = Object.keys(BOSS_ICONS);
  assert.deepEqual([...entry.gallery].sort(), known.sort());
  const page = new NotesPage();
  const ctx = recorder();
  const words = [];
  ctx.fillText = (text) => words.push(text);
  page.lay(ctx, { sections: [{ id: 'foes', name: 'Bosses', entries: [entry] }] }, 846);
  page.render(ctx, { x: 0, y: 0, width: 846, height: CONFIG.canvas.height }, 0);
  for (const id of known) assert.ok(words.includes(BossIcon.nameOf(id)), id);
  assert.doesNotMatch(entry.text, /kiyo|lake|snake|python/i);
});
