import test from 'node:test';
import assert from 'node:assert/strict';
import { DEATH, arena, chain, foe } from './helpers/reaper.mjs';
import { run } from './helpers/headless.mjs';
import { withGl } from './helpers/solid.mjs';
import { getClass } from '../data/classes.js';
import { AGONY_TIMES } from '../data/reaper/agony.js';
import { REAPER_BOOK } from '../data/reaper/book.js';
import { REAPER_COMBOS } from '../data/reaper/comboList.js';
import { ComboPage } from '../ui/character/ComboPage.js';
import { ComboScript } from '../scroll/ComboScript.js';
import { ComboTotals } from '../scroll/ComboTotals.js';
import { REAPER_CHAPTERS } from '../data/reaper/scrollChapters.js';
import { REAPER_SCENES } from '../data/reaper/scrollScenes.js';
import { TEMPER } from '../data/reaper/temper.js';
import { STAGE } from '../data/katana/scrollScenes.js';
import { LoadingScreen } from '../ui/LoadingScreen.js';
import { ReaperWatcher } from '../scroll/ReaperWatcher.js';
import { ScrollRecord } from '../scroll/ScrollRecord.js';
import { ScrollStage } from '../scroll/ScrollStage.js';
import { ScrollText } from '../scroll/ScrollText.js';

const NEW = () => new ScrollRecord(null, 'scythe');
const ready = ({ game, state }) => game.ultimates.steps(state).forEach((step) => { for (let i = 0; i < 50 && step() === LoadingScreen.WAIT; i++); });

test('every drawing plays from start to end for every class that can see it', () => {
  const ctx = document.createElement('canvas').getContext('2d');
  for (const chapter of REAPER_CHAPTERS) {
    for (let { rank } = chapter; rank <= 3; rank++) {
      for (const { scene } of chapter.pages) {
        const stage = new ScrollStage(REAPER_SCENES[scene], { classDef: getClass('scythe'), path: DEATH.slice(0, rank), minorRank: rank, level: 60 }, STAGE);
        let ended = false;
        for (let tick = 0; tick < 60 * 14 && !ended; tick++) {
          stage.update(1 / 60);
          ended = stage.endedAt !== null;
          if (tick % 20 === 0) stage.render(ctx, 0, 0);
        }
        assert.ok(ended, `${scene} never ends`);
      }
    }
  }
});

test('every drawing a page names exists, and every drawing is used', () => {
  assert.deepEqual([...new Set(REAPER_CHAPTERS.flatMap(({ pages }) => pages.map(({ scene }) => scene)))].sort(), Object.keys(REAPER_SCENES).sort());
});

test('pages say one thing in few sentences, with every number filled in, and never name another class', () => {
  const sentences = (text) => text.split(/[.!?](?:\s|$)/).filter((part) => part.trim()).length;
  for (const [rank, minors] of [[0, 0], [1, 2], [2, 4], [3, 4]]) {
    const { player } = arena(DEATH.slice(0, rank), { minors });
    for (const chapter of REAPER_CHAPTERS.filter((chapter) => chapter.rank <= rank)) {
      const texts = [...chapter.pages.map(({ text }) => text), ...[chapter.extra ?? []].flat().map(({ text }) => text)];
      for (const simple of [false, true]) {
        const shown = [...texts.map((text) => ScrollText.pick(text, player, simple)), ScrollText.goal(chapter, player, simple)];
        for (const line of shown) {
          assert.doesNotMatch(line, /[{}]|NaN|undefined|ronin|katana|archer|\bmage/i, chapter.id);
          assert.ok(sentences(line) <= 3, line);
        }
      }
    }
  }
});

test('the training yard plays every page and changes nothing in the run', () => {
  for (const [rank, minors] of [[0, 0], [1, 2], [3, 4]]) {
    const setup = arena(DEATH.slice(0, rank), { minors, blood: 0.05 });
    const { game, state, player } = setup;
    const enemy = foe(setup, 400);
    REAPER_CHAPTERS.forEach(({ id }) => game.run.scroll.open(id));
    player.hp = player.maxHp * 0.5;
    state.openCharacterScreen();
    run(game, 0.6);
    const { characterScreen: book } = state;
    book.selectTab(book.indexOf('scroll'));
    book.activeTab.onOpen(state.characterContext());
    run(game, 1 / 60);
    const look = () => ({ hp: player.hp, x: player.x, blood: player.blood.share, goals: JSON.stringify(game.run.scroll.goals), enemy: enemy.hp });
    const before = look();
    for (const chapter of [REAPER_COMBOS, ...REAPER_CHAPTERS.filter((chapter) => chapter.rank <= rank)]) {
      book.activeTab.show(chapter.id, 0, player);
      book.activeTab.request = { id: chapter.id, page: 0 };
      run(game, 1 / 60);
      assert.equal(game.currentStateName, 'Yard', chapter.id);
      const yard = game.currentState;
      const inside = { game, state: yard, player: yard.player };
      for (const keys of ['LLLEEE', 'LLEE']) {
        chain(inside, keys);
        game.input.pressed.push({ code: keys === 'LLEE' ? 'KeyQ' : 'Mouse2', time: game.clock });
        run(game, 1);
        yard.render(document.createElement('canvas').getContext('2d'));
      }
      game.input.pressed.push({ code: 'Escape', time: game.clock });
      run(game, 1 / 60);
      if (game.currentStateName === 'Yard') { yard.ultimateScene = null; game.closeYard(); }
      assert.equal(game.currentState, state);
      assert.deepEqual(look(), before);
    }
  }
});

