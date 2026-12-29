import test from 'node:test';
import assert from 'node:assert/strict';
import { newRun, run, storage } from './helpers/headless.mjs';
import { CONFIG } from '../data/config.js';
import { STORY_GATE } from '../data/dungeons.js';
import { QUESTS, TRUST } from '../data/quests.js';
import { FEATS, TITLES } from '../data/titles.js';
import { DamageSystem } from '../systems/DamageSystem.js';
import { DungeonSpawner } from '../systems/DungeonSpawner.js';
import { GateBoard } from '../world/GateBoard.js';
import { QuestLog } from '../world/QuestLog.js';
import { TitleBook } from '../world/TitleBook.js';
import { TitlesTab } from '../ui/character/TitlesTab.js';

const setUp = () => {
  const game = newRun('melee', 1);
  const { run: save } = game;
  save.difficulty = 3;
  save.player.level = 80;
  save.player.hp = save.player.maxHp;
  game.changeState('Map', { resume: true, rescale: true, player: save.player });
  run(game, 3);
  const state = game.currentState;
  state.enemies = [];
  state.camps.camps.forEach((camp) => { camp.status = 'opened'; });
  save.titles.earned = ['seasoned'];
  save.titles.worn = [];
  return { game, state, player: state.player, save, titles: save.titles, log: save.quests };
};
const wear = ({ titles, player }, id) => {
  titles.earn(id);
  titles.worn = [id];
  player.title.refresh();
};
const enter = (setup, gate) => {
  setup.game.changeState('Dungeon', { player: setup.player, gate });
  setup.state = setup.game.currentState;
  return setup.state;
};
const hit = ({ game, player }, flat) => DamageSystem.deal(null, player, { clock: game.clock, flat, world: game.currentState });
const giver = (state, id) => state.settlements.residents.find((entry) => entry.id === QUESTS[id].giver);
const dealt = ({ player, game }, target) => {
  const before = target.hp;
  DamageSystem.deal(player, target, { clock: game.clock, multiplier: 1, world: game.currentState });
  return before - target.hp;
};

test('up to three titles are worn at once, new ones go on while there is room, and titles survive a save, a fall and broken data', () => {
  const setup = setUp();
  setup.state.awardTitle('kingdomsShield');
  setup.state.awardTitle('swiftest');
  setup.state.awardTitle('swiftest');
  setup.state.awardTitle('hunter');
  setup.state.awardTitle('wanderer');
  assert.deepEqual(setup.titles.worn, ['kingdomsShield', 'swiftest', 'hunter']);
  assert.equal(setup.titles.toggle('wanderer'), false);
  assert.equal(setup.titles.toggle('hunter'), true);
  assert.equal(setup.titles.toggle('wanderer'), true);
  assert.deepEqual(setup.titles.worn, ['kingdomsShield', 'swiftest', 'wanderer']);
  assert.equal(setup.state.titleCard.queue.length, 5);
  setup.game.saveRun();
  const saved = JSON.parse(storage.get(`${CONFIG.save.slotKeyPrefix}1`));
  const loaded = new TitleBook(saved.titles);
  assert.deepEqual(new Set(loaded.earned), new Set(setup.titles.earned));
  assert.deepEqual(loaded.worn, setup.titles.worn);
  for (const broken of [null, 4, [], { earned: 'x', worn: 'swiftest', deeds: { kills: -2, gates: 'x' } }, { earned: ['nope'], worn: 'nope' }]) {
    assert.deepEqual(new TitleBook(broken).serialize(), new TitleBook().serialize());
  }
  assert.deepEqual(new TitleBook({ earned: ['swiftest'], worn: 'swiftest' }).worn, ['swiftest']);
  assert.deepEqual(new TitleBook().worn, []);
});

test('a stat title changes the stat only while worn', () => {
  const setup = setUp();
  const plain = setup.player.stat('defense');
  wear(setup, 'kingdomsShield');
  assert.ok(setup.player.stat('defense') > plain);
  setup.titles.toggle('kingdomsShield');
  setup.player.title.refresh();
  assert.equal(setup.player.stat('defense'), plain);
});

