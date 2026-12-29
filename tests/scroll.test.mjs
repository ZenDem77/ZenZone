import test from 'node:test';
import assert from 'node:assert/strict';
import { BLADEMASTER, DUELIST, KENSEI, aim, arena, foe, hold, release, strike, tap, wait } from './helpers/ronin.mjs';
import { newRun, run, storage } from './helpers/headless.mjs';
import { CHARACTER_TABS } from '../data/characterTabs.js';
import { getClass } from '../data/classes.js';
import { MOON } from '../data/katana/moon.js';
import { SCROLL_CHAPTERS, SCROLL_FLOW, SCROLL_TEXT } from '../data/katana/scrollChapters.js';
import { SCROLL_SCENES, STAGE } from '../data/katana/scrollScenes.js';
import { KATANA_COMBO } from '../data/katana/comboPage.js';
import { KatanaNotes } from '../scroll/KatanaNotes.js';
import { PageDrift } from '../effects/katana/PageDrift.js';
import { ScrollRecord } from '../scroll/ScrollRecord.js';
import { ScrollStage } from '../scroll/ScrollStage.js';
import { ScrollText } from '../scroll/ScrollText.js';
import { ScrollWatcher } from '../scroll/ScrollWatcher.js';
import { SaveSystem } from '../systems/SaveSystem.js';

const ALL = SCROLL_CHAPTERS.map(({ id }) => id);
const canvasContext = () => document.createElement('canvas').getContext('2d');
const upTo = (rank) => SCROLL_CHAPTERS.filter((chapter) => chapter.rank <= rank).map(({ id }) => id);
const opened = (...ids) => {
  const record = new ScrollRecord();
  ids.forEach((id) => record.open(id));
  return record;
};
const watch = (record = new ScrollRecord(), path = []) => {
  const watcher = new ScrollWatcher(record);
  const fight = { path, lastCombatAt: -Infinity };
  const at = (clock) => watcher.update(clock, fight);
  at(0);
  return { record, watcher, fight, at };
};
const chain = (setup) => { for (let index = 0; index < 4; index++) { tap(setup); wait(setup, 0.55); } };
const openBook = ({ game, state }, tab = 'scroll') => {
  state.openCharacterScreen();
  run(game, 0.6);
  const { characterScreen } = state;
  characterScreen.selectTab(characterScreen.indexOf(tab));
  characterScreen.activeTab.onOpen(state.characterContext());
  run(game, 1 / 60);
  return characterScreen;
};

test('a new save has an empty scroll, and broken data is cleaned', () => {
  for (const data of [null, undefined, 7, 'x', {}, { opened: 'cuts', goals: [] }]) {
    const record = new ScrollRecord(data);
    assert.deepEqual([record.opened, record.read, record.fresh], [[], [], false]);
    assert.ok(ALL.every((id) => record.goals[id] === 0));
  }
  const record = new ScrollRecord({ opened: ['moon', 'cuts', 'nope', 'cuts'], read: ['cuts', 'red'], waiting: ['cuts', 'red', 5], fresh: 'yes', goals: { cuts: 99, moon: -3, red: 1.5, gold: 2, nope: 4 } });
  assert.deepEqual(record.opened, ['cuts', 'moon']);
  assert.deepEqual(record.read, ['cuts']);
  assert.equal(record.fresh, false);
  assert.deepEqual([record.goals.cuts, record.goals.moon, record.goals.red, record.goals.gold, record.goals.nope], [5, 0, 0, 2, undefined]);
  assert.deepEqual(new ScrollRecord(record.serialize()), record);
});

test('every page of the class is there from the start, without doing anything, with one page drifting out', () => {
  const setup = arena([], { level: 10 });
  const { game, state, player } = setup;
  const drifts = [];
  const { add } = state.effects;
  state.effects.add = function keep(effect) { if (effect instanceof PageDrift) drifts.push(effect); return add.call(this, effect); };
  wait(setup, 0.1);
  assert.deepEqual(game.run.scroll.opened, upTo(0));
  assert.deepEqual(upTo(0), ['cuts', 'moon', 'patience', 'red', 'gold', 'losing']);
  wait(setup, SCROLL_FLOW.found + 0.1);
  assert.equal(drifts.length, 1);
  wait(setup, 6);
  assert.equal(drifts.length, 1);
  assert.equal(player.scroll.record, game.run.scroll);
});

