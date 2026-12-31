import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { STEPS, arena, clicks, dash, foe, guard, hold, lost, openDomain, pressE, pressQ, release, run, send, strike, tap, wait } from './helpers/dagger.mjs';
import { newRun } from './helpers/headless.mjs';
import { recorder } from './helpers/recorder.mjs';
import { zenRoom } from './helpers/zenRoom.mjs';
import { getClass } from '../data/classes.js';
import { CONFIG } from '../data/config.js';
import { DAGGER_BOOK } from '../data/dagger/book.js';
import { DAGGER_COMBOS } from '../data/dagger/comboList.js';
import { DAGGER_CHAPTERS } from '../data/dagger/scrollChapters.js';
import { DAGGER_SCENES } from '../data/dagger/scrollScenes.js';
import { DAGGER_SIGN } from '../data/dagger/signs.js';
import { REAPER_BOOK } from '../data/reaper/book.js';
import { STAGE } from '../data/katana/scrollScenes.js';
import { LinkDrift } from '../effects/dagger/LinkDrift.js';
import { LinkScript } from '../scroll/LinkScript.js';
import { LinkTotals } from '../scroll/LinkTotals.js';
import { LinkWatcher } from '../scroll/LinkWatcher.js';
import { ScrollRecord } from '../scroll/ScrollRecord.js';
import { ScrollStage } from '../scroll/ScrollStage.js';
import { ScrollText } from '../scroll/ScrollText.js';
import { PhoneSizes } from '../systems/PhoneSizes.js';
import { ScreenFit } from '../systems/ScreenFit.js';
import { TouchMode } from '../systems/TouchMode.js';
import { TouchTargets } from '../systems/TouchTargets.js';
import { ScrollGlow } from '../ui/ScrollGlow.js';

const TICK = 1 / 60;
const PATH = STEPS.umbra;
const NEW = () => new ScrollRecord(null, 'dagger');
const chapter = (id) => DAGGER_CHAPTERS.find((entry) => entry.id === id);
const RANKS = [['string', 'shadows', 'current', 'bolts', 'answers'], ['double', 'liveWire', 'neverThere'], ['shackle', 'longChain'], ['nowhere', 'lastLink', 'order']];
const SECRETS = { shadows: ['shadowFill'], shackle: ['snapLate'], double: ['doubleBoss'], lastLink: ['lastLinkRows'], order: ['orderInside'] };

afterEach(() => {
  PhoneSizes.reset();
  ScreenFit.use({ long: 1280, short: 720, notch: 0 });
  TouchMode.on = false;
  TouchTargets.clear();
});

const watched = (path, options) => {
  const setup = arena(path, options);
  setup.player.scroll = new LinkWatcher(NEW());
  setup.player.scroll.unlock(setup.player);
  return { ...setup, record: setup.player.scroll.record };
};

test('one link falls at the start, more join with every step, and at the end the chain is whole', () => {
  const record = NEW();
  const watcher = new LinkWatcher(record);
  const fight = { path: [], lastCombatAt: -Infinity };
  const news = [];
  RANKS.forEach((_, rank) => {
    fight.path = PATH.slice(0, rank);
    for (let clock = rank * 20; clock < rank * 20 + 10; clock += 0.5) news.push(...watcher.update(clock, fight));
    assert.deepEqual(record.opened, RANKS.slice(0, rank + 1).flat());
  });
  assert.deepEqual(news.map(({ page, first }) => [page, first]), [[true, true], [true, false], [true, false], [true, false]]);
  assert.equal(record.opened.length, DAGGER_CHAPTERS.length);
});

test('the link falls from the chain in a real run, flies to the button and makes it glow', () => {
  const game = newRun('dagger');
  const { currentState: state } = game;
  state.enemies = [];
  state.spawner.update = () => {};
  const added = [];
  const { add } = state.effects;
  state.effects.add = (effect) => { added.push(effect); return add.call(state.effects, effect); };
  for (let time = 0; time < 14; time += 0.1) {
    run(game, 0.1);
    game.render();
  }
  assert.equal(added.filter((effect) => effect instanceof LinkDrift).length, 1);
  assert.equal(game.run.scroll.fresh, true);
  const glow = new ScrollGlow();
  glow.open();
  glow.mark();
  for (let time = 0; time < 2; time += 0.1) {
    glow.update(0.1, true);
    glow.render(recorder(), { x: 10, y: 10, width: 40, height: 40 }, DAGGER_BOOK);
  }
});

