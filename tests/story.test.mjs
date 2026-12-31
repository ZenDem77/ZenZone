import test from 'node:test';
import assert from 'node:assert/strict';
import { press, run } from './helpers/headless.mjs';
import { layWeaponDown, onMap, reachMercy, readyForEnding, until } from './helpers/adventure.mjs';
import { zenRoom } from './helpers/zenRoom.mjs';
import { BossIntro } from '../cinematics/BossIntro.js';
import { DialogueScene } from '../cinematics/DialogueScene.js';
import { EchoScene } from '../cinematics/EchoScene.js';
import { FIRE_SPOTS, NIGHT_SPOT, OLD_GATE } from '../data/friends.js';
import { CONFIG } from '../data/config.js';
import { ITEMS, STORY_BLOSSOM } from '../data/items.js';
import { DOOR, FIREWORKS, LIGHTS, NIGHT, PRACTICE, RACE } from '../data/memories.js';
import { QUESTS } from '../data/quests.js';
import { FRIENDS } from '../data/song.js';
import * as TEXT from '../data/storyText.js';
import { ZEN_LINES } from '../data/zenLines.js';
import { MemoriesTab } from '../ui/character/MemoriesTab.js';
import { Song } from '../systems/Song.js';
import { StoryProgress } from '../systems/StoryProgress.js';
import { QuestLog } from '../world/QuestLog.js';
import { StoryLog } from '../world/StoryLog.js';

const steer = (input, dx, dy) => {
  ['KeyA', 'KeyD', 'KeyW', 'KeyS'].forEach((key) => input.keysDown.delete(key));
  if (Math.abs(dx) > 8) input.keysDown.add(dx > 0 ? 'KeyD' : 'KeyA');
  if (Math.abs(dy) > 8) input.keysDown.add(dy > 0 ? 'KeyS' : 'KeyW');
};

const PLAYERS = {
  matt: (play, { input }) => {
    const goal = play.bag ?? { x: RACE.tree.x - 100, y: 420 };
    steer(input, goal.x - play.hero.x, goal.y - play.hero.y);
  },
  qyrie: (play, game) => { if (play.phase === 'swings' && !play.answered && Math.abs(play.phaseAge - PRACTICE.close) < 0.05) press(game, 'Space'); },
  terence: (play, game) => {
    const lost = Object.values(play.friends).find((friend) => !play.found.includes(friend)) ?? LIGHTS.fire;
    steer(game.input, lost.x - play.hero.x, lost.y - play.hero.y);
    if (play.phase === 'seat') press(game, 'KeyF');
  },
  frank: () => {},
  door: (play, game) => {
    steer(game.input, play.phase === 'choice' && play.tries < DOOR.backTries ? -100 : 100, 0);
    if (play.phase === 'choice' && play.tries >= DOOR.backTries && play.canLeave) press(game, 'KeyF');
  },
  night: (play, game) => {
    const guest = play.guests.find(({ heard }) => !heard);
    const goal = guest ?? play.hero;
    if (play.box) press(game, 'KeyF');
    else {
      Object.assign(play.hero, { x: goal.x, y: goal.y + (guest ? 60 : 0) });
      press(game, 'KeyF');
    }
  },
};

const playThrough = (game, id, seconds) => {
  const { playing } = game.currentState;
  const heard = [];
  const say = playing.subtitle.say.bind(playing.subtitle);
  playing.subtitle.say = (who, entry, simple) => { heard.push(entry); say(who, entry, simple); };
  for (let i = 0; i < seconds * 60 && game.currentStateName === 'Memory'; i++) {
    PLAYERS[id](playing, game);
    game.update();
    if (i % 15 === 0) game.render();
  }
  const done = game.currentStateName !== 'Memory';
  game.input.keysDown.clear();
  return { done, playing, heard };
};