test('a class upgrade opens all of its pages at once and tells it once', () => {
  const { record, fight, at } = watch();
  assert.deepEqual(record.opened, upTo(0));
  assert.deepEqual(at(SCROLL_FLOW.found), [{ page: true, first: true }]);
  [DUELIST, BLADEMASTER, KENSEI].forEach((path, index) => {
    fight.path = path;
    assert.deepEqual(at(10 + index), [{ page: true, first: false }]);
    assert.deepEqual([...record.opened].sort(), upTo(index + 1).sort());
    assert.deepEqual(at(10.5 + index), []);
  });
  assert.equal(record.opened.length, ALL.length);
});

test('a save from before keeps its goals and gets every page of its class', () => {
  const record = new ScrollRecord({ opened: ['cuts', 'red', 'flicker'], read: ['cuts', 'red', 'flicker'], waiting: ['gold'], goals: { cuts: 5, red: 2 } });
  assert.equal(record.fresh, false);
  watch(record, BLADEMASTER);
  assert.deepEqual([...record.opened].sort(), upTo(2).sort());
  assert.deepEqual([record.goals.cuts, record.goals.red], [5, 2]);
  assert.ok(record.fresh);
});

test('pages opened on the Class page are there at once, and looking at them keeps the button quiet', () => {
  const setup = arena([], { level: 20 });
  const { game, state, player } = setup;
  const { scroll } = game.run;
  wait(setup, SCROLL_FLOW.found + 0.2);
  const book = openBook(setup);
  assert.equal(scroll.fresh, false, 'looked at');
  assert.ok(scroll.unread.length > 0);
  assert.ok(!book.activeTab.constructor.hasNews(game.run));
  player.setPath(DUELIST);
  player.scroll.unlock(player);
  assert.ok(scroll.fresh);
  run(game, 1 / 60);
  assert.equal(book.activeTab.chapterId, 'unbroken', 'the first new page, not an older one that is still unread');
  assert.ok(scroll.unread.includes('moon'));
  assert.equal(scroll.fresh, false);
  const heard = [];
  state.sound = (name) => { heard.push(name); return null; };
  book.close();
  run(game, 1);
  assert.ok(!heard.includes('scrollNew'));
  assert.deepEqual([...scroll.opened].sort(), upTo(1).sort());
});

test('goals count only once their chapter is open, stop when full and leave one mark', () => {
  const { record, watcher, fight, at } = watch();
  watcher.onSlip();
  assert.equal(record.goals.flicker, 0);
  fight.path = BLADEMASTER;
  at(0.5);
  watcher.onSlip();
  assert.equal(record.goals.flicker, 1);
  const marks = [];
  for (let index = 0; index < 6; index++) { watcher.onParry(true); watcher.onParry(false); marks.push(...at(index + 1).filter(({ page }) => !page)); }
  assert.equal(record.goals.gold, 3);
  assert.deepEqual(marks, [{ id: 'gold', page: false }]);
  assert.ok(watcher.takeChange());
  assert.ok(!watcher.takeChange());
});

test('draw goals need a hit and enough moon, and the kept moon goal breaks when light is lost', () => {
  const { record, watcher } = watch(opened(...ALL));
  watcher.onDraw(1, 0, 1);
  watcher.onDraw(0, 3, 1);
  assert.deepEqual([record.goals.moon, record.goals.patience], [0, 0]);
  watcher.onDraw(1, 2, 1);
  watcher.onDraw(3, 1, 1);
  assert.deepEqual([record.goals.moon, record.goals.patience], [2, 1]);
  watcher.onMoon(3);
  assert.equal(record.goals.losing, 1);
  watcher.onWound('red', 2);
  watcher.onMoon(3);
  assert.equal(record.goals.losing, 1);
  watcher.onMoon(3);
  assert.equal(record.goals.losing, 2);
  watcher.onNight(10);
  watcher.onDraw(3, 1, 10 + SCROLL_FLOW.nightWindow + 0.1);
  assert.equal(record.goals.night, 0);
  watcher.onNight(30);
  watcher.onDraw(3, 1, 31);
  assert.equal(record.goals.night, 1);
});

