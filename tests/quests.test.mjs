import test from 'node:test';
import assert from 'node:assert/strict';
import { newRun, press, run, storage } from './helpers/headless.mjs';
import { CONFIG } from '../data/config.js';
import { ENEMY_TIERS } from '../data/enemies.js';
import { QUESTS, QUEST_RULES, QUEST_TYPES, TRUST } from '../data/quests.js';
import { QUEST_STORIES } from '../data/questText.js';
import { RESIDENTS } from '../data/residents.js';
import { RESIDENT_RULES } from '../data/settlements.js';
import { QuestSites } from '../quests/QuestSites.js';
import { QuestText } from '../quests/QuestText.js';
import { QuestSystem } from '../systems/QuestSystem.js';
import { QuestLog } from '../world/QuestLog.js';
import { QuestsTab } from '../ui/character/QuestsTab.js';

const onApex = (seed = 1) => {
  const game = newRun('melee', seed);
  game.run.difficulty = 3;
  game.run.player.level = 60;
  game.run.kiyo.seen = true;
  game.changeState('Map', { resume: true, rescale: true, player: game.run.player });
  const state = game.currentState;
  state.enemies = [];
  state.camps.camps.forEach((camp) => { camp.status = 'opened'; });
  return { game, state, log: game.run.quests, player: state.player };
};
const moveTo = (entity, { x, y }) => Object.assign(entity, { x, y });
const giver = (state, id) => state.settlements.residents.find((entry) => entry.id === QUESTS[id].giver);
const take = ({ state, log }, id, twist = false) => {
  state.quests.accept(id, giver(state, id), state);
  const quest = log.find(id);
  quest.twist = twist;
  return quest;
};
const safe = ({ player }) => { player.invincibleUntil = Infinity; player.hp = player.maxHp; };
const defeat = ({ game, state }, enemies) => {
  enemies.forEach((enemy) => { enemy.hp = 0; enemy.alive = false; });
  run(game, 0.05);
  state.deathEffects.clear?.();
};
const pack = (state, id) => state.enemies.filter((enemy) => enemy.quest?.id === id && enemy.alive);
const visit = (setup, point) => { moveTo(setup.player, point); safe(setup); run(setup.game, 0.05); };
const say = (game, times = 1) => { for (let i = 0; i < times; i++) { press(game, RESIDENT_RULES.key); game.update(); } };
const talkTo = ({ game, state, player }, id) => {
  const resident = state.settlements.residents.find((entry) => entry.id === id);
  moveTo(player, { x: resident.x, y: resident.y + 55 });
  run(game, 0.05);
  assert.equal(state.settlements.listener, resident);
  say(game);
  return resident;
};

test('every quest has a giver, a story and a reward, and only Apex has quests', () => {
  assert.equal(newRun().currentState.quests, null);
  const { game, log } = onApex();
  for (const [id, { giver: from, type, trust, tier, crystals = 0 }] of Object.entries(QUESTS)) {
    assert.ok(RESIDENTS.some((resident) => resident.id === from), id);
    assert.ok(QUEST_TYPES[type] && TRUST.ranks[trust] && QUEST_STORIES[id], id);
    if (type === 'gather') assert.ok(tier && QUESTS[id].need > 1);
    for (const twist of [false, true]) {
      for (const simple of [false, true]) {
        for (let stage = 0; stage < QUEST_TYPES[type].packs.length; stage++) {
          const quest = { ...QuestLog.clean({ id, twist }), stage };
          assert.doesNotMatch(QuestText.goal(quest, simple) + QuestText.goal({ ...quest, done: true }, simple), /[{}]|undefined/);
          const reward = QuestText.reward(quest, QuestSystem.expFor(quest, game.run), simple);
          assert.doesNotMatch(reward, /[{}]|undefined/);
          assert.equal(reward.includes('Penta'), crystals > 0);
        }
      }
    }
  }
  for (const place of Object.keys(log.trust)) assert.ok(log.asking(place) >= 2, place);
});