test('every memory can be finished, plays all its lines and returns to the map', () => {
  const { game, state } = onMap(3, 90);
  const expected = {
    matt: Object.values(TEXT.FIRE_LINES.matt),
    qyrie: Object.values(TEXT.FIRE_LINES.qyrie),
    terence: [...TEXT.FIRE_LINES.terence.counts, TEXT.FIRE_LINES.terence.five],
    frank: Object.values(TEXT.FIRE_LINES.frank),
    door: [...TEXT.DOOR_LINES.arrive, TEXT.DOOR_LINES.first, TEXT.DOOR_LINES.snow, TEXT.DOOR_LINES.home, TEXT.DOOR_LINES.one].map(({ text }) => text),
    night: [],
  };
  const { clock } = game;
  for (const id of Object.keys(PLAYERS)) {
    let closed = 0;
    game.openMemory(id, { onClose: () => { closed++; } });
    const { done, playing, heard } = playThrough(game, id, 120);
    assert.ok(done, id);
    assert.deepEqual(heard, expected[id], id);
    assert.equal(closed, 1, id);
    assert.equal(game.currentState, state, id);
    assert.ok(Math.abs(game.clock - clock) < 0.2, id);
    if (id === 'qyrie') assert.equal(playing.met, PRACTICE.swings);
    if (id === 'night') assert.ok(playing.guests.every((guest) => guest.heard) && playing.flower);
  }
});

test('a memory of the story cannot be skipped the first time', () => {
  const { game } = onMap(3, 90);
  for (const id of Object.keys(PLAYERS)) {
    let closed = 0;
    game.openMemory(id, { onClose: () => { closed++; } });
    run(game, 1);
    press(game, 'Enter');
    run(game, 1.5);
    game.render();
    assert.deepEqual([game.currentStateName, closed], ['Memory', 0], id);
    game.closeMemory();
  }
});

test('the night before counts the guests and ends after the last one', () => {
  const { game } = onMap(3, 90);
  game.openMemory('night', { onClose: () => {} });
  run(game, 0.5);
  const { playing } = game.currentState;
  const total = playing.guests.length;
  playing.guests.forEach((guest, index) => {
    assert.match(playing.guide, new RegExp(`${index} of ${total}`));
    assert.notEqual(playing.phase, 'sleep');
    Object.assign(playing.hero, { x: guest.x, y: guest.y + 60 });
    press(game, 'KeyF');
    game.update();
    assert.equal(playing.guide, null);
    game.render();
    for (let i = 0; i < 20 && playing.box; i++) { press(game, 'KeyF'); game.update(); }
  });
  assert.equal(playing.phase, 'sleep');
  assert.equal(playing.guide, null);
  run(game, NIGHT.sleep + 1);
  assert.equal(game.currentStateName, 'Map');
});

test('Enter skips a replayed memory, and Escape pauses it', () => {
  const { game, state } = onMap(3, 90);
  game.openMemory('frank');
  run(game, 0.6);
  press(game, 'Escape');
  run(game, 0.05);
  game.update();
  const { time } = game.currentState.playing;
  run(game, 1);
  game.render();
  assert.equal(game.currentState.playing.time, time);
  press(game, 'Escape');
  run(game, 0.05);
  run(game, 0.1);
  press(game, 'Enter');
  run(game, 1);
  assert.equal(game.currentState, state);
  assert.ok(FIREWORKS.waves > 0);
});

test('the four campfires count in any order, keep their progress and wake the word', () => {
  const { game, state, player } = onMap(3, 90);
  game.run.quests.finished = ['pages', 'witness', 'keybearer'];
  state.quests.accept('campfires', state.settlements.residents.find(({ id }) => id === 'ysolde'), state);
  const order = ['qyrie', 'frank', 'matt', 'terence'];
  order.forEach((id, index) => {
    Object.assign(player, { x: FIRE_SPOTS[id].x, y: FIRE_SPOTS[id].y + 60 });
    state.enemies = [];
    run(game, 0.1);
    assert.equal(state.spots.near?.id, id);
    press(game, 'KeyF');
    game.update();
    assert.ok(until(game, () => game.currentStateName === 'Memory', 6), id);
    game.saveRun();
    run(game, 0.5);
    game.currentState.playing.end();
    run(game, 1);
    assert.equal(game.currentState, state);
    assert.equal(game.run.story.fires.length, index + 1);
    assert.equal(new StoryLog(JSON.parse(JSON.stringify(game.run.story.serialize()))).fires.length, index + 1);
  });
  run(game, 0.1);
  assert.equal(game.run.quests.find('campfires').done, true);
  assert.ok(game.tutorialProgress.words.has('batak'));
});

test('the story spots lie on open ground', () => {
  const { state } = onMap(3, 90);
  for (const { x, y } of [...Object.values(FIRE_SPOTS), NIGHT_SPOT, OLD_GATE]) {
    const body = { x, y, radius: 26 };
    state.map.resolveCircle(body);
    assert.ok(Math.hypot(body.x - x, body.y - y) < 40, `${x},${y}`);
  }
});