test('counted titles are awarded when their count is reached', () => {
  const setup = setUp();
  setup.titles.deeds.gates = TITLES.gateBreaker.goal.need;
  setup.log.tally.defend = TITLES.kingdomsShield.goal.need;
  Object.keys(setup.log.trust).forEach((place) => { setup.log.trust[place] = TRUST.ranks.at(-1).at; });
  run(setup.game, 0.1);
  for (const id of ['gateBreaker', 'firstThrough', 'kingdomsShield', 'friendOfAll', 'helpingHand']) assert.ok(setup.titles.has(id), id);
  assert.ok(!setup.titles.has('hunter'));
});

test('damage titles count in the right place only', () => {
  const setup = setUp();
  const gate = setup.save.gates.open[0];
  const state = enter(setup, gate);
  const target = () => DungeonSpawner.create('frank', { x: 700, y: 400 }, 80, setup.save);
  const [first, second, third] = [target(), target(), target()];
  state.enemies = [];
  setup.titles.worn = [];
  const plain = dealt(setup, first);
  wear(setup, 'gateBreaker');
  assert.ok(Math.abs(dealt(setup, second) / plain - 1 - TITLES.gateBreaker.amount) < 0.03);
  wear(setup, 'remembered');
  assert.ok(Math.abs(dealt(setup, third) / plain - 1 - TITLES.remembered.amount) < 0.03);
});

test('Untouchable blocks the first hit of a fight and returns after a rest', () => {
  const setup = setUp();
  const { player, game } = setup;
  wear(setup, 'untouchable');
  run(game, 0.1);
  player.invincibleUntil = 0;
  hit(setup, 50);
  assert.equal(player.hp, player.maxHp);
  hit(setup, 50);
  assert.ok(player.hp < player.maxHp);
  const { hp } = player;
  run(game, TITLES.untouchable.restAfter + 0.5);
  hit(setup, 50);
  assert.ok(player.hp >= hp);
});

test('Last One Standing saves the player once per dungeon and never outside', () => {
  const setup = setUp();
  const { player, game } = setup;
  wear(setup, 'lastOneStanding');
  assert.equal(player.title.canStand, false);
  const gate = setup.save.gates.open[0];
  enter(setup, gate).enemies = [];
  hit(setup, player.hp * 5);
  assert.ok(player.alive && player.hp > 0);
  assert.equal(gate.progress.standUsed, true);
  assert.equal(player.title.canStand, false);
  run(game, TITLES.lastOneStanding.guard + 0.2);
  hit(setup, player.maxHp * 9);
  assert.ok(player.hp <= 0);
});

test('beating a dungeon boss unhurt or nearly dead earns its title', () => {
  for (const [id, prepare] of [['untouchable', () => {}], ['lastOneStanding', ({ player }) => { player.takeDamage(player.maxHp * 0.95, 0); }]]) {
    const setup = setUp();
    const gate = setup.save.gates.open[0];
    Object.assign(gate.progress, { floor: 5, picks: Array(6).fill(0) });
    gate.rank = 'A';
    const state = enter(setup, gate);
    assert.equal(state.room.type, 'boss');
    prepare(setup);
    setup.player.guard(setup.game.clock, Infinity);
    state.intro = null;
    state.enemies = [];
    run(setup.game, 0.2);
    assert.deepEqual(setup.titles.earned.filter((entry) => !TITLES[entry].easy), [id]);
  }
});

test('clearing a sleepy camp unnoticed earns Night Thief', () => {
  for (const noticed of [false, true]) {
    const { state, titles } = setUp();
    const camp = state.camps.camps.find(({ type }) => type === 'sleepy');
    camp.noticed = noticed;
    state.onCampCleared(camp, { x: camp.x, y: camp.y });
    assert.equal(titles.has('nightThief'), !noticed);
  }
});