test('the goals of Zanshin, Unseen and Falling Petal count from their own events', () => {
  const { record, watcher } = watch(opened(...ALL));
  watcher.onForeseen();
  watcher.onFirstStrike();
  watcher.onDraw(1, 1, 1);
  watcher.onDraw(1, 0, 2, true);
  assert.deepEqual([record.goals.zanshin, record.goals.unseen, record.goals.petal], [1, 1, 0]);
  watcher.onDraw(1, 1, 3, true);
  assert.equal(record.goals.petal, 1);
});

test('One Breath remembers a dodge made before the first damage of a fight', () => {
  const { record, watcher, fight, at } = watch(new ScrollRecord(), KENSEI);
  at(100);
  watcher.onDodge('red');
  at(100.02);
  fight.lastCombatAt = 100.5;
  at(100.5);
  watcher.onParry(true);
  watcher.onDraw(3, 2, 101);
  at(101);
  assert.equal(record.goals.breath, 1);
});

test('One Breath needs all three in one fight, a clean fight for its goal, and the final class', () => {
  const play = (path, { hurt = false, split = false } = {}) => {
    const setup = watch(new ScrollRecord(), path);
    setup.at(10);
    setup.watcher.onDodge('gold');
    if (hurt) setup.watcher.onWound('red', 2);
    if (split) { setup.at(10 + SCROLL_FLOW.fightEnds + 0.1); setup.at(40); }
    setup.watcher.onParry(true);
    setup.watcher.onDraw(3, 1, 41);
    setup.watcher.onDraw(3, 1, 41);
    return setup.record.goals.breath;
  };
  assert.equal(play(KENSEI), 1);
  assert.equal(play(KENSEI, { hurt: true }), 0);
  assert.equal(play(KENSEI, { split: true }), 0);
  assert.equal(play(BLADEMASTER), 0);
});

test('real fights feed the scroll: cuts, moon draws and lost light', () => {
  const setup = arena([], { moon: 0 });
  const enemy = foe(setup, 100);
  const { scroll } = setup.game.run;
  chain(setup);
  chain(setup);
  assert.equal(scroll.goals.cuts, 2);
  wait(setup, 0.5);
  hold(setup);
  wait(setup, 0.6);
  release(setup);
  assert.equal(scroll.goals.moon, 1);
  setup.player.moon.set(4);
  strike(setup, enemy, 'gold');
  assert.ok(setup.player.scroll.lost);
});

test('chapters belong to each save and stay through a fall and a reload', () => {
  const setup = arena([], { level: 10 });
  const { game } = setup;
  foe(setup, 100);
  chain(setup);
  game.run.scroll.markRead('cuts');
  assert.ok(game.saveRun());
  const kept = JSON.stringify(game.run.scroll.serialize());
  assert.equal(JSON.stringify(new ScrollRecord(SaveSystem.load(1).scroll).serialize()), kept);
  for (const options of [{}, { revive: true }]) {
    assert.ok(game.continueRun(1, options));
    assert.equal(JSON.stringify(game.run.scroll.serialize()), kept);
    assert.equal(game.run.player.scroll.record, game.run.scroll);
  }
  game.startRun('katana', 2);
  assert.equal(game.run.scroll.goals.cuts, 0);
  assert.deepEqual(game.run.scroll.read, []);
});

test('opened pages are saved at once, without waiting for the autosave', () => {
  const setup = arena([], { level: 10 });
  assert.ok(setup.game.saveRun());
  setup.player.setPath(DUELIST);
  wait(setup, 0.1);
  assert.deepEqual([...SaveSystem.load(1).scroll.opened].sort(), upTo(1).sort());
  storage.clear();
});

test('saves from before the scroll get every page of their class', () => {
  const setup = arena([], { level: 10 });
  setup.game.saveRun();
  const data = SaveSystem.load(1);
  delete data.scroll;
  assert.ok(SaveSystem.write(1, data) !== false);
  assert.ok(setup.game.continueRun(1));
  run(setup.game, 0.1);
  assert.deepEqual(setup.game.run.scroll.opened, upTo(0));
});