test('each class upgrade opens all of its notes at once', () => {
  const record = NEW();
  const watcher = new ReaperWatcher(record);
  const fight = { path: [], lastCombatAt: -Infinity };
  const pages = [['swings', 'blood', 'drink', 'hook'], ['wound', 'butchery', 'payback', 'floor'], ['encore', 'dread'], ['agony', 'loop']];
  pages.forEach((_, rank) => {
    fight.path = DEATH.slice(0, rank);
    watcher.update(rank * 10, fight);
    assert.deepEqual(record.opened, pages.slice(0, rank + 1).flat());
  });
  assert.equal(record.opened.length, REAPER_CHAPTERS.length);
});

test('a real fight feeds the notes', () => {
  const setup = arena(DEATH);
  setup.player.scroll = new REAPER_BOOK.watcher(NEW());
  const { scroll } = setup.player;
  foe(setup, 90);
  ['LLL', 'LLEE', 'LLLEEE'].forEach((keys) => chain(setup, keys));
  for (const id of ['swings', 'wound']) assert.ok(scroll.record.goals[id] > 0, id);
});

const ROWS = REAPER_COMBOS.pages.flatMap(({ rows }) => rows);
const total = (name, setup) => ComboTotals.of(ROWS.find((row) => row.name === name), setup.player);

test('the combo totals match the damage each combo really deals', () => {
  for (const [name, keys, minors] of [['Three Swings', 'LLL', 0], ['Pounce', 'E', 0], ['Carve', 'LE', 0], ['Open Wound', 'LLEE', 0], ['Butchery', 'LLLEEE', 0], ['Butchery', 'LLLEEE', 4], ['Carve, then Butchery', 'LELLEEE', 0]]) {
    const setup = arena(DEATH.slice(0, 2), { minors });
    const enemy = foe(setup, 90);
    const before = enemy.hp;
    chain(setup, keys);
    run(setup.game, 0.6);
    const unit = before - enemy.hp;
    const plain = arena(DEATH.slice(0, 2), { minors });
    const other = foe(plain, 90);
    const full = other.hp;
    chain(plain, 'L');
    run(plain.game, 0.6);
    const base = (full - other.hp) / 0.5;
    assert.ok(Math.abs(unit / base - total(name, setup)) < 0.12, `${name}: ${unit / base} against ${total(name, setup)}`);
  }
});

test('the combo page lists only what the player already has', () => {
  for (const [rank, pages, names] of [[0, 1, 4], [1, 4, 12], [2, 4, 14]]) {
    const known = ComboPage.known(REAPER_COMBOS.pages, rank);
    assert.equal(known.length, pages);
    assert.equal(known.flatMap(({ rows }) => rows).length, names);
    assert.ok(known.every(({ rows }) => rows.every((row) => row.rank <= rank)));
  }
});

test('every combo is listed at the second step, with its level and every number filled in', () => {
  const fresh = arena(DEATH.slice(0, 2));
  const { game, state, player } = fresh;
  game.run.scroll.open('swings');
  state.openCharacterScreen();
  run(game, 0.6);
  const { characterScreen: book } = state;
  book.selectTab(book.indexOf('scroll'));
  const { activeTab: tab } = book;
  tab.onOpen(state.characterContext());
  assert.deepEqual(tab.entries(game.run.scroll).map(({ id }) => id), ['combos', ...REAPER_CHAPTERS.filter(({ id }) => game.run.scroll.isOpen(id)).map(({ id }) => id)]);
  tab.show('combos', 0, player);
  REAPER_COMBOS.pages.forEach((page, index) => {
    tab.show('combos', index, player);
    book.render(document.createElement('canvas').getContext('2d'), state.characterContext());
    for (const { rank, text, keys } of page.rows) {
      for (const simple of [false, true]) assert.doesNotMatch(ScrollText.pick(text, player, simple), /[{}]|NaN|undefined/);
      assert.ok([1, 20, 50].includes(ComboTotals.level(rank)));
      assert.ok(ComboTotals.of({ keys, rank }, player) > 0);
    }
  });
  const saved = JSON.stringify(game.run.scroll.serialize());
  assert.ok(!saved.includes('combos'));
});

test('minor upgrades raise the combo totals they change', () => {
  const [plain, full] = [0, 4].map((minors) => arena(DEATH.slice(0, 2), { minors }));
  for (const name of ['Butchery', 'Drain', 'All of It']) assert.ok(total(name, full) > total(name, plain), name);
});