test('twelve laps around the fountain and standing still by Eskil earn hidden titles', () => {
  const setup = setUp();
  const { player, state, game, titles } = setup;
  const { center, need, place } = FEATS.laps;
  const town = state.settlements.settlements.find(({ id }) => id === place);
  const steps = 24;
  for (let step = 0; step <= need * steps + 1; step++) {
    if (step === (need - 1) * steps) assert.equal(titles.has('swiftest'), false);
    const angle = (step / steps) * Math.PI * 2;
    Object.assign(player, { x: town.x + center.x + Math.cos(angle) * 150, y: town.y + center.y + Math.sin(angle) * 150 });
    state.quests.feats.laps.update(1 / 60, Object.assign(state, {}));
    if (step === 0) state.settlements.update?.(0, state);
  }
  run(game, 0.05);
  const eskil = state.settlements.residents.find(({ id }) => id === FEATS.still.resident);
  Object.assign(player, { x: eskil.home.x, y: eskil.home.y + 60 });
  run(game, FEATS.still.need - 2);
  assert.equal(titles.has('stillWater'), false);
  run(game, 3);
  assert.equal(titles.has('stillWater'), true);
});

test('Noor offers the hidden dream only after five talks, unmarked and once', () => {
  const { state, log } = setUp();
  const noor = giver(state, 'dream');
  for (let i = 0; i < QUESTS.dream.talks - 1; i++) log.countTalk('noor');
  assert.notEqual(log.offerFrom('noor'), 'dream');
  log.countTalk('noor');
  assert.equal(log.offerFrom('noor'), 'dream');
  assert.equal(state.quests.markFor(noor), null);
  state.quests.accept('dream', noor, state);
  assert.equal(log.find('dream').twist, true);
  log.find('dream').done = true;
  state.quests.finish('dream', noor, state);
  assert.equal(state.game.run.titles.has('dreamwalker'), true);
  assert.notEqual(log.offerFrom('noor'), 'dream');
});

test('the story runs in order, once, and is kept in the save', () => {
  const { state, log } = setUp();
  log.trust.evermoor = TRUST.ranks[1].at;
  const chain = Object.keys(QUESTS).filter((id) => QUESTS[id].story);
  assert.equal(chain.length, 5);
  chain.forEach((id, index) => {
    chain.slice(index + 1).forEach((later) => assert.equal(log.isOffered(later), false));
    assert.equal(log.offerFrom(QUESTS[id].giver), id);
    if (index > 0) assert.equal(log.nextStory, id);
    state.quests.accept(id, giver(state, id), state);
    log.find(id).done = true;
    state.quests.finish(id, giver(state, id), state);
    assert.equal(log.isOffered(id), false);
  });
  assert.deepEqual(new QuestLog(JSON.parse(JSON.stringify(log.serialize()))).finished, chain);
  assert.equal(state.game.run.titles.has('remembered'), true);
});

test('the story gate opens beside the usual gates and leaves when the quest is given up', () => {
  const { game, state, save, log } = setUp();
  const usual = save.gates.open.filter(({ story }) => !story).length;
  state.quests.accept('echoes', giver(state, 'echoes'), state);
  const { story } = save.gates;
  assert.ok(story);
  run(game, 0.1);
  assert.equal(save.gates.open.length, usual + 1);
  const loaded = new GateBoard(JSON.parse(JSON.stringify(save.gates.serialize())));
  loaded.enterArea(loaded.area, usual);
  assert.equal(loaded.story.id, story.id);
  log.abandon('echoes');
  run(game, 0.1);
  assert.equal(save.gates.story, null);
});