test('walking Ebba home ends at the old gate with her story', () => {
  const { game, state, player } = onMap(3, 90);
  const { quests } = game.run;
  quests.finished = ['pages'];
  state.quests.accept('witness', state.settlements.residents.find(({ id }) => id === 'hroald'), state);
  const quest = quests.find('witness');
  player.guard(game.clock, Infinity);
  Object.assign(quest, { stage: 2, site: { x: OLD_GATE.x + 420, y: OLD_GATE.y + 160 } });
  let scene = null;
  until(game, () => {
    state.enemies = [];
    if (quest.site && !state.storyScene) Object.assign(player, { x: quest.site.x + 50, y: quest.site.y });
    scene = state.storyScene;
    return scene;
  }, 60);
  assert.ok(scene instanceof DialogueScene);
  assert.equal(quest.done, true);
  run(game, 0.5);
  press(game, 'Enter');
  run(game, 0.5);
  assert.equal(state.storyScene, scene);
  until(game, () => { press(game, 'KeyF'); return !state.storyScene; }, 30);
  assert.ok(state.storyScene === null);
  assert.ok(game.run.story.told.includes('flowers'));
});

test('story talks close with the quest given or paid, even when skipped', () => {
  const { game, state } = onMap(3, 90);
  const { quests } = game.run;
  quests.finished = ['pages', 'witness', 'keybearer', 'campfires'];
  const ysolde = state.settlements.residents.find(({ id }) => id === 'ysolde');
  Object.assign(state.player, { x: ysolde.x, y: ysolde.y + 70 });
  const talk = () => {
    state.openTalk(ysolde);
    run(game, 0.5);
    press(game, 'Enter');
    run(game, 1);
  };
  talk();
  assert.ok(quests.find('echoes'));
  quests.find('echoes').done = true;
  game.run.story.door = true;
  talk();
  assert.ok(quests.finished.includes('echoes'));
  assert.ok(state.storyScene === null);
});

test('the door opens by the gate, or through the book for older saves', () => {
  const { game, state } = onMap(3, 90);
  const { quests, story } = game.run;
  FRIENDS.forEach((id) => story.remember('fires', id));
  quests.finished = ['pages', 'witness', 'keybearer', 'campfires', 'echoes'];
  assert.equal(StoryProgress.doorWaitsInBook(game.run), true);
  assert.equal(StoryProgress.pointer(game.run), TEXT.STORY_POINTERS.book);
  const ysolde = state.settlements.residents.find(({ id }) => id === 'ysolde');
  Object.assign(state.player, { x: ysolde.x, y: ysolde.y + 70 });
  state.openTalk(ysolde);
  run(game, 0.5);
  press(game, 'Enter');
  assert.ok(until(game, () => game.currentStateName === 'Memory', 3));
  assert.equal(story.door, false);
  run(game, 0.5);
  game.currentState.playing.end();
  run(game, 1.2);
  assert.equal(story.door, true);
  assert.equal(StoryProgress.nightWaits(game.run), true);
  story.door = false;
  quests.finished = ['pages', 'witness', 'keybearer', 'campfires'];
  state.storyScene = null;
  const quest = quests.accept('echoes', false);
  quest.done = true;
  state.enemies = [];
  assert.ok(until(game, () => game.currentStateName === 'Memory', 3));
});

test('the night before gives the flower once and unlocks the last fight', () => {
  const { game, state, player } = onMap(3, 90);
  readyForEnding(game);
  game.run.story.night = false;
  player.inventory.remove(STORY_BLOSSOM.id);
  Object.assign(player, { x: NIGHT_SPOT.x, y: NIGHT_SPOT.y + 60 });
  state.enemies = [];
  run(game, 0.1);
  assert.equal(StoryProgress.lastFight(game.run), false);
  assert.ok(state.mapMarkers().some(({ id, note }) => id === 'night' && note.name));
  press(game, 'KeyF');
  run(game, 0.6);
  game.currentState.playing.end();
  run(game, 1.2);
  assert.equal(player.inventory.count(STORY_BLOSSOM.id), 1);
  assert.equal(StoryProgress.lastFight(game.run), true);
});