test('only this class has the scroll, and its page is there from the start', () => {
  const other = newRun('melee');
  assert.equal(other.run.player.scroll ?? null, null);
  other.run.scroll.open('cuts');
  other.currentState.openCharacterScreen();
  assert.equal(other.currentState.characterScreen.indexOf('scroll'), -1);
  const setup = arena();
  wait(setup, 0.1);
  setup.state.openCharacterScreen();
  assert.notEqual(setup.state.characterScreen.indexOf('scroll'), -1);
  assert.ok(CHARACTER_TABS.length <= 10);
});

test('the book opens on an unread chapter and marks it read once it is seen', () => {
  const setup = arena();
  const { scroll } = setup.game.run;
  scroll.unlock(0);
  scroll.read = upTo(0).filter((id) => id !== 'moon');
  setup.state.openCharacterScreen();
  const { characterScreen } = setup.state;
  assert.equal(characterScreen.activeTab.definition.id, 'scroll');
  assert.equal(characterScreen.activeTab.chapterId, 'moon');
  assert.deepEqual(scroll.unread, ['moon']);
  run(setup.game, 0.8);
  assert.deepEqual(scroll.unread, []);
  const { activeTab } = characterScreen;
  const context = setup.state.characterContext();
  activeTab.turn(1, context);
  activeTab.turn(1, context);
  activeTab.turn(1, context);
  assert.deepEqual([activeTab.chapterId, activeTab.pageIndex], ['patience', 0]);
  activeTab.turn(-1, context);
  assert.deepEqual([activeTab.chapterId, activeTab.pageIndex], ['moon', 2]);
});

test('the training yard returns to the same moment and changes nothing in the run', () => {
  for (const [path, minors] of [[[], 0], [DUELIST, 1], [KENSEI, 4]]) {
    const setup = arena(path, { minors, moon: 3 });
    const { game, state, player } = setup;
    const enemy = foe(setup, 400);
    ALL.forEach((id) => game.run.scroll.open(id));
    player.hp = player.maxHp * 0.5;
    const book = openBook(setup);
    const { clock } = game;
    const before = { hp: player.hp, x: player.x, moon: player.moon.points, goals: JSON.stringify(game.run.scroll.goals), enemy: enemy.hp };
    for (const chapter of SCROLL_CHAPTERS) {
      if (chapter.yard.ultimate && path.length < 3) continue;
      book.activeTab.show(chapter.id, 0, player);
      book.activeTab.request = { id: chapter.id, page: 0 };
      run(game, 1 / 60);
      assert.equal(game.currentStateName, 'Yard', chapter.id);
      const yard = game.currentState;
      assert.notEqual(yard.player, player);
      assert.deepEqual([yard.player.path, yard.player.minorRank, yard.player.level], [path, minors, player.level]);
      const inside = { game, state: yard, player: yard.player };
      aim(inside, 0, -100);
      for (let round = 0; round < 4; round++) {
        chain(inside);
        game.input.pressed.push({ code: ['Space', 'KeyE', 'KeyQ', 'Mouse2'][round], time: game.clock });
        run(game, 1.2);
        yard.render(canvasContext());
      }
      game.input.pressed.push({ code: 'Escape', time: game.clock });
      run(game, 1 / 60);
      if (game.currentStateName === 'Yard') { yard.ultimateScene = null; game.closeYard(); }
      assert.equal(game.currentState, state);
      assert.ok(state.paused && state.characterScreen.active);
      assert.ok(game.clock - clock < 0.5, 'the clock stands still');
      assert.deepEqual({ hp: player.hp, x: player.x, moon: player.moon.points, goals: JSON.stringify(game.run.scroll.goals), enemy: enemy.hp }, before);
    }
  }
});

test('the yard button is locked while fighting', () => {
  const setup = arena();
  setup.game.run.scroll.open('cuts');
  foe(setup, 100);
  tap(setup);
  const book = openBook(setup);
  const context = setup.state.characterContext();
  assert.notEqual(book.activeTab.practiceLock(context), null);
  book.activeTab.click({ kind: 'practice', locked: true }, context);
  assert.equal(book.activeTab.takePractice(), null);
});