test('the story gate holds four different bosses, keeps the reached room after a fall and finishes the quest', () => {
  const setup = setUp();
  const { state, save, log, game, player } = setup;
  log.finished = ['pages', 'witness', 'keybearer', 'campfires'];
  state.quests.accept('echoes', giver(state, 'echoes'), state);
  const { story } = save.gates;
  const bosses = [];
  const health = {};
  for (let floor = 0; floor <= STORY_GATE.floors.length; floor++) {
    Object.assign(story.progress, { floor, cleared: false, looted: false, fallen: [] });
    story.progress.picks = Array(floor + 1).fill(0);
    const dungeon = enter(setup, story);
    if (dungeon.boss) {
      bosses.push(dungeon.boss.tierId);
      health[dungeon.boss.tierId] = dungeon.boss.maxHp;
    }
  }
  assert.deepEqual(bosses, ['matt', 'qyrie', 'terence', 'frank']);
  GateBoard.resetProgress(story);
  assert.equal(story.progress.floor, STORY_GATE.floors.length);
  const dungeon = enter(setup, story);
  player.guard(game.clock, Infinity);
  dungeon.intro = null;
  dungeon.enemies = [];
  run(game, 0.2);
  assert.equal(story.progress.cleared, true);
  dungeon.leave();
  for (let i = 0; i < 200 && game.currentState !== game.states.Map; i++) game.update();
  run(game, 0.2);
  assert.equal(log.find('echoes').done, true);
  assert.equal(save.gates.story, null);
  assert.equal(save.titles.deeds.gates, 1);
});

test('the Titles page hides secret names and wears a title on a click', () => {
  const { state, titles, player } = setUp();
  const tab = new TitlesTab({ id: 'titles', label: 'Titles' });
  const rect = { x: 0, y: 0, width: 462, height: 532 };
  titles.earned = ['swiftest'];
  const context = { player, state };
  tab.onOpen(context);
  tab.pickOut('swiftest');
  assert.equal(tab.group, 'great');
  tab.act(context);
  assert.deepEqual(titles.worn, ['swiftest']);
  assert.equal(tab.action(context).quiet, true);
  tab.act(context);
  assert.deepEqual(titles.worn, []);
  const hidden = Object.keys(TITLES).find((id) => TITLES[id].hidden);
  assert.equal(TitlesTab.facts(hidden, state.game.run, false).name, '???');
  tab.pickOut(hidden);
  assert.equal(tab.action(context).enabled, false);
  for (const group of ['easy', 'great']) {
    tab.show(group);
    const last = tab.rows.rect(rect, tab.shown.length - 1);
    assert.ok(last.y + last.height <= rect.height);
  }
});

test('ordinary play counts toward the everyday titles and the same bonuses add up', () => {
  const { game, state, player, titles } = setUp();
  const enemies = ['common', 'legend'].map((tier) => state.spawner.createEnemy(tier, { x: player.x + 300, y: player.y }, 80));
  state.enemies = enemies;
  enemies.forEach((enemy) => { enemy.hp = 0; enemy.alive = false; });
  run(game, 0.05);
  assert.equal(titles.deeds.kills, 2);
  assert.equal(titles.deeds.legends, 1);
  player.title.count('evades');
  state.onSneakHit(player);
  assert.deepEqual([titles.deeds.evades, titles.deeds.sneaks], [1, 1]);
  titles.deeds.kills = TITLES.hunter.goal.need - 1;
  player.title.count('kills');
  run(game, 0.05);
  assert.ok(titles.has('hunter'));
  titles.earned = ['softSteps', 'nightThief'];
  titles.worn = [...titles.earned];
  assert.ok(Math.abs(player.title.sneakScale() - 1 - TITLES.softSteps.amount - TITLES.nightThief.amount) < 1e-9);
});

test('a max HP title keeps a full bar full and never leaves HP above the maximum', () => {
  const setup = setUp();
  const { player, titles } = setup;
  player.hp = player.maxHp;
  const plain = player.maxHp;
  wear(setup, 'campRaider');
  assert.ok(player.maxHp > plain);
  assert.equal(player.hp, player.maxHp);
  player.hp = player.maxHp - 1;
  titles.toggle('campRaider');
  player.title.refresh();
  assert.equal(player.hp, plain);
});
