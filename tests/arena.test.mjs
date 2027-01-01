import test from 'node:test';
import assert from 'node:assert/strict';
import { press, run } from './helpers/headless.mjs';
import { apexVisit, arenaFight, standAt, until } from './helpers/moonglass.mjs';
import { CLASSES } from '../data/classes.js';
import { TOTEM } from '../data/items.js';
import { Comfort } from '../systems/Comfort.js';
import { ARENA_BOSSES } from '../data/arenaBosses/index.js';
import { ArenaRoster } from '../systems/ArenaRoster.js';
import { DamageSystem } from '../systems/DamageSystem.js';
import { StatSystem } from '../systems/StatSystem.js';
import { CONFIG } from '../data/config.js';

test('every boss entry is complete', () => {
  assert.equal(new Set(ARENA_BOSSES.map(({ id }) => id)).size, ARENA_BOSSES.length);
  for (const entry of ARENA_BOSSES) {
    assert.ok(entry.level >= 75 && entry.level <= 100, entry.id);
    assert.ok(entry.stun.time > 0 && entry.hits > 0 && entry.stars.length === 3, entry.id);
    assert.ok([...entry.stars.map(({ text }) => text)].every((text) => text.standard && text.simple), entry.id);
  }
  assert.deepEqual(ArenaRoster.shown(false).map(({ id }) => id), ['pash', 'yori', 'matt', 'frank']);
  assert.deepEqual(ArenaRoster.shown(true).map(({ id }) => id), ['pash', 'yori']);
});

const blows = (level) => {
  const { state, player } = arenaFight({ id: 'pash', level });
  const share = (attacker, target) => DamageSystem.calculate(attacker, target, 'red') / target.maxHp;
  return { dealt: share(player, state.foe), taken: share(state.foe, player) };
};

test('a higher level hits an arena boss harder and is hurt less', () => {
  const [same, above, top] = [75, 85, 100].map(blows);
  assert.ok(above.dealt > same.dealt * 1.2, `${above.dealt} ${same.dealt}`);
  assert.ok(above.taken < same.taken * 0.8, `${above.taken} ${same.taken}`);
  assert.ok(top.taken < above.taken * 0.7, `${top.taken} ${above.taken}`);
  const below = blows(70);
  assert.ok(below.dealt < same.dealt && below.taken > same.taken);
});

const beastDamage = (level) => {
  const { game, state, player } = arenaFight({ classId: 'summon', id: 'frank', level });
  const boss = state.foe;
  Object.assign(player, { x: boss.x - 40, y: boss.y });
  const before = boss.hp;
  const wolf = player.beasts.call('wolf', { x: player.x, y: player.y });
  wolf.hit(boss, 1, game.clock, state, player.beasts);
  return (before - boss.hp) / player.stat('damage');
};

test('beasts of a higher level hit an arena boss harder too', () => {
  const same = beastDamage(75);
  assert.ok(same > 0);
  assert.ok(beastDamage(100) / same > 1.25);
});

test('a boss has as much HP as its entry says', () => {
  const { game } = apexVisit({ level: 75 });
  const [entry] = ARENA_BOSSES;
  const boss = ArenaRoster.create(entry, { x: 0, y: 0 }, game.run);
  const { damage, penetration } = StatSystem.referenceStats(75);
  const hit = damage * CONFIG.damage.multipliers.normal * DamageSystem.mitigation(boss.stat('defense'), penetration, 75);
  assert.ok(Math.abs(boss.maxHp / hit - entry.hits) < entry.hits * 0.02);
  assert.equal(boss.hp, boss.maxHp);
  assert.equal(boss.level, 75);
});

const fallOver = ({ game, state, player }) => {
  player.guardUntil = -Infinity;
  player.hp = 0;
  assert.ok(until(game, () => state.result));
};
const winNow = ({ game, state }) => {
  Object.assign(state.foe, { hp: 0, alive: false });
  assert.ok(until(game, () => state.result));
};

test('every fight starts the same', () => {
  const { player, game, state } = arenaFight({ path: ['barbarian', 'berserker', 'warlord'].slice(0, 2) });
  assert.equal(player.hp, player.maxHp);
  assert.equal(player.dashCharges, 2);
  assert.equal(player.ultimate?.charge ?? 0, 0);
  assert.equal(player.pathSkill?.isReady(game.clock) ?? true, true);
  assert.equal(state.foe.level, 75);
});

test('a fall costs nothing', () => {
  const fight = arenaFight();
  const { game, state, player, place } = fight;
  const { level } = player;
  const items = JSON.stringify(player.inventory.serialize());
  fallOver(fight);
  assert.equal(state.result.won, false);
  assert.equal(game.run.player, player);
  state.leave();
  assert.equal(game.currentStateName, 'Map');
  assert.ok(Math.abs(player.hp - player.maxHp * 0.4) < 1);
  assert.equal(player.dashCharges, 1);
  assert.deepEqual([player.level, JSON.stringify(player.inventory.serialize())], [level, items]);
  assert.deepEqual({ x: player.x, y: player.y }, place.edge);
  assert.ok(game.currentState.moonglass.near);
});

