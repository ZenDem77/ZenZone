import test from 'node:test';
import assert from 'node:assert/strict';
import { press, run } from './helpers/headless.mjs';
import { onMap } from './helpers/adventure.mjs';
import { STORY_HINTS } from '../data/storyQuest.js';
import { SONG_NOTES } from '../data/song.js';
import { SOUNDS } from '../data/sounds.js';
import { QUESTS } from '../data/quests.js';
import { StoryText } from '../quests/StoryText.js';
import { StoryProgress } from '../systems/StoryProgress.js';
import { QuestsTab } from '../ui/character/QuestsTab.js';

const giver = (state, id) => state.settlements.residents.find((entry) => entry.id === QUESTS[id].giver);
const step = (game) => StoryProgress.step(game.run);

test('the next story step is always known, from the first stranger to the last fight', () => {
  const { game, state } = onMap(3, 80);
  const { quests, story, companion } = game.run;
  assert.deepEqual([step(game).id, step(game).offered], ['pages', undefined]);
  assert.match(StoryText.goal(step(game), false), /Evermoor.*0 of 2/);
  quests.trust.evermoor = 2;
  assert.equal(step(game).offered, true);
  companion.found = true;
  StoryProgress.chapters.forEach((id, index) => {
    if (id === 'keybearer') {
      assert.equal(step(game).id, 'naming');
      companion.named = true;
    }
    assert.equal(step(game).id, id);
    assert.equal(StoryProgress.petals(game.run), index);
    state.quests.accept(id, giver(state, id), state);
    assert.equal(step(game).quest.id, id);
    assert.equal(state.chapterCard.quest.id, id);
    run(game, 2);
    game.render();
    quests.find(id).done = true;
    assert.equal(state.quests.storyMark(giver(state, id)), 'ready');
    state.quests.finish(id, giver(state, id), state);
  });
  assert.equal(StoryProgress.petals(game.run), 5);
  assert.equal(step(game).id, 'door');
  story.door = true;
  assert.equal(step(game).id, 'night');
  story.night = true;
  assert.equal(step(game).id, 'last');
  story.laidDown = true;
  assert.equal(step(game).id, 'told');
  for (const simple of [false, true]) assert.ok(StoryText.label(step(game), simple) && StoryText.line(step(game), simple));
});

test('a full quest log still says where the story goes next', () => {
  const { game, state } = onMap(3, 80);
  const { quests } = game.run;
  quests.trust.evermoor = 2;
  ['apples', 'bait', 'prowler'].forEach((id) => quests.accept(id, false));
  assert.equal(quests.isFull, true);
  assert.match(StoryText.goal(step(game), false), /carry 3 quests/);
  const marker = state.mapMarkers().find(({ id }) => id === 'story');
  const { x, y } = giver(state, 'pages');
  assert.deepEqual([marker.x, marker.y, marker.story], [x, y, true]);
});

test('Apex speaks of the five names once, and the entrance hints without closing', () => {
  const { game, state, player } = onMap(3, 80);
  const said = [];
  const announce = state.announce.bind(state);
  state.announce = (entry, ...rest) => { said.push(entry); announce(entry, ...rest); };
  run(game, 12);
  assert.equal(said.filter((entry) => entry === STORY_HINTS.arrive.text).length, 1);
  assert.ok(game.run.story.told.includes(STORY_HINTS.arrive.id));
  said.length = 0;
  state.areaNotice.clear();
  Object.assign(player, { x: state.entrance.x, y: state.entrance.y + STORY_HINTS.door.near - 60 });
  state.enemies = [];
  run(game, 1);
  assert.equal(said.filter((entry) => entry === STORY_HINTS.door.missing).length, 1);
});

test('each chapter adds a note of the song, and none of them plays the last one', () => {
  StoryProgress.chapters.forEach((id, index) => {
    const { runs } = SOUNDS[`chapter${index + 1}`];
    assert.equal(runs[0].notes.length, Math.min(4, index + 1));
    assert.ok(!runs[0].notes.includes(SONG_NOTES.zen));
  });
});

test('the Quests page shows the story on top and tracks its quest', () => {
  const { game, state } = onMap(3, 80);
  const { quests } = game.run;
  quests.accept('apples', false);
  quests.accept('pages', false);
  quests.accept('bait', false);
  const tab = new QuestsTab({ id: 'quests', label: 'Quests' });
  const rect = { x: 700, y: 60, width: 462, height: 532 };
  const story = tab.buttons(rect, quests.find('pages'), quests, false).track;
  const first = tab.buttons(rect, quests.find('apples'), quests, false).track;
  const second = tab.buttons(rect, quests.find('bait'), quests, false).track;
  assert.ok(story.y < first.y && first.y < second.y);
  tab.update({ mouse: { x: story.x + 5, y: story.y + 5 }, wasPressed: (code) => (code === 'Mouse0' ? 0 : null) }, rect, { state });
  assert.equal(quests.tracked, 'pages');
  press(game, 'KeyI');
});