test('guests are the people you helped, and older saves fall back to trust', () => {
  const { game } = onMap(3, 90);
  const { quests } = game.run;
  assert.deepEqual(StoryProgress.guests(game.run), NIGHT.order);
  quests.helped = ['odile', 'wick', 'pell', 'tobin', 'ebba'];
  assert.deepEqual(StoryProgress.guests(game.run), [...NIGHT.order, 'wick', 'tobin', 'odile']);
  const old = new QuestLog({ trust: { evermoor: 50 } });
  assert.ok(old.friends.includes('wick'));
  assert.equal(StoryProgress.guests({ quests: old }).length, NIGHT.order.length + NIGHT.extra);
});

test('the echoes speak once each, before the blessings are offered', () => {
  const { game, state } = onMap(3, 90);
  const gate = { id: 9, rank: 'S', theme: 'violet', x: 0, y: 0, seed: 5, level: 80, story: true, progress: { floor: 1, picks: [0, 0], cleared: false, fallen: [], looted: false, held: {}, pending: 0, offers: 0 } };
  game.run.gates.open.push(gate);
  game.changeState('Dungeon', { player: state.player, gate });
  const dungeon = game.currentState;
  dungeon.intro?.skip();
  run(game, 0.1);
  dungeon.player.guard(game.clock, Infinity);
  const { boss } = dungeon;
  boss.hp = 1;
  boss.takeDamage(1e7, game.clock, null);
  assert.ok(until(game, () => dungeon.storyScene instanceof EchoScene, 12));
  assert.equal(dungeon.picker.active, false);
  assert.deepEqual(game.run.story.echoes, ['matt']);
  assert.ok(until(game, () => dungeon.picker.active, 12));
});

test('in the last fight he stops at the edge and nothing hurts him any more', () => {
  const visit = zenRoom(3);
  const { game } = visit;
  readyForEnding(game);
  assert.equal(BossIntro.linesFor(game.run), ZEN_LINES.last);
  assert.equal(BossIntro.linesFor(game.run), null);
  const state = reachMercy(visit);
  const { boss, mercy, player } = state;
  assert.ok(mercy);
  assert.equal(state.soundscape, null);
  const { hp } = boss;
  assert.ok(hp > 0 && hp <= boss.maxHp * 0.0101);
  for (const key of ['Mouse0', 'KeyE', 'KeyQ']) {
    press(game, key);
    run(game, 0.5);
    game.render();
    assert.ok(mercy.holding, key);
    run(game, 2);
  }
  assert.equal(boss.hp, hp);
  assert.ok(player.alive && player.hp === player.maxHp);
  assert.equal(game.run.story.ended, false);
  run(game, 30);
  assert.equal(state.ending, null);
  assert.ok(mercy.promptAlpha > 0);
});

test('leaving during the wait brings you back to it, and laying the weapon down is a full win', () => {
  const visit = zenRoom(3);
  const { game } = visit;
  readyForEnding(game);
  reachMercy(visit);
  game.exitRun(true);
  game.continueRun(1);
  const state = game.currentState;
  assert.equal(game.currentStateName, 'BossRoom');
  assert.ok(until(game, () => state.mercy, 3));
  assert.equal(game.run.player.inventory.count(STORY_BLOSSOM.id), 1);
  const lay = layWeaponDown({ game });
  assert.ok(lay);
  const { story } = game.run;
  assert.ok(story.laidDown && story.ended);
  assert.ok(game.run.bossesDefeated.includes(3));
  assert.ok(game.run.keepsakes.includes('zen'));
  assert.equal(game.run.player.inventory.count(STORY_BLOSSOM.id), 0);
  assert.ok(until(game, () => game.currentStateName === 'End', 90));
  assert.equal(game.run.player.unarmed, false);
  assert.equal(StoryProgress.lastFight(game.run), false);
});

test('a save that already saw the ending can play the last fight once and is not paid twice', () => {
  const visit = zenRoom(3);
  const { game } = visit;
  readyForEnding(game);
  game.run.story.ended = true;
  game.run.keepsakes.push('zen');
  game.run.markBossDefeated();
  game.run.crystalsClaimed.push(3);
  const before = game.run.player.inventory.serialize();
  const state = reachMercy(visit);
  assert.equal(state.boss.peaceful, false);
  layWeaponDown(visit);
  delete before[STORY_BLOSSOM.id];
  assert.deepEqual(game.run.player.inventory.serialize(), before);
  assert.equal(game.run.keepsakes.filter((id) => id === 'zen').length, 1);
});