test('a quest is offered, declined and accepted by talking, up to three at once', () => {
  const setup = onApex();
  const { game, state, log } = setup;
  assert.equal(state.quests.markFor(giver(state, 'prowler')), 'offer');
  talkTo(setup, 'tobin');
  say(game, 5);
  assert.equal(state.talk.choosing, true);
  press(game, 'Escape');
  game.update();
  assert.equal(state.talk.active || log.active.length > 0, false);
  talkTo(setup, 'tobin');
  say(game, 2);
  assert.deepEqual(log.active.map(({ id }) => id), ['prowler']);
  assert.equal(log.tracked, 'prowler');
  assert.equal(state.quests.markFor(giver(state, 'prowler')), 'waiting');
  take(setup, 'apples');
  take(setup, 'records');
  assert.equal(log.isFull, true);
  const { offer } = state.quests.conversation(giver(state, 'bait'), state);
  assert.equal(offer, undefined);
});

test('quest places are open ground, away from towns, gates and camps', () => {
  const setup = onApex();
  const { state } = setup;
  for (let index = 0; index < 60; index++) {
    const from = state.settlements.settlements[index % 3];
    const point = QuestSites.far(state, from);
    assert.equal(state.map.blocksCircle({ ...point, radius: 40 }), false);
    assert.equal(state.settlements.at(point), null);
    assert.equal(state.spawner.isReserved(point), false);
    assert.ok(state.footpaths.clearPath(from, point, 22) || state.footpaths.findPath(from, point, 22), JSON.stringify(point));
  }
  for (const id of ['walls', 'hearth', 'nightwatch']) {
    const quest = take(setup, id);
    assert.equal(state.map.blocksCircle({ ...quest.site, radius: 24 }), false, id);
    assert.equal(state.settlements.at(quest.site), null);
  }
});

test('hunted prey flees at half HP, waits wounded elsewhere, and pays out in town', () => {
  for (const twist of [false, true]) {
    const setup = onApex();
    const { state, log, game, player } = setup;
    const quest = take(setup, 'prowler', twist);
    const first = { ...quest.site };
    visit(setup, { x: first.x, y: first.y + 260 });
    const [prey] = pack(state, 'prowler');
    prey.hp = prey.maxHp * 0.4;
    run(game, 0.05);
    assert.equal(quest.stage, 1);
    assert.equal(state.enemies.includes(prey), false);
    assert.ok(Math.hypot(quest.site.x - first.x, quest.site.y - first.y) > 500);
    visit(setup, { x: quest.site.x, y: quest.site.y + 260 });
    assert.equal(pack(state, 'prowler').length, twist ? 3 : 1);
    const again = state.quests.kinds.hunt.prey(quest, state);
    assert.ok(again.hp < again.maxHp * 0.7);
    defeat(setup, [again]);
    run(game, 0.3);
    assert.equal(quest.done, true);
    assert.equal(state.spawner.pending.some(({ tierId, roaming }) => tierId === 'legend' && !roaming), false);
    const resident = talkTo(setup, 'tobin');
    assert.equal(state.quests.markFor(resident), 'ready');
    say(game, 6);
    assert.equal(log.active.length, 0);
    assert.equal(log.trust.evermoor, twist ? 2 : 1);
    assert.equal(log.tally.hunt, 1);
    assert.ok(state.drops.drops.length > 0);
    assert.equal(log.isOffered('prowler'), false);
    log.tick(QUEST_RULES.rest);
    assert.equal(log.isOffered('prowler'), true);
    assert.ok(player.alive);
  }
});

test('hunted enemies are at the level of the player, not at the level of wild Legends', () => {
  for (const level of [50, 60, 75]) {
    const setup = onApex();
    setup.player.level = level;
    const quest = take(setup, 'prowler', true);
    for (const stage of [0, 1]) {
      quest.stage = stage;
      setup.state.enemies = [];
      visit(setup, { x: quest.site.x, y: quest.site.y + 260 });
      const hunted = pack(setup.state, 'prowler');
      assert.equal(hunted.length, stage === 0 ? 1 : 3);
      hunted.forEach((enemy) => assert.equal(enemy.level, level));
    }
  }
});

test('the enemies of every quest are at the level of the player', () => {
  for (const [type, { packs, twistPack }] of Object.entries(QUEST_TYPES)) {
    if (![...packs, twistPack ?? []].some(({ length }) => length > 0)) continue;
    const id = Object.keys(QUESTS).find((key) => QUESTS[key].type === type);
    const { state, player } = onApex();
    player.level = 50;
    const kind = state.quests.kinds[type];
    for (let stage = 0; stage < packs.length; stage++) {
      state.enemies = [];
      const quest = { ...QuestLog.clean({ id, twist: true }), stage, fallen: [], site: { x: player.x + 300, y: player.y } };
      kind.spawn(quest, state);
      assert.equal(state.enemies.length, kind.pack(quest).length, type);
      state.enemies.forEach((enemy) => assert.equal(enemy.level, 50, `${type} ${enemy.tierId}`));
    }
  }
});

