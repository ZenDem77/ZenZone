import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { newRun, run } from './helpers/headless.mjs';
import { bossRoom } from './helpers/bossRoom.mjs';
import { CombatSystem } from '../systems/CombatSystem.js';
import { handsOn } from './helpers/fingers.mjs';
import { CLASSES, getClass } from '../data/classes.js';
import { CHARACTER_VIEW } from '../data/characterScreen.js';
import { CONFIG } from '../data/config.js';
import { MENU_LAYOUT } from '../data/menuScreens.js';
import { KEYBOARD_WORDS } from '../data/touchWords.js';
import { PhoneSizes } from '../systems/PhoneSizes.js';
import { SaveSystem } from '../systems/SaveSystem.js';
import { SkillNews } from '../systems/SkillNews.js';
import { SkillPages } from '../systems/SkillPages.js';
import { TouchMode } from '../systems/TouchMode.js';
import { TouchTargets } from '../systems/TouchTargets.js';
import { RichText } from '../tutorial/RichText.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { PathText } from '../ui/character/PathText.js';
import { ScreenTitle } from '../ui/ScreenTitle.js';
import { CharacterScreen } from '../ui/character/CharacterScreen.js';
import { daggerPages } from '../data/skillPages/dagger.js';
import { katanaPages } from '../data/skillPages/katana.js';
import { magePages } from '../data/skillPages/mage.js';
import { meleePages } from '../data/skillPages/melee.js';
import { rangedPages } from '../data/skillPages/ranged.js';
import { scythePages } from '../data/skillPages/scythe.js';
import { summonPages } from '../data/skillPages/summon.js';

const BASE = ['attack', 'heavy', 'dash', 'defend', 'heal'];

afterEach(() => {
  PhoneSizes.reset();
  TouchMode.on = false;
  TouchTargets.clear();
  CharacterScreen.lastId = null;
});

const steps = (classDef) => classDef.paths.flatMap((first) => first.finals.flatMap((last) => [0, 1, 2, 3].flatMap((depth) => (depth ? [0, 1, 2, 3, 4] : [0]).map((rank) => ({ path: [first.id, first.next.id, last.id].slice(0, depth), rank })))));
const everyStep = (check) => CLASSES.forEach((classDef) => {
  const { player } = newRun(classDef.id).currentState;
  steps(classDef).forEach(({ path, rank }) => {
    player.setPath(path, rank);
    check(player, SkillPages.of(player), `${classDef.id} ${path.join('/')} ${rank}`);
  });
});
const entriesOf = ({ text, secret, notes }) => [text, secret?.text, ...notes].filter(Boolean);
const partOf = (player, slot, id) => SkillPages.of(player).find((page) => page.slot === slot).parts.find((part) => part.id === id);
const say = (entry, simple = false) => TutorialText.pick(entry, simple);

const openSkills = ({ phone = false, classId = 'dagger', path = [], rank = 0 } = {}) => {
  if (phone) PhoneSizes.use();
  TouchMode.on = phone;
  const game = newRun(classId);
  const state = game.currentState;
  state.enemies = [];
  state.spawner.update = () => {};
  state.player.setPath(path, rank);
  const hands = handsOn(game, phone);
  hands.show(0.5);
  state.openCharacterScreen();
  hands.show(1);
  const { characterScreen: screen } = state;
  hands.tap(screen.tabRect(screen.indexOf('skills')));
  hands.show(1);
  return { game, state, screen, player: state.player, tab: screen.activeTab, ...hands };
};
const middleOf = ({ x, y, width, height }) => ({ x: x + width / 2, y: y + height / 2 });

test('every unlocked ability and passive of every class has a page, and locked ones do not', () => {
  everyStep((player, pages, note) => {
    const slots = pages.map(({ slot }) => slot);
    BASE.forEach((slot) => assert.ok(slots.includes(slot), `${note} ${slot}`));
    assert.equal(slots.includes('skill'), Boolean(player.pathSkill), note);
    assert.equal(slots.includes('ultimate'), Boolean(player.ultimate), note);
    const names = pages.flatMap(({ parts }) => parts.map(({ name }) => name));
    const { stages, extras } = SkillPages.kit(player);
    const owned = [player.passive?.settings, player.pathSkill?.settings, player.ultimate?.settings, ...Object.values(extras)].filter(Boolean);
    owned.forEach(({ name }) => assert.ok(names.includes(name), `${note} ${name}`));
    if (stages.length === 0) assert.ok(!names.includes(player.classDef.paths[0].passive.name), note);
  });
});