test('totems and rescues stay untouched', () => {
  const fight = arenaFight({ before: ({ game, player }) => {
    player.inventory.add(TOTEM.id, 2);
    game.run.titles.earn('lastOneStanding');
    if (!game.run.titles.wears('lastOneStanding')) game.run.titles.toggle('lastOneStanding');
  } });
  const { game, state, player } = fight;
  player.guardUntil = -Infinity;
  run(game, 0.05);
  DamageSystem.deal(state.foe, player, { attackType: 'red', clock: game.clock, flat: player.maxHp * 9, world: state });
  assert.equal(player.alive, false);
  assert.equal(player.inventory.count(TOTEM.id), 2);
  until(game, () => state.result);
  assert.equal(state.result.won, false);
  state.leave();
  assert.deepEqual([player.totem.off, player.title.off], [false, false]);
});

test('nothing can be farmed', () => {
  const fight = arenaFight();
  const { game, state, player } = fight;
  const worth = () => JSON.stringify([player.level, player.levelProgress, player.inventory.serialize(), game.run.legendsSinceCrystal, game.run.companion.serialize(), game.run.titles.serialize(), game.run.quests.serialize(), game.run.keepsakes]);
  const before = worth();
  state.foe.collapse(state);
  winNow(fight);
  assert.equal(state.result.won, true);
  assert.equal(state.drops.drops.length, 0);
  state.leave();
  assert.equal(worth(), before);
});

for (const [when, act] of [['the fight', () => {}], ['the fall', ({ player, game }) => { player.guardUntil = -Infinity; player.hp = 0; run(game, 0.1); }], ['the result', fallOver]]) {
  test(`closing the game during ${when} loses nothing`, () => {
    const fight = arenaFight();
    const { game, place } = fight;
    act(fight);
    assert.equal(game.saveRun(), true);
    assert.equal(game.continueRun(1), true);
    assert.equal(game.currentStateName, 'Map');
    const { player } = game.run;
    assert.ok(Math.abs(player.hp - player.maxHp * 0.4) < 2);
    assert.deepEqual({ x: player.x, y: player.y }, place.edge);
    assert.equal(player.level, 85);
  });
}

test('when both fall at once the player wins, once', () => {
  const fight = arenaFight();
  const { game, state, player } = fight;
  player.guardUntil = -Infinity;
  player.hp = 0;
  Object.assign(state.foe, { hp: 0, alive: false });
  assert.ok(until(game, () => state.result));
  assert.equal(state.result.won, true);
  assert.deepEqual(state.result.newStars.includes(0), true);
  assert.equal(game.run.arena.record('matt').stars[0], true);
  assert.equal(player.alive, true);
});

test('starting twice makes one fight', () => {
  const fight = arenaFight();
  const { state, player } = fight;
  fallOver(fight);
  state.fight({ intro: false });
  state.fight({ intro: false });
  assert.equal(state.enemies.length, 1);
  assert.ok(state.time < 0.05);
  assert.equal(state.cinematic, false);
  assert.equal(state.result, null);
  assert.equal(player.hp, player.maxHp);
});

test('leaving from the pause menu counts as nothing', () => {
  const fight = arenaFight();
  const { game, state, player } = fight;
  run(game, 1);
  state.pause();
  assert.deepEqual(state.pauseMenu.options, ['resume', 'retry', 'settings', 'leave']);
  state.leave();
  assert.equal(state.result, null);
  assert.deepEqual(game.run.arena.serialize().bosses, {});
  assert.ok(Math.abs(player.hp - player.maxHp * 0.4) < 1);
});

test('the clock of the visit does not run the cooldowns of the map', () => {
  const fight = arenaFight({ before: ({ game, player }) => { player.healSkill.readyAt = game.clock + 5; } });
  const { game, state, player } = fight;
  state.foe.update = () => {};
  run(game, 60);
  state.leave();
  assert.ok(Math.abs(player.healSkill.readyAt - game.clock - 5) < 0.1);
});

test('no one leaves the round floor', () => {
  const { state, player } = arenaFight();
  const { center, floor } = state.map;
  for (const angle of [0, 1, 2.5, 4]) {
    Object.assign(player, { x: center.x + Math.cos(angle) * 2000, y: center.y + Math.sin(angle) * 2000 });
    state.map.resolveCircle(player);
    assert.ok(Math.hypot(player.x - center.x, player.y - center.y) <= floor - player.radius + 0.01);
    assert.equal(state.map.blocksEntity(player), false);
    assert.ok(state.map.edgeDistance(center, angle, 20) - (floor - 20) < 0.01);
  }
});