test('the song waits for its last note, and Batak is said seven times', () => {
  const { game } = onMap(3, 90);
  FRIENDS.forEach((id) => game.run.story.remember('fires', id));
  assert.deepEqual(Song.notes(game.run), FRIENDS);
  game.run.story.ended = true;
  assert.deepEqual(Song.notes(game.run), [...FRIENDS, 'zen']);
  const said = (value) => (typeof value === 'string' ? Number(/batak/i.test(value)) : Object.entries(value ?? {}).reduce((sum, [key, child]) => sum + (key === 'simple' ? 0 : said(child)), 0));
  assert.equal(said({ ...TEXT }) + said(ZEN_LINES), 7);
});

test('the Memories page shows only what was seen and asks to replay it', () => {
  const { game, state } = onMap(3, 90);
  const tab = new MemoriesTab({ id: 'memories', label: 'Memories' });
  const { story, quests } = game.run;
  const context = { state };
  story.remember('fires', 'matt');
  tab.onOpen(context);
  assert.deepEqual(MemoriesTab.entries(game.run).filter(({ id }) => id).map(({ id }) => id), ['matt']);
  assert.equal(tab.chosen, 'matt');
  tab.act(context);
  assert.equal(tab.takeRequest(), 'matt');
  assert.equal(tab.takeRequest(), null);
  quests.finished.push('pages');
  tab.chooseRow('list');
  tab.act(context);
  assert.deepEqual([tab.reading, tab.takeRequest()], [true, null]);
  tab.act(context);
  assert.equal(tab.reading, false);
  game.openMemory('ending');
  assert.equal(game.currentStateName, 'Ending');
  press(game, 'Escape');
  run(game, 0.05);
  run(game, 0.1);
  assert.equal(game.currentState, state);
});

test('every story quest with a talk has one, and older saves with chapter five active are kept', () => {
  Object.keys(QUESTS).filter((id) => QUESTS[id].story).forEach((id) => assert.ok(TEXT.STORY_TALKS[id].offer && TEXT.STORY_TALKS[id].done, id));
  const { game, state } = onMap(3, 90);
  const { quests } = game.run;
  quests.finished = ['pages', 'witness', 'keybearer'];
  quests.accept('echoes', false).done = true;
  const ysolde = { id: 'ysolde' };
  assert.equal(state.quests.conversation(ysolde, state).scene, TEXT.STORY_TALKS.echoes.early);
  quests.finish('echoes');
  assert.equal(quests.offerFrom('ysolde'), 'campfires');
});

test('every item has a size, so its icon is drawn in the bag', () => {
  for (const { id, kind } of Object.values(ITEMS)) assert.ok(CONFIG.itemDrops.size[kind] > 0, id);
});

test('a paused memory says it is paused and how to go on, and goes on where it was', () => {
  ['paused', 'pausedNote'].forEach((key) => ['standard', 'simple'].forEach((way) => assert.ok(TEXT.MEMORIES_TEXT[key]?.[way], key)));
  ['standard', 'simple'].forEach((way) => assert.doesNotMatch(TEXT.MEMORIES_TEXT.pausedNote.touch[way], /Esc|Enter/));
  const { game } = onMap();
  game.openMemory('night', { onClose: () => {} });
  run(game, 0.5);
  const { currentState } = game;
  press(game, 'Escape');
  run(game, 0.05);
  assert.ok(currentState.paused);
  press(game, 'Escape');
  run(game, 0.05);
  run(game, 0.2);
  assert.equal(currentState.paused, false);
  assert.equal(game.currentState, currentState);
});

test('between two guests of the night before, the one not heard yet speaks', () => {
  const { game } = onMap(3, 90);
  game.openMemory('night', { onClose: () => {} });
  run(game, 0.5);
  const { playing } = game.currentState;
  const [near, far] = playing.guests.filter(({ id }) => ['ebba', 'hroald'].includes(id));
  near.heard = true;
  Object.assign(playing.hero, { x: near.x + 50, y: near.y - 27 });
  assert.ok(Math.hypot(near.x - playing.hero.x, near.y - playing.hero.y) < Math.hypot(far.x - playing.hero.x, far.y - playing.hero.y));
  assert.equal(playing.nearGuest, far);
  far.heard = true;
  assert.equal(playing.nearGuest, near);
});