const black = (setup) => {
  hold(setup);
  wait(setup, 0.9);
  release(setup);
  wait(setup, 0.4);
};
const DOINGS = {
  string: () => {
    const setup = watched([]);
    foe(setup, 90);
    return { setup, act: () => clicks(setup, 4) };
  },
  shadows: () => {
    const setup = watched([], { current: 0.325 });
    foe(setup, 90);
    return { setup, act: () => clicks(setup, 2) };
  },
  current: () => {
    const setup = watched([], { current: 0.9 });
    foe(setup, 90);
    return { setup, act: () => clicks(setup, 5) };
  },
  bolts: () => {
    const setup = watched([], { current: 1 });
    foe(setup, 90);
    return { setup, act: () => black(setup) };
  },
  answers: () => {
    const setup = watched([]);
    const enemy = foe(setup, 90);
    return { setup, act: () => {
      guard(setup);
      strike(setup, enemy, 'gold');
      wait(setup, 0.6);
      clicks(setup, 2);
    } };
  },
  double: () => {
    const room = zenRoom(2, { classId: 'dagger', path: PATH.slice(0, 1), level: 60 });
    room.player.scroll = new LinkWatcher(NEW());
    room.player.scroll.unlock(room.player);
    return { setup: { ...room, record: room.player.scroll.record }, act: () => {
      const { game, state, player, boss } = room;
      Object.assign(boss, { dormantUntil: -Infinity });
      for (let time = 0; time < 12 && room.player.scroll.record.goals.double === 0; time += 0.1) {
        player.hp = player.maxHp;
        if (player.passive.clones.length === 0) player.passive.send(game.clock, state, { force: true });
        Object.assign(player.passive.clones[0], { x: boss.x + boss.radius + 40, y: boss.y });
        run(game, 0.1);
      }
    } };
  },
  liveWire: () => {
    const setup = watched(PATH.slice(0, 2));
    return { setup, act: () => {
      wait(setup, 0.5);
      setup.game.input.keysDown.add('KeyD');
      setup.game.input.mouse.buttons.add('Mouse2');
      dash(setup);
      wait(setup, 1);
    } };
  },
  neverThere: () => {
    const setup = watched(PATH.slice(0, 1));
    const enemy = foe(setup, 60);
    return { setup, act: () => {
      clicks(setup, 2);
      strike(setup, enemy, 'normal');
    } };
  },
  shackle: () => {
    const setup = watched(PATH.slice(0, 2));
    foe(setup, 90);
    return { setup, act: () => {
      pressE(setup);
      wait(setup, 0.7);
      wait(setup, setup.player.pathSkill.left(setup.game.clock) - 0.5);
      pressE(setup);
      wait(setup, 0.4);
    } };
  },
  longChain: () => {
    const setup = watched(PATH.slice(0, 2));
    const first = foe(setup, 90);
    foe(setup, 190);
    return { setup, act: () => {
      pressE(setup);
      wait(setup, 0.7);
      first.alive = false;
      setup.state.enemies = setup.state.enemies.filter((enemy) => enemy !== first);
      wait(setup, 0.2);
    } };
  },
  nowhere: () => {
    const setup = watched(PATH);
    foe(setup, 200);
    return { setup, act: () => {
      openDomain(setup);
      send(setup, 'LLLE');
      wait(setup, 0.4);
    } };
  },
  lastLink: () => {
    const setup = watched(PATH);
    foe(setup, 200);
    return { setup, act: () => {
      openDomain(setup);
      send(setup, 'LLLE');
      wait(setup, 0.5);
      pressQ(setup);
    } };
  },
  order: () => {
    const setup = watched(PATH, { current: 1 });
    foe(setup, 200);
    return { setup, act: () => {
      black(setup);
      wait(setup, 0.6);
      openDomain(setup);
      send(setup, 'LLLELELE');
      wait(setup, 0.5);
      pressQ(setup);
    } };
  },
};