test('broken notes from a save are cleaned', () => {
  for (const data of [null, 7, 'x', { opened: 'swings' }, { opened: ['moon'], goals: [] }]) assert.deepEqual(new ScrollRecord(data, 'scythe').opened, []);
});

test('nothing outside a run tells that he talks', () => {
  const { focus, spaceSkill, name } = getClass('scythe');
  const shown = JSON.stringify([focus, spaceSkill, name]);
  for (const { text } of Object.values(TEMPER.lines).flat()) assert.ok(!shown.includes(text));
  assert.doesNotMatch(shown, /talk|swear|laugh.*play|notice|bandage notes/i);
});

const cast = (setup, full) => {
  const { player, game, state } = setup;
  player.ultimate.resume({ charge: 1, readyAt: -Infinity, sceneReadyAt: full ? -Infinity : Infinity });
  assert.equal(player.ultimate.use(game.clock, state), true);
  return state.ultimateScene;
};
const finish = ({ game, state }, watch = () => {}) => {
  let frames = 0;
  for (; frames < 900 && state.ultimateScene; frames++) { watch(state.ultimateScene, frames); game.update(); if (frames % 6 === 0) game.render(); }
  assert.ok(state.ultimateScene === null);
  return frames;
};

test('the scene lasts 8 seconds in full and 3 in short, stops the fight and gives the same power', () => withGl(() => {
  for (const [full, seconds] of [[true, 8], [false, 3]]) {
    const setup = arena(DEATH);
    foe(setup, 120);
    ready(setup);
    assert.equal(setup.game.ultimates.trouble, null);
    const { clock } = setup.game;
    const scene = cast(setup, full);
    assert.ok(scene.picture);
    assert.equal(scene.duration, seconds);
    assert.equal(AGONY_TIMES[full ? 'full' : 'quick'].seconds, seconds);
    const frames = finish(setup);
    assert.ok(Math.abs(frames / 60 - seconds) < 0.2, `${frames}`);
    assert.ok(setup.game.clock - clock < 0.05);
    assert.equal(setup.player.ultimate.isActive(setup.game.clock + 11.9), true);
    assert.equal(setup.player.ultimate.isActive(setup.game.clock + 12.1), false);
    assert.equal(setup.game.sharpness, 1);
  }
}));

test('the scene carries on in 2D when the 3D breaks, and gives its power once', () => {
  const { warn } = console;
  console.warn = () => {};
  try {
    [10, 100, 200, 330, 470].forEach((moment) => withGl(() => {
      const setup = arena(DEATH);
      foe(setup, 120);
      ready(setup);
      cast(setup, true);
      let landed = 0;
      const { land } = setup.player.ultimate;
      setup.player.ultimate.land = (...rest) => { landed++; land.apply(setup.player.ultimate, rest); };
      finish(setup, (scene, frame) => { if (frame === moment && scene.picture) scene.picture.render = () => { throw new Error('broken'); }; });
      assert.equal(landed, 1, `${moment}`);
    }));
  } finally {
    console.warn = warn;
  }
});

test('the 2D scene plays without 3D', () => {
  const setup = arena(DEATH);
  foe(setup, 120);
  const scene = cast(setup, true);
  assert.ok(scene.flat);
  finish(setup);
  assert.equal(setup.player.ultimate.isActive(setup.game.clock), true);
});

const SAID = {
  Sip: ['Sip'], Gulp: ['Gulp'], Drain: ['DRAIN!'], 'Open Wound': ['Open Wound!'], Butchery: ['Butchery!'], Payback: ['Payback!'],
  'Wound, then Butchery': ['Open Wound!', 'Butchery!'], 'Carve, then Butchery': ['Butchery!'], Encore: ['Open Wound!', 'DRAIN!', 'Encore!'],
  'The Long Way': ['Open Wound!', 'Butchery!', 'Butchery!', 'DRAIN!'], 'All of It': ['Open Wound!', 'Butchery!', 'Butchery!', 'DRAIN!', 'Encore!'],
};

test('every combo in the list has a video that plays exactly that combo, at any class rank', () => {
  for (const row of ROWS) for (const rank of [0, 3]) {
    const stage = new ScrollStage(ComboScript.scene(row), { classDef: getClass('scythe'), path: DEATH.slice(0, rank), minorRank: rank ? 4 : 0, level: 80 }, STAGE);
    const { sign } = stage.player;
    const said = [];
    const { say } = sign;
    sign.say = (text, options) => { said.push(text); say.call(sign, text, options); };
    let pressed = 0;
    while (stage.endedAt === null && stage.time < 30) {
      stage.update(1 / 60);
      assert.ok(stage.pressed === pressed || stage.pressed === pressed + 1, `${row.name} skips a button`);
      pressed = stage.pressed;
    }
    assert.notEqual(stage.endedAt, null, `${row.name} never ends`);
    assert.equal(pressed, ComboScript.keys(row).length, row.name);
    assert.deepEqual(said, SAID[row.name] ?? [], row.name);
  }
});