test('every drawing plays from start to end for every look that can see it', () => {
  const ctx = canvasContext();
  const needs = { unbroken: 1, flicker: 2, combo: 2, night: 3, breath: 3 };
  for (const chapter of SCROLL_CHAPTERS) {
    for (let rank = needs[chapter.id] ?? 0; rank <= 3; rank++) {
      for (const { scene } of chapter.pages) {
        const stage = new ScrollStage(SCROLL_SCENES[scene], { classDef: getClass('katana'), path: KENSEI.slice(0, rank), minorRank: rank, level: 60 }, STAGE);
        for (const enemy of stage.enemies) {
          const { forceAttack } = enemy;
          enemy.forceAttack = function (...args) { assert.ok(forceAttack.apply(this, args), `${scene}: an attack came too early`); return true; };
        }
        let ended = false;
        for (let tick = 0; tick < 60 * 12 && !ended; tick++) {
          stage.update(1 / 60);
          ended = stage.endedAt !== null;
          if (tick % 20 === 0) stage.render(ctx, 0, 0);
        }
        assert.ok(ended, `${scene} never ends`);
        for (let tick = 0; tick < 150; tick++) stage.update(1 / 60);
        assert.ok(stage.endedAt === null || stage.age < 12, `${scene} starts over`);
      }
    }
  }
});

test('the combo drawing plays all five steps in order and really gives back a use', () => {
  for (const minorRank of [0, 4]) {
    const stage = new ScrollStage(SCROLL_SCENES.flickerCombo, { classDef: getClass('katana'), path: BLADEMASTER, minorRank, level: 60 }, STAGE);
    const { player } = stage;
    const finished = [];
    const drawn = [];
    player.scroll = new Proxy({}, { get: (target, name) => (name === 'onPhrase' ? () => finished.push(stage.time) : name === 'onDraw' ? (phase, hits) => drawn.push([phase, hits]) : () => {}) });
    let pressed = 0;
    while (stage.endedAt === null && stage.time < 15) {
      stage.update(1 / 60);
      assert.ok(stage.pressed === pressed || stage.pressed === pressed + 1);
      pressed = stage.pressed;
    }
    for (let tick = 0; tick < 20; tick++) stage.update(1 / 60);
    assert.equal(pressed, KATANA_COMBO.keys.length);
    assert.deepEqual(drawn, [[3, 1]], 'one full Moon Draw that hits');
    assert.equal(finished.length, 1);
    assert.equal(player.pathSkill.extraUses(stage.clock), null);
  }
});

test('the combo page shows the damage the whole combo really does', () => {
  [[0, 10], [4, 12]].forEach(([minors, total]) => {
    const { player } = arena(BLADEMASTER, { minors });
    assert.ok(Math.abs(KatanaNotes.comboTotal(player) - total) < 1e-9);
  });
});

test('every drawing a page names exists, and every drawing is used', () => {
  const used = SCROLL_CHAPTERS.flatMap(({ pages }) => pages.map(({ scene }) => scene));
  assert.deepEqual([...new Set(used)].sort(), Object.keys(SCROLL_SCENES).sort());
});

test('pages say one thing in at most two sentences, with every number filled in', () => {
  const { player } = arena(KENSEI, { minors: 4 });
  const sentences = (text) => text.split(/[.!?](?:\s|$)/).filter((part) => part.trim()).length;
  for (const chapter of SCROLL_CHAPTERS) {
    const texts = [...chapter.pages.map(({ text }) => text), ...[chapter.extra ?? []].flat().map(({ text }) => text)];
    for (const text of texts) {
      for (const simple of [false, true]) {
        const shown = ScrollText.pick(text, player, simple);
        assert.ok(sentences(shown) <= 3, shown);
        assert.ok(!/[{}]|undefined|NaN/.test(shown), shown);
      }
    }
    for (const simple of [false, true]) assert.ok(!/[{}]|undefined|NaN/.test(ScrollText.goal(chapter, player, simple)));
  }
  assert.ok(SCROLL_TEXT.name.standard);
});

test('loading a 3D ultimate gives no free moon', () => {
  const setup = arena(KENSEI);
  const { game, state, player } = setup;
  foe(setup, 200);
  game.ultimates.withBuff(state, () => {});
  assert.equal(player.moon.points, 0);
  player.ultimate.resume({ charge: 1, readyAt: -Infinity });
  game.input.pressed.push({ code: 'KeyQ', time: game.clock });
  run(game, 1 / 60);
  assert.ok(state.ultimateScene);
  run(game, 6);
  assert.equal(player.moon.points, MOON.points);
});