test('each chapter is found by doing the thing once, and stays found in this save', () => {
  assert.deepEqual(Object.keys(DOINGS), DAGGER_CHAPTERS.map(({ id }) => id));
  for (const [id, prepare] of Object.entries(DOINGS)) {
    assert.equal(chapter(id).goal.count, 1, id);
    const { setup, act } = prepare();
    assert.equal(setup.record.isOpen(id), true, id);
    assert.equal(setup.record.isDone(id), false, `${id} before`);
    act();
    assert.equal(setup.record.isDone(id), true, id);
    assert.equal(new ScrollRecord(JSON.parse(JSON.stringify(setup.record.serialize())), 'dagger').isDone(id), true, `${id} in the save`);
  }
});

test('doing something else does not find a chapter', () => {
  const setup = watched(PATH, { current: 1 });
  foe(setup, 200);
  openDomain(setup);
  wait(setup, 1.1);
  pressQ(setup);
  for (const id of ['nowhere', 'lastLink', 'order', 'bolts', 'shackle']) assert.equal(setup.record.isDone(id), false, id);
  const early = watched(PATH.slice(0, 2));
  foe(early, 90);
  pressE(early);
  wait(early, 1);
  pressE(early);
  wait(early, 0.4);
  assert.equal(early.record.isDone('shackle'), false, 'a Snap that did not wait');
});

const TOLD = [/zen\b/i, /last second/i, /\bwait for|\bpatien/i, /shadow[^.]*\b(bar|links?|fill)/i, /combos?[^.]*(stronger|harder)/i, /start with[^.]*black bolt/i];

test('secrets stay secret until they are found', () => {
  const record = NEW();
  DAGGER_CHAPTERS.forEach(({ id }) => record.open(id));
  const { player } = arena(PATH, { minors: 4 });
  for (const entry of DAGGER_CHAPTERS) {
    const hidden = SECRETS[entry.id] ?? [];
    const pages = record.pages(entry.id);
    assert.deepEqual(entry.pages.filter(({ secret }) => secret).map(({ scene }) => scene), hidden, entry.id);
    assert.ok(pages.length > 0);
    assert.ok(pages.every(({ scene }) => !hidden.includes(scene)));
    assert.deepEqual(entry.pages.slice(0, pages.length), pages, `${entry.id}: secret pages come last`);
    for (const simple of [false, true]) {
      const seen = [ScrollText.title(entry, simple), ScrollText.goal(entry, player, simple), ...pages.map(({ text }) => ScrollText.pick(text, player, simple)), ...ScrollText.extras(entry, player, record).map((text) => ScrollText.pick(text, player, simple))];
      for (const line of seen) for (const pattern of TOLD) assert.doesNotMatch(line, pattern, `${entry.id}: ${line}`);
    }
    record.count(entry.id);
    assert.deepEqual(record.pages(entry.id), entry.pages, `${entry.id} after`);
  }
  for (const { note, rows } of DAGGER_COMBOS.pages) for (const text of [note, ...rows.map((row) => row.text)]) for (const simple of [false, true]) {
    for (const pattern of TOLD) assert.doesNotMatch(ScrollText.pick(text, player, simple), pattern);
  }
});

test('a found secret brings a new page to read, once', () => {
  const setup = watched(PATH.slice(0, 2));
  const { player, record } = setup;
  record.opened.forEach((id) => record.markRead(id));
  record.look();
  player.scroll.update(1, player);
  player.scroll.score('late');
  assert.deepEqual(record.unread, ['shackle']);
  assert.equal(record.fresh, true);
  assert.deepEqual(player.scroll.update(50, player).map(({ page, first }) => [page, first]), [[true, false]]);
  record.markRead('shackle');
  player.scroll.score('late');
  assert.deepEqual(record.unread, []);
  player.scroll.score('last');
  assert.deepEqual(record.unread, [], 'a chapter without a secret has nothing new');
  assert.deepEqual(player.scroll.update(51, player), [{ id: 'string', page: false }]);
});

const open = ({ path = PATH, minors = 4, found = true, screen = null, phone = false } = {}) => {
  if (phone) PhoneSizes.use();
  TouchMode.on = phone;
  if (screen) ScreenFit.use(screen);
  const setup = arena(path, { minors });
  const { game, state } = setup;
  game.run.player.setPath(path, minors);
  DAGGER_CHAPTERS.filter(({ rank }) => rank <= path.length).forEach(({ id }) => game.run.scroll.open(id));
  if (found) game.run.scroll.opened.forEach((id) => game.run.scroll.count(id));
  state.openCharacterScreen();
  run(game, 0.8);
  const { characterScreen: book } = state;
  book.selectTab(book.indexOf('scroll'));
  book.activeTab.onOpen(state.characterContext());
  run(game, TICK);
  return { ...setup, book, tab: book.activeTab };
};