test('gathering counts the right enemies, and a twist sends a Legend after the parts', () => {
  const setup = onApex();
  const { state, player } = setup;
  const quest = take(setup, 'relics', true);
  visit(setup, state.map.center);
  const make = (tier) => {
    const enemy = state.spawner.createEnemy(tier, { x: player.x + 400, y: player.y }, 60);
    state.enemies.push(enemy);
    return enemy;
  };
  defeat(setup, [make('common')]);
  assert.equal(quest.count, 0);
  for (let i = 0; i < 3; i++) defeat(setup, [make('elite')]);
  assert.equal(quest.count, 3);
  assert.equal(quest.stage, 1);
  defeat(setup, [make('elite')]);
  assert.equal(quest.count, 4);
  assert.equal(quest.done, false);
  const [legend] = pack(state, 'relics');
  assert.equal(legend.tierId, 'legend');
  defeat(setup, [legend]);
  run(setup.game, 3);
  assert.equal(quest.done, true);
});

test('a captive is freed after the guards fall, and a bait cage springs an ambush first', () => {
  for (const twist of [false, true]) {
    const setup = onApex();
    const { state } = setup;
    const quest = take(setup, 'caravan', twist);
    const { site } = quest;
    visit(setup, site);
    assert.equal(quest.done, false);
    assert.equal(pack(state, 'caravan').length, 4);
    defeat(setup, pack(state, 'caravan'));
    visit(setup, site);
    if (twist) {
      assert.equal(quest.done, false);
      assert.equal(pack(state, 'caravan').length, 4);
      defeat(setup, pack(state, 'caravan'));
      visit(setup, site);
    }
    assert.equal(quest.done, true);
    assert.equal(state.quests.kinds.rescue.freed.length, 1);
  }
});

test('beating a gate of the right rank counts, and a twist lets something out', () => {
  const setup = onApex();
  const { state, log } = setup;
  const quest = take(setup, 'temple');
  run(setup.game, 0.1);
  const spot = QuestSites.far(state, state.map.center);
  assert.ok(['A', 'S'].includes(state.quests.target(quest, state).rank));
  log.gateBeaten({ rank: 'B', ...spot });
  assert.equal(quest.done, false);
  quest.twist = true;
  log.gateBeaten({ rank: 'S', ...spot });
  assert.equal(quest.done, false);
  visit(setup, spot);
  assert.equal(pack(state, 'temple').length, 3);
  defeat(setup, pack(state, 'temple'));
  run(setup.game, 3);
  assert.equal(quest.done, true);
});

test('raiders march on the banner, wear it down when ignored, and lose to a defender', () => {
  const setup = onApex();
  const { state, game } = setup;
  const quest = take(setup, 'nightwatch', true);
  const banner = state.quests.kinds.defend.banner(quest);
  visit(setup, quest.site);
  run(game, 1);
  assert.equal(quest.stage, 1);
  const raiders = pack(state, 'nightwatch');
  assert.equal(raiders.length, 5);
  const gap = () => Math.min(...raiders.map((enemy) => Math.hypot(enemy.x - quest.site.x, enemy.y - quest.site.y)));
  assert.ok(gap() > 400);
  const place = state.settlements.settlements.find(({ id }) => id === 'sandrest');
  for (let i = 0; i < 60 && quest.stage > 0; i++) { visit(setup, { x: place.x + 60, y: place.y + 130 }); run(game, 1); }
  assert.equal(quest.stage, 0);
  assert.equal(pack(state, 'nightwatch').length, 0);
  assert.ok(banner.wait > 0);
  run(game, QUEST_TYPES.defend.failWait);
  visit(setup, quest.site);
  run(game, 1);
  for (const stage of [1, 2, 3]) {
    assert.equal(quest.stage, stage);
    safe(setup);
    defeat(setup, pack(state, 'nightwatch'));
    run(game, 0.1);
    run(game, stage === 3 ? 3 : 0);
  }
  assert.equal(quest.done, true);
});