test('every part says something in both versions, without missing numbers or a key on a phone', () => {
  TouchMode.on = true;
  everyStep((player, pages, note) => pages.forEach(({ slot, parts }) => {
    assert.equal(new Set(parts.map(({ id }) => id)).size, parts.length, note);
    parts.forEach((part) => {
      entriesOf(part).forEach((entry) => [false, true].forEach((simple) => {
        const said = say(entry, simple);
        assert.ok(said.length > 0, `${note} ${slot}/${part.id}`);
        assert.doesNotMatch(said, /undefined|NaN|\{|\[\[/, `${note}: ${said}`);
        assert.doesNotMatch(said, KEYBOARD_WORDS, `${note}: ${said}`);
      }));
      part.rows.forEach(({ label, value }) => assert.doesNotMatch(`${label} ${value}`, /undefined|NaN|null|false/, `${note} ${part.id} ${label}`));
    });
  }));
});

test('a linked word always leads to a page that is there, and never to itself', () => {
  let links = 0;
  everyStep((player, pages, note) => {
    const known = new Set(pages.flatMap(({ slot, parts }) => parts.map(({ id }) => `${slot}/${id}`)));
    pages.forEach(({ slot, parts }) => parts.forEach((part) => entriesOf(part).forEach((entry) => [entry.standard, entry.simple].forEach((text) => {
      RichText.tokens(text).filter(({ term }) => term).forEach(({ term }) => {
        links++;
        assert.ok(known.has(term), `${note} ${slot}/${part.id} -> ${term}`);
        assert.notEqual(term, `${slot}/${part.id}`, note);
      });
    }))));
  });
  assert.ok(links > 0);
  const { player } = newRun('dagger').currentState;
  assert.doesNotMatch(JSON.stringify(SkillPages.of(player)), /skill\/|ultimate\/|passives\/double/);
});

test('small upgrades change the numbers and are named beside them', () => {
  const { player } = newRun('melee').currentState;
  player.setPath(['knight', 'paladin', 'dawnbringer'], 1);
  const cooldown = () => partOf(player, 'heavy', 'charge').rows.find(({ label }) => label === 'Cooldown');
  assert.deepEqual([cooldown().value, cooldown().improved], ['5s', null]);
  player.setPath(player.path, 2);
  assert.deepEqual([cooldown().value, cooldown().improved], ['4s', 'Drilled Charge']);
});

test('the Ronin, the Reaper and the Assassin show every level of their heavy attack', () => {
  const values = (classId, path) => {
    const { player } = newRun(classId).currentState;
    player.setPath(path, 4);
    return SkillPages.of(player).find(({ slot }) => slot === 'heavy').parts.flatMap(({ rows }) => rows.map(({ value }) => value));
  };
  for (const classId of ['katana', 'scythe', 'dagger']) {
    const [first] = getClass(classId).paths;
    const { player } = newRun(classId).currentState;
    player.setPath([first.id, first.next.id, first.finals[0].id], 4);
    const { phases, maxMultiplier } = player.heavy.settings;
    const shown = values(classId, player.path);
    [...phases.slice(0, -1).map(({ multiplier }) => multiplier), maxMultiplier].forEach((multiplier) => assert.ok(shown.includes(`${Math.round(multiplier * 100)}%`), `${classId} ${multiplier}`));
  }
});

test('the parry of the Swordsman names its stun and the dash it gives back, and every ultimate its charge', () => {
  const { player } = newRun('melee').currentState;
  const value = (label) => partOf(player, 'defend', 'parry').rows.find((row) => row.label === label).value;
  assert.equal(value('Stun'), `${CONFIG.combat.parryEnemyStagger}s`);
  assert.equal(value('Dashes back'), `${CONFIG.combat.parryDashRefund}`);
  everyStep((owner, pages, note) => {
    if (!owner.ultimate) return;
    const { parts } = pages.find(({ slot }) => slot === 'ultimate');
    assert.ok(parts.some(({ rows }) => rows.some(({ label }) => label === 'Full after')), note);
  });
});

test('Bloodthirst says that it heals once per heavy attack, and the guide that the first cut leaves no shadow', async () => {
  const branch = getClass('melee').paths.find(({ id }) => id === 'barbarian');
  assert.match(PathText.minor(branch.minors[1], branch, getClass('melee')), /once per heavy/);
  const { DAGGER_CHAPTERS } = await import('../data/dagger/scrollChapters.js');
  const { standard, simple } = DAGGER_CHAPTERS.find(({ id }) => id === 'shadows').pages[0].text;
  assert.doesNotMatch(`${standard} ${simple}`, /Every cut leaves/);
});

test('a linked word opens its move and Back returns, by mouse and by finger', () => {
  [false, true].forEach((phone) => {
    const { tab, tap, screen, player, show } = openSkills({ phone, path: ['shadowbound', 'stormbound', 'umbra'] });
    const pages = tab.pages(player);
    tap(tab.tileRect(screen.contentRect, pages.findIndex(({ slot }) => slot === 'heavy'), pages.length));
    assert.equal(tab.chosen, 'heavy');
    const link = tab.links.find(({ term }) => term === 'heavy/bolt');
    if (phone) assert.ok(Math.min(link.finger.width, link.finger.height) >= 60);
    tap(middleOf(link));
    assert.deepEqual([tab.chosen, tab.partId], ['heavy', 'bolt']);
    tap(middleOf(tab.links.find(({ term }) => term === 'passives/double')));
    assert.deepEqual([tab.chosen, tab.partId], ['passives', 'double']);
    show();
    if (phone) assert.ok(TouchTargets.list.some(({ width, height }) => width === tab.backButton.width && height >= 60));
    tap(tab.backButton);
    assert.deepEqual([tab.chosen, tab.partId], ['heavy', 'bolt']);
    tap(tab.backButton);
    assert.deepEqual([tab.chosen, tab.partId, tab.trail.length], ['heavy', 'charge', 0]);
  });
});

test('the guide secrets of the Assassin stay hidden until the guide shows them', () => {
  const { tab, state, player, game } = openSkills({ path: ['shadowbound', 'stormbound'] });
  const words = (id) => tab.wordBlocks(partOf(player, 'skill', id), state).map(({ said }) => said).join(' ');
  const labels = () => tab.numberRows(partOf(player, 'skill', 'snap'), state).rows.map(({ label }) => label);
  assert.match(words('snap'), /The Loose Link still keeps something/);
  assert.deepEqual(labels(), ['Damage']);
  game.run.scroll.isDone = (id) => id === 'shackle';
  assert.match(words('snap'), /last second/);
  assert.deepEqual(labels(), ['Damage', 'In the last second']);
});

test('a class upgrade marks what is new, and opening it clears the mark', () => {
  const { game, screen, state, player, tab, tap, show } = openSkills({ path: ['shadowbound'] });
  assert.equal(SkillNews.any(game.run, player), false);
  player.setPath(['shadowbound', 'stormbound'], 0);
  assert.equal(SkillNews.any(game.run, player), true);
  assert.equal(screen.isFresh(tab, state.characterContext()), true);
  const isNew = (slot, id) => SkillNews.has(game.run, player, slot, partOf(player, slot, id));
  assert.ok(isNew('skill', 'snap') && isNew('passives', 'chain') && !isNew('attack', 'string'));
  const pages = tab.pages(player);
  tap(tab.tileRect(screen.contentRect, pages.findIndex(({ slot }) => slot === 'skill'), pages.length));
  tap(tab.partRect(screen.contentRect, 1));
  show();
  assert.ok(!isNew('skill', 'snap') && isNew('skill', 'slip'));
  player.setPath(player.path, 1);
  assert.ok(isNew('passives', 'double'), 'a small upgrade marks what it improves');
});

test('the Save Book shows the same page and hides the buttons under it', () => {
  const game = newRun('dagger');
  game.run.name = 'Snow';
  game.saveRun();
  game.changeState('SaveDetail', { slot: 1 });
  const { tap, show } = handsOn(game, false);
  const detail = game.currentState;
  show(0.5);
  detail.book.selectTab(detail.book.indexOf('skills'));
  show(0.5);
  assert.equal(detail.book.wide, true);
  const { x, width } = detail.book.panel;
  assert.ok(x > detail.book.list.right && width > 900);
  tap(detail.deleteButton);
  tap(detail.enterButton);
  assert.equal(detail.deletePrompt.active, false);
  assert.equal(game.currentStateName, 'SaveDetail');
  detail.book.selectTab(0);
  show(0.5);
  tap(detail.deleteButton);
  assert.equal(detail.deletePrompt.active, true);
  assert.ok(SaveSystem.load(1));
  run(game, 0.1);
});

test('the line under the name stays above the wide page', (context) => {
  const { screen, tap, show } = openSkills();
  const notes = context.mock.method(ScreenTitle, 'write').mock;
  const lowest = () => {
    notes.resetCalls();
    show();
    return Math.max(...notes.calls.map(({ arguments: [, , , { y }] }) => y));
  };
  const board = CHARACTER_VIEW.panel.top - MENU_LAYOUT.board;
  assert.ok(lowest() + CHARACTER_VIEW.title.note.size / 4 < board);
  tap(screen.tabRect(0));
  assert.equal(lowest(), CHARACTER_VIEW.title.note.y);
});

test('every violet word names a page that the class can have', () => {
  const written = { melee: meleePages, ranged: rangedPages, summon: summonPages, mage: magePages, katana: katanaPages, scythe: scythePages, dagger: daggerPages };
  const pages = {};
  const links = {};
  everyStep((player) => {
    const { id } = player.classDef;
    pages[id] ??= new Set();
    links[id] ??= new Set();
    const raw = written[id](SkillPages.kit(player)).filter(Boolean);
    raw.forEach(({ slot, parts }) => parts.filter(Boolean).forEach((part) => pages[id].add(`${slot}/${part.id}`)));
    [...JSON.stringify(raw).matchAll(/\[\[[^\]|]+\|([^\]]+)\]\]/g)].forEach(([, target]) => links[id].add(target));
  });
  Object.entries(links).forEach(([id, targets]) => {
    assert.ok(targets.size > 5, id);
    targets.forEach((target) => assert.ok(pages[id].has(target), `${id}: ${target}`));
  });
});

test('the Archer, the Summoner and the Mage show their real numbers', () => {
  const row = (classId, path, rank, slot, id, label) => {
    const { player } = newRun(classId).currentState;
    player.setPath(path, rank);
    return partOf(player, slot, id).rows.find((entry) => entry.label === label).value;
  };
  assert.equal(row('ranged', ['marksman', 'deadeye'], 0, 'skill', 'rain', 'Each hit'), '50% every 0.5s');
  assert.equal(row('ranged', ['windrunner'], 0, 'passives', 'draw', 'One arrow every'), '0.5s');
  assert.equal(row('summon', ['houndmaster', 'packAlpha'], 0, 'skill', 'rush', 'With 6 beasts'), '280%');
  assert.equal(row('summon', ['warden'], 0, 'heavy', 'slam', 'Damage at full charge'), '180%');
  assert.equal(row('mage', [], 0, 'heavy', 'burst', 'Full, with 3 marks'), '245%');
  assert.equal(row('mage', ['emberMage'], 0, 'heavy', 'blast', 'With 3 burns'), '180%');
});

test('a heavy attack stuns a boss for its full time, and no heavy page says otherwise', () => {
  const { game, state, boss } = bossRoom('matt');
  CombatSystem.resolveHit(state.player, boss, { attackType: 'heavy', clock: game.clock, world: state, multiplier: 0.01 });
  assert.equal(boss.state, 'staggered');
  assert.ok(Math.abs(boss.staggerEndsAt - boss.time - CONFIG.combat.hitEffects.heavy.stagger) < 1e-6);
  everyStep((player, pages, note) => pages.find(({ slot }) => slot === 'heavy').parts.forEach((part) => entriesOf(part).forEach((entry) => assert.doesNotMatch(say(entry), /Bosses are stunned/, note))));
});

test('the Ronin shows the moon and every number of Flicker', () => {
  const { player } = newRun('katana').currentState;
  const value = (slot, id, label) => partOf(player, slot, id).rows.find((entry) => entry.label === label).value;
  assert.equal(value('passives', 'moon', 'Crescent, half, full'), '2, 4, 6');
  assert.equal(value('passives', 'moon', 'Perfect parry'), '+4');
  player.setPath(['duelist', 'blademaster', 'kensei'], 4);
  assert.deepEqual(SkillPages.of(player).at(-1).parts.map(({ id }) => id), ['moon', 'unbroken', 'zanshin', 'unseen', 'petal']);
  assert.equal(value('skill', 'slip', 'Both cuts'), '280%');
  assert.equal(value('skill', 'uses', 'With a Moon Draw'), '3');
  assert.equal(value('heavy', 'full', 'Damage'), '500%');
  assert.equal(value('passives', 'unbroken', 'With 5 threads'), '+20% damage');
});

test('the Reaper shows the blood, every combo and every passive', () => {
  const { player } = newRun('scythe').currentState;
  const value = (slot, id, label) => partOf(player, slot, id).rows.find((entry) => entry.label === label).value;
  const ids = (slot) => SkillPages.of(player).find((page) => page.slot === slot).parts.map(({ id }) => id);
  assert.deepEqual(ids('attack'), ['swings']);
  assert.deepEqual(ids('passives'), ['blood']);
  assert.equal(value('passives', 'blood', 'Sip, Gulp, Drain'), '6%, 12%, 18%');
  assert.equal(value('heavy', 'drain', 'Damage, all cuts'), '340%');
  player.setPath(['laughing'], 0);
  assert.deepEqual(ids('skill'), ['cuts', 'openers', 'wound', 'butchery', 'payback']);
  player.setPath(['laughing', 'psycho', 'death'], 4);
  assert.deepEqual(ids('skill'), ['cuts', 'openers', 'wound', 'butchery', 'payback', 'encore']);
  assert.deepEqual(ids('passives'), ['blood', 'hysterics', 'worse', 'scent', 'dread', 'last']);
  assert.equal(value('skill', 'butchery', 'All three'), '290%');
  assert.equal(value('heavy', 'drain', 'Cuts'), '11');
  assert.equal(value('heavy', 'burst', 'Damage'), '90%');
});