const writer = () => {
  const ctx = recorder();
  const said = [];
  const { font } = CONFIG.characterScreen;
  return { said, ctx: new Proxy(ctx, {
    get: (target, key) => {
      if (key === 'measureText') return (text) => ({ width: String(text).length * 0.5 * Number(/([\d.]+)px/.exec(target.font ?? `16px ${font}`)?.[1] ?? 16) });
      if (key === 'fillText') return (text) => said.push(String(text));
      return target[key];
    },
    set: (target, key, value) => { target[key] = value; return true; },
  }) };
};

const SCREENS = [['computer', {}], ['wide phone', { phone: true, screen: { long: 1560, short: 720, notch: 90 } }], ['small phone', { phone: true, screen: { long: 1280, short: 720, notch: 0 } }]];

test('the combo page shows the two follow-ups and three rows with their buttons', () => {
  assert.deepEqual(DAGGER_COMBOS.pages.map(({ rows }) => rows.map(({ name, keys }) => [name, keys.join(' ')])), [
    [['Backstab', 'guard click click'], ['Reel In', 'dodge click click']],
    [['Thousand Cuts', 'click click click skill'], ['Gallows', 'click skill click skill'], ['Execution', 'skill skill click click']],
  ]);
  for (const [name, options] of SCREENS) {
    const { tab, book, state, player } = open({ ...options, path: PATH });
    assert.equal(tab.entries(state.game.run.scroll)[0].id, DAGGER_COMBOS.id);
    DAGGER_COMBOS.pages.forEach((page, index) => {
      tab.show(DAGGER_COMBOS.id, index, player);
      const { said, ctx } = writer();
      book.render(ctx, state.characterContext());
      for (const row of page.rows) {
        assert.ok(said.includes(row.name), `${name}: ${row.name}`);
        assert.ok(said.includes(LinkTotals.shown(row, player)), `${name}: ${row.name} total`);
        assert.ok(said.includes(`Level ${row.rank === 0 ? 1 : CONFIG.classUpgrades.final.level}`));
      }
      const caps = said.filter((text) => text === 'E' || text === 'Space').length;
      assert.equal(caps > 0, name === 'computer', `${name} shows keys`);
      if (options.phone) assert.doesNotMatch(said.join('\n'), /\b(click|mouse|Space|press E|press Q)\b/i);
    });
    PhoneSizes.reset();
  }
});

test('the combo page keeps quiet about combos of later steps', () => {
  for (const [path, pages, hidden] of [[[], 1, true], [PATH.slice(0, 2), 1, true], [PATH, 2, false]]) {
    const { tab, book, state, player } = open({ path });
    tab.show(DAGGER_COMBOS.id, 0, player);
    assert.equal(tab.pages.length, pages);
    const { said, ctx } = writer();
    for (let index = 0; index < pages; index++) {
      tab.show(DAGGER_COMBOS.id, index, player);
      book.render(ctx, state.characterContext());
    }
    assert.equal(/Thousand Cuts|Gallows|Execution|Nowhere to Run|press Q/i.test(said.join(' ')), !hidden, path.join('+'));
  }
});

test('every chapter and page fits without scrolling on a computer and both phone sizes', () => {
  for (const [name, options] of SCREENS) {
    const { tab, book, state, player, game } = open(options);
    const { scroll } = game.run;
    const layout = tab.layout(book.panelRect, tab.entries(scroll));
    assert.equal(layout.signs.length, DAGGER_CHAPTERS.length + 1);
    const gap = (layout.signs.at(-1).x - layout.signs[0].x) / (layout.signs.length - 1);
    assert.ok(gap >= 60, `${name}: signs ${gap}`);
    for (const simple of [false, true]) {
      game.tutorialProgress.setSimpleMode?.(simple);
      for (const entry of [DAGGER_COMBOS, ...DAGGER_CHAPTERS]) {
        for (let index = 0; index < (scroll.pages(entry.id) ?? entry.pages).length; index++) {
          tab.show(entry.id, index, player);
          const { said, ctx } = writer();
          book.render(ctx, state.characterContext());
          const cut = said.filter((text) => text.endsWith(CONFIG.textFit.ellipsis));
          assert.deepEqual(cut, [], `${name} ${entry.id} ${index} ${simple ? 'simple' : 'standard'}`);
          if (options.phone) assert.doesNotMatch(said.join('\n'), /\b(left mouse|right mouse|Space|press E|press Q|Esc)\b/i, entry.id);
        }
      }
    }
    PhoneSizes.reset();
  }
});