test('quests survive saving: guards that fell stay down and nobody is doubled', () => {
  const setup = onApex();
  const { state, game, log } = setup;
  const quest = take(setup, 'caravan', true);
  take(setup, 'bait').count = 4;
  Object.assign(log.trust, { evermoor: 8 });
  visit(setup, { x: quest.site.x, y: quest.site.y + 200 });
  defeat(setup, pack(state, 'caravan').slice(0, 2));
  assert.equal(game.saveRun(), true);
  assert.equal(game.continueRun(1), true);
  const loaded = game.run.quests;
  assert.deepEqual(loaded.active.map(({ id }) => id), ['caravan', 'bait']);
  assert.equal(loaded.find('caravan').twist, true);
  assert.equal(loaded.find('bait').count, 5);
  assert.equal(loaded.tracked, 'bait');
  assert.equal(loaded.rank('evermoor'), 2);
  run(game, 0.1);
  assert.equal(pack(game.currentState, 'caravan').length, 2);
});

test('old or broken quest data loads as a clean log', () => {
  const setup = onApex();
  const key = `${CONFIG.save.slotKeyPrefix}1`;
  setup.game.saveRun();
  for (const quests of [undefined, 7, { active: [{ id: 'nope' }, null, { id: 'apples', stage: -4, count: 'x', site: { x: 'a' } }, { id: 'apples' }, { id: 'prowler', stage: 1 }], tracked: 'nope', trust: { evermoor: -3 }, rests: { nope: 4 }, tally: [] }]) {
    storage.set(key, JSON.stringify({ ...JSON.parse(storage.get(key)), quests }));
    assert.equal(setup.game.continueRun(1), true);
    run(setup.game, 0.1);
    const log = setup.game.run.quests;
    assert.ok(log.active.every(({ id, site, stage }) => id !== 'prowler' || (site && stage === 0)));
    assert.equal(log.trust.evermoor, 0);
    if (log.active.length) assert.deepEqual([log.active[0].stage, log.active[0].count, log.tracked], [0, 0, 'apples']);
  }
});

test('the Quests page tracks a quest and gives one up only after a second click', () => {
  const setup = onApex();
  const { state, log } = setup;
  take(setup, 'apples');
  take(setup, 'bait');
  const tab = new QuestsTab({ id: 'quests', label: 'Quests' });
  const rect = { x: 700, y: 60, width: 462, height: 532 };
  const click = (index, name) => {
    const button = tab.buttons(rect, log.active[index], log, false)[name];
    tab.update({ mouse: { x: button.x + 5, y: button.y + 5 }, wasPressed: (code) => (code === 'Mouse0' ? 0 : null) }, rect, { state });
  };
  click(0, 'track');
  assert.equal(log.tracked, 'apples');
  click(0, 'abandon');
  assert.equal(log.active.length, 2);
  click(0, 'abandon');
  assert.deepEqual(log.active.map(({ id }) => id), ['bait']);
  assert.equal(log.tracked, 'bait');
  assert.equal(log.isOffered('apples'), false);
});

test('only the marked quests give a Totem, one regular quest in each town', () => {
  const regular = Object.keys(QUESTS).filter((id) => QUESTS[id].totem && !QUESTS[id].once);
  assert.deepEqual(new Set(regular.map(QuestLog.place)), new Set(Object.keys(onApex().log.trust)));
  assert.equal(regular.length, 3);
  for (const id of ['runner', 'apples']) {
    const setup = onApex();
    const quest = take(setup, id);
    assert.equal(QuestText.reward(quest, 100, false).includes('Totem'), id === 'runner');
    quest.done = true;
    setup.state.quests.finish(id, giver(setup.state, id), setup.state);
    setup.state.drops.collectPermanent(setup.player);
    assert.equal(setup.player.inventory.count('totem'), id === 'runner' ? 1 : 0);
  }
});

test('the five main story quests pay 20% more on Apex, all others 10%', () => {
  const { game } = onApex();
  const { run: journey } = game;
  const { exp, expPerLevel } = ENEMY_TIERS.legend;
  const legend = exp * journey.settings.expMultiplier * (1 + expPerLevel * (journey.player.level - 1));
  const story = Object.keys(QUESTS).filter((id) => QUESTS[id].story);
  assert.equal(story.length, 5);
  for (const id of Object.keys(QUESTS)) {
    const paid = QuestSystem.expFor({ id, home: QUESTS[id].giver }, journey);
    const wanted = QUEST_TYPES[QUESTS[id].type].worth * legend * (QUESTS[id].story ? 1.2 : 1.1);
    assert.ok(Math.abs(paid - wanted) <= 1, `${id} ${paid} ${wanted}`);
  }
});