for (const { id } of CLASSES) {
  test(`the ${id} fights, falls, tries again, wins and leaves`, () => {
    const fight = arenaFight({ classId: id, id: 'frank' });
    const { game, state } = fight;
    game.render();
    run(game, 1);
    game.render();
    fallOver(fight);
    game.render();
    state.fight({ intro: false });
    run(game, 1);
    winNow(fight);
    game.render();
    state.leave();
    until(game, () => !game.currentState.cinematic);
    game.render();
    assert.equal(game.currentStateName, 'Map');
  });
}

const atPool = (options) => {
  const visit = apexVisit(options);
  standAt(visit, visit.place.edge);
  run(visit.game, 0.05);
  const tap = (code) => {
    press(visit.game, code);
    run(visit.game, 0.03);
  };
  tap('KeyF');
  assert.equal(visit.state.bossListOpen, true);
  return { ...visit, tap, list: visit.state.bossList };
};

test('the list turns with the arrows, closes with Escape and fights with Enter', () => {
  const { game, state, list, tap } = atPool();
  assert.equal(list.entry.id, 'pash');
  tap('ArrowLeft');
  assert.equal(list.entry.id, 'pash');
  tap('ArrowRight');
  assert.equal(list.entry.id, 'yori');
  tap('ArrowRight');
  assert.equal(list.entry.id, 'matt');
  tap('ArrowRight');
  assert.equal(list.entry.id, 'frank');
  tap('ArrowRight');
  assert.equal(list.entry.id, 'frank');
  tap('Escape');
  assert.deepEqual([state.bossListOpen, state.paused], [false, false]);
  tap('KeyF');
  tap('ArrowRight');
  tap('ArrowRight');
  tap('ArrowRight');
  tap('Enter');
  assert.equal(state.storyScene?.entry.id, 'frank');
  assert.ok(until(game, () => game.currentStateName === 'Arena'));
  assert.equal(game.currentState.foe.tierId, 'frank');
});

test('the result answers Enter with Again, and Other boss opens the list at the pool', () => {
  const fight = arenaFight({ id: 'frank' });
  const { game, state, player } = fight;
  fallOver(fight);
  press(game, 'Enter');
  run(game, 0.03);
  assert.equal(state.result, null);
  assert.equal(game.currentStateName, 'Arena');
  fallOver(fight);
  state.leave({ list: true });
  assert.equal(game.currentStateName, 'Map');
  assert.equal(game.currentState.bossListOpen, true);
  assert.equal(game.currentState.bossList.entry.id, 'frank');
  assert.equal(player.alive, true);
});

test('twelve bosses can all be reached, and nothing leaves the canvas', () => {
  const { game, list, tap } = atPool();
  list.open({ entries: Array.from({ length: 12 }, (_, index) => ({ ...ARENA_BOSSES[index % 2], id: `boss${index}` })) });
  const seen = new Set([list.entry.id]);
  for (let index = 0; index < 14; index++) {
    tap('ArrowRight');
    seen.add(list.entry.id);
    game.render();
    list.buttons.forEach(({ x, y, width, height }) => assert.ok(x >= 0 && y >= 0 && x + width <= 1280 && y + height <= 720));
  }
  assert.equal(seen.size, 12);
});

test('an empty list says so and can be closed', () => {
  const { game, state, list, tap } = atPool();
  list.open({ entries: [] });
  game.render();
  tap('Enter');
  assert.equal(state.bossListOpen, true);
  assert.equal(list.buttons.length, 1);
  tap('Escape');
  assert.equal(state.bossListOpen, false);
});

test('choosing a boss sinks the player first, and Again does not', () => {
  const { game, state, tap } = atPool();
  tap('Enter');
  assert.equal(state.storyScene.down, true);
  assert.equal(game.currentStateName, 'Map');
  assert.ok(until(game, () => game.currentStateName === 'Arena', 3));
  const arena = game.currentState;
  arena.fight({ intro: false });
  assert.equal(arena.cinematic, false);
  arena.leave();
  assert.equal(state.storyScene.down, false);
  assert.ok(until(game, () => !state.cinematic, 3));
});

test('the sink also works with Reduced Flashes on', () => {
  Comfort.reduceFlashes = true;
  const fight = arenaFight();
  fight.game.render();
  fight.state.leave();
  assert.ok(until(fight.game, () => !fight.map.cinematic, 3));
  Comfort.reduceFlashes = false;
});

test('the result is fully visible within half a second', () => {
  const fight = arenaFight();
  fallOver(fight);
  run(fight.game, 0.5);
  assert.equal(fight.state.resultView.shown, 1);
});

test('Retry starts the fight over with the intro', () => {
  const { game, state } = arenaFight({ id: 'pash' });
  const { foe } = state;
  run(game, 1);
  state.pause();
  const { input } = game;
  const retry = state.pauseMenu.button('retry');
  Object.assign(input.mouse, { x: retry.x + 5, y: retry.y + 5 });
  input.pressed.push({ code: 'Mouse0', time: game.clock });
  game.update();
  assert.equal(state.paused, false);
  assert.notEqual(state.foe, foe);
  assert.ok(state.intro);
  assert.equal(state.time, 0);
  assert.equal(state.result, null);
});