test('the book turns to a new secret page by itself, and pages can be turned with a finger', () => {
  const { tab, state, player, game } = open({ phone: true, found: false });
  const { scroll } = game.run;
  const context = state.characterContext();
  scroll.opened.forEach((id) => scroll.markRead(id));
  scroll.look();
  tab.show('shackle', 0, player);
  assert.equal(tab.pages.length, 3);
  scroll.count('shackle');
  scroll.renew('shackle');
  tab.onOpen(context);
  assert.equal(tab.chapterId, 'shackle');
  assert.equal(tab.pages[tab.pageIndex].scene, 'snapLate');
  tab.turn(-1, context);
  assert.equal(tab.pageIndex, 2);
});

test('every drawing plays from start to end for every class step that can see it, and every drawing is used', () => {
  assert.deepEqual([...new Set(DAGGER_CHAPTERS.flatMap(({ pages }) => pages.map(({ scene }) => scene)))].sort(), Object.keys(DAGGER_SCENES).sort());
  for (const entry of DAGGER_CHAPTERS) for (let { rank } = entry; rank <= 3; rank++) for (const { scene } of entry.pages) {
    const stage = new ScrollStage(DAGGER_SCENES[scene], { classDef: getClass('dagger'), path: PATH.slice(0, rank), minorRank: rank, level: 60 }, STAGE);
    let ended = false;
    for (let tick = 0; tick < 60 * 16 && !ended; tick++) {
      stage.update(TICK);
      ended = stage.endedAt !== null;
      if (tick % 20 === 0) stage.render(recorder(), 0, 0);
    }
    assert.ok(ended, `${scene} never ends`);
    assert.equal(stage.player.hp > 0, true);
    for (let tick = 0; tick < 60 * 2; tick++) stage.update(TICK);
    stage.render(recorder(), 0, 0);
  }
});

const play = (scene, path, watch) => {
  const stage = new ScrollStage(DAGGER_SCENES[scene], { classDef: getClass('dagger'), path, minorRank: 0, level: 60 }, STAGE);
  for (let tick = 0; tick < 60 * 16 && stage.endedAt === null; tick++) {
    stage.update(TICK);
    watch(stage);
  }
  return stage;
};

test('the drawings really show what their page says', () => {
  const once = (scene, path, holds) => {
    let seen = false;
    play(scene, path, (stage) => { seen ||= Boolean(holds(stage)); });
    assert.ok(seen, scene);
  };
  const [one, two] = [PATH.slice(0, 1), PATH.slice(0, 2)];
  once('string', [], ({ player }) => player.current.share > 0.12);
  once('black', [], ({ player }) => player.rush?.phase === 3);
  once('surge', [], ({ player }) => player.rush?.phase === 2);
  once('spark', [], ({ player }) => player.rush?.phase === 1);
  once('backstab', [], ({ player }) => player.sign.word?.text === DAGGER_SIGN.names.backstab);
  once('reel', [], ({ player }) => player.sign.word?.text === DAGGER_SIGN.names.reel);
  once('double', one, ({ player, enemies }) => enemies.some(({ aimedAt }) => aimedAt && aimedAt === player.passive.clones[0]));
  once('doubleGone', one, ({ player, enemies }) => player.passive.clones.length === 0 && enemies.filter(({ state }) => state === 'staggered').length === 2);
  once('doubleBolt', one, ({ player }) => player.passive.answers.length > 0);
  once('doubleBoss', one, ({ player, enemies }) => enemies.some(({ aimedAt }) => aimedAt && aimedAt === player.passive.clones[0]));
  once('slip', two, ({ player }) => player.pathSkill.target && player.passive.clones.length > 0);
  once('snapLate', two, ({ player }) => player.pathSkill.blow?.late === true);
  once('snap', two, ({ player }) => player.pathSkill.blow?.late === false);
  once('wire', two, ({ player, scene }) => player.liveWire.active && player.x > scene.at[0] + 200);
  once('wirePast', two, ({ player, enemies }) => player.liveWire.active && player.x > enemies[1].x && enemies.every(({ state }) => state === 'idle'));
  once('never', one, ({ player }) => player.feedback?.text === 'Miss!');
  once('neverRed', one, ({ player }) => player.counters.dodges.red === 1);
  once('nowhere', PATH, ({ player, enemies }) => player.domain && enemies.some(({ held }) => held));
  let first = null;
  let second = null;
  play('carry', two, ({ player }) => {
    const { target } = player.pathSkill;
    if (target && !first) first = target;
    else if (target && target !== first) second = target;
  });
  assert.ok(first && second, 'the chain goes on');
  const strengths = [];
  play('lastLinkRows', PATH, ({ player, ultimateScene }) => { if (ultimateScene?.ultimate === player.ultimate.last && strengths.at(-1) !== player.ultimate.last.strength) strengths.push(player.ultimate.last.strength); });
  assert.deepEqual(strengths, [15], 'four rows, the full strength');
});

test('pages say one thing in few sentences, with every number filled in, and never name another class', () => {
  const sentences = (text) => text.split(/[.!?](?:\s|$)/).filter((part) => part.trim()).length;
  for (const [rank, minors] of [[0, 0], [1, 2], [2, 4], [3, 4]]) {
    const { player } = arena(PATH.slice(0, rank), { minors });
    for (const entry of DAGGER_CHAPTERS.filter((each) => each.rank <= rank)) {
      const texts = [...entry.pages.map(({ text }) => text), ...[entry.extra ?? []].flat().map(({ text }) => text)];
      for (const touch of [false, true]) for (const simple of [false, true]) {
        TouchMode.on = touch;
        for (const line of [...texts.map((text) => ScrollText.pick(text, player, simple)), ScrollText.goal(entry, player, simple)]) {
          assert.doesNotMatch(line, /[{}]|NaN|undefined|ronin|reaper|katana|archer|\bmage/i, entry.id);
          assert.ok(sentences(line) <= 3, line);
        }
      }
      TouchMode.on = false;
    }
  }
});

test('the numbers in the notes are the real ones, also after minor upgrades', () => {
  const text = (path, minors, id, index) => ScrollText.pick(chapter(id).pages[index].text, arena(path, { minors }).player, false);
  assert.match(text([], 0, 'bolts', 2), /340%/);
  assert.match(text(PATH.slice(0, 1), 2, 'bolts', 2), /400%/);
  assert.match(text(PATH.slice(0, 2), 2, 'shackle', 0), /\b6s/);
  assert.match(text(PATH.slice(0, 2), 3, 'shackle', 0), /\b8s/);
  assert.match(text(PATH.slice(0, 2), 2, 'shackle', 3), /260%/);
  assert.match(text(PATH.slice(0, 2), 4, 'shackle', 3), /360%/);
  assert.match(text(PATH, 4, 'lastLink', 1), /600%.*800%.*1,?000%.*1,?200%.*1,?500%/s);
});

test('the training yard plays every page and changes nothing in the run', () => {
  for (const [rank, minors] of [[0, 0], [2, 2], [3, 4]]) {
    const setup = arena(PATH.slice(0, rank), { minors, current: 0.4 });
    const { game, state, player } = setup;
    const enemy = foe(setup, 400);
    DAGGER_CHAPTERS.forEach(({ id }) => game.run.scroll.open(id));
    player.hp = player.maxHp * 0.5;
    state.openCharacterScreen();
    run(game, 0.6);
    const { characterScreen: book } = state;
    book.selectTab(book.indexOf('scroll'));
    book.activeTab.onOpen(state.characterContext());
    run(game, TICK);
    const look = () => ({ hp: player.hp, x: player.x, current: player.current.share, goals: JSON.stringify(game.run.scroll.goals), enemy: enemy.hp });
    const before = look();
    for (const entry of [DAGGER_COMBOS, ...DAGGER_CHAPTERS.filter((each) => each.rank <= rank)]) {
      book.activeTab.show(entry.id, 0, player);
      book.activeTab.request = { id: entry.id, page: 0 };
      run(game, TICK);
      assert.equal(game.currentStateName, 'Yard', entry.id);
      const yard = game.currentState;
      const inside = { game, state: yard, player: yard.player };
      for (const last of ['KeyQ', 'Mouse2']) {
        clicks(inside, 4);
        pressE(inside);
        game.input.pressed.push({ code: last, time: game.clock });
        run(game, 1);
        yard.render(document.createElement('canvas').getContext('2d'));
      }
      game.input.pressed.push({ code: 'Escape', time: game.clock });
      run(game, TICK);
      if (game.currentStateName === 'Yard') {
        yard.ultimateScene = null;
        game.closeYard();
      }
      assert.equal(game.currentState, state);
      assert.deepEqual(look(), before, entry.id);
    }
  }
});

test('the domain opens again and again in the training yard, and Last Link has its full bar', () => {
  const { game, state, tab, player } = open();
  tab.show('lastLink', 0, player);
  tab.request = { id: 'lastLink', page: 0 };
  run(game, TICK);
  const yard = game.currentState;
  const inside = { game, state: yard, player: yard.player };
  for (let round = 0; round < 2; round++) {
    pressQ(inside);
    assert.ok(yard.player.domain, `round ${round}`);
    wait(inside, 1.2);
    assert.equal(yard.player.current.full, true);
    pressQ(inside);
    assert.equal(yard.player.domain, null);
    wait(inside, 6);
  }
  game.closeYard();
  assert.equal(game.currentState, state);
});

const ROWS = DAGGER_COMBOS.pages.flatMap(({ rows }) => rows);

test('the combo totals match the damage each combo really deals', () => {
  const real = {
    Backstab: () => {
      const setup = arena([], { shadows: false });
      const enemy = foe(setup, 90);
      guard(setup);
      strike(setup, enemy, 'gold');
      wait(setup, 0.6);
      clicks(setup, 2);
      return lost(setup, enemy);
    },
    'Reel In': () => {
      const setup = arena([], { shadows: false });
      const enemy = foe(setup, 160);
      dash(setup);
      strike(setup, enemy, 'red');
      wait(setup, 0.4);
      clicks(setup, 2);
      return lost(setup, enemy);
    },
  };
  for (const { name, keys } of ROWS.filter(({ rank }) => rank === 3)) real[name] = () => {
    const setup = arena(PATH);
    const enemy = foe(setup, 200);
    openDomain(setup);
    send(setup, keys.map((key) => (key === 'skill' ? 'E' : 'L')).join(''));
    wait(setup, 0.4);
    return lost(setup, enemy);
  };
  for (const row of ROWS) {
    const { player } = arena(PATH);
    const bonus = row.rank === 3 ? 1 + player.ultimate.settings.bonus : 1;
    const dealt = real[row.name]();
    const told = LinkTotals.of(row, player);
    assert.ok(Math.abs(dealt - told) < 0.02 || Math.abs(dealt * bonus - told) < 0.02, `${row.name}: ${dealt} against ${told}`);
  }
});

test('every combo in the list has a video that plays exactly that combo, at any class step', () => {
  const said = { Backstab: 'backstab', 'Reel In': 'reel', 'Thousand Cuts': 'thousand', Gallows: 'gallows', Execution: 'execution' };
  for (const row of ROWS) for (const rank of [0, 3]) {
    const stage = new ScrollStage(LinkScript.scene(row), { classDef: getClass('dagger'), path: PATH.slice(0, rank), minorRank: rank ? 4 : 0, level: 80 }, STAGE);
    const words = [];
    let pressed = 0;
    while (stage.endedAt === null && stage.time < 20) {
      stage.update(TICK);
      const { word } = stage.player.sign;
      if (word && words.at(-1) !== word.text) words.push(word.text);
      assert.ok(stage.pressed === pressed || stage.pressed === pressed + 1, `${row.name} skips a button`);
      pressed = stage.pressed;
    }
    assert.notEqual(stage.endedAt, null, `${row.name} never ends`);
    assert.equal(pressed, LinkScript.keys(row).length, row.name);
    assert.deepEqual(words, [DAGGER_SIGN.names[said[row.name]]], row.name);
  }
});

test('the notes of the other classes keep all their pages, their first page and their combo list', () => {
  const record = new ScrollRecord(null, 'scythe');
  for (const entry of REAPER_BOOK.chapters) assert.deepEqual(record.pages(entry.id), entry.pages);
  assert.equal(REAPER_BOOK.combos.id, 'combos');
  assert.deepEqual(record.serialize(), { opened: [], read: [], fresh: false, goals: record.goals });
});
