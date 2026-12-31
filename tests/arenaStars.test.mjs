import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { press, run } from './helpers/headless.mjs';
import { apexVisit, arenaFight, standAt, until } from './helpers/moonglass.mjs';
import { ARENA_BOSSES } from '../data/arenaBosses/index.js';
import { ARENA_SOUNDS } from '../data/arenaSounds.js';
import { CLASSES } from '../data/classes.js';
import { CONFIG } from '../data/config.js';
import { WIN_SCREEN } from '../data/moonglassScreen.js';
import { ArenaStars } from '../systems/ArenaStars.js';
import { CombatSystem } from '../systems/CombatSystem.js';
import { PhoneSizes } from '../systems/PhoneSizes.js';
import { ScreenFit } from '../systems/ScreenFit.js';
import { TouchMode } from '../systems/TouchMode.js';
import { StarPanel } from '../ui/arena/StarPanel.js';

afterEach(() => {
  PhoneSizes.reset();
  ScreenFit.reset();
  TouchMode.on = false;
});

const withStars = (stars) => ({ id: 'test', stars });
const player = ({ defends = 0 } = {}) => ({ counters: { defends } });
const still = { hits: 0 };
const winNow = ({ game, state }) => {
  Object.assign(state.foe, { hp: 0, alive: false });
  assert.ok(until(game, () => state.result));
};
const fallOver = ({ game, state, player: fighter }) => {
  fighter.guardUntil = -Infinity;
  fighter.hp = 0;
  assert.ok(until(game, () => state.result));
};
const calm = (options) => {
  const fight = arenaFight(options);
  fight.state.foe.update = () => {};
  fight.player.guardUntil = -Infinity;
  return fight;
};
const strike = ({ game, state, player: fighter }, extra = {}) => CombatSystem.resolveHit(state.foe, fighter, { attackType: 'normal', clock: game.clock, world: state, multiplier: 0.01, ...extra });
const heard = (state) => {
  const names = [];
  const { sound } = state;
  state.sound = (name, options) => {
    names.push(name);
    sound.call(state, name, options);
  };
  return names;
};

test('a fall gives no star', () => {
  const fighter = player();
  const stars = new ArenaStars(withStars([{ kind: 'win' }, { kind: 'time', need: 100 }, { kind: 'defends', need: 1 }]), fighter);
  fighter.counters.defends = 5;
  stars.update({ time: 10, stun: still });
  assert.deepEqual(stars.result(false), [false, false, false]);
  assert.deepEqual(stars.result(true), [true, true, true]);
});

test('a time star fails exactly after its limit', () => {
  const stars = new ArenaStars(withStars([{ kind: 'win' }, { kind: 'time', need: 100 }, { kind: 'defends', need: 3 }]), player());
  stars.update({ time: 100, stun: still });
  assert.equal(stars.status()[1], 'open');
  stars.update({ time: 100.1, stun: still });
  assert.equal(stars.status()[1], 'failed');
  assert.deepEqual(stars.result(true), [true, false, false]);
});

test('defenses made before the fight do not count', () => {
  const fighter = player({ defends: 7 });
  const stars = new ArenaStars(withStars([{ kind: 'defends', need: 2 }]), fighter);
  stars.update({ time: 1, stun: still });
  assert.deepEqual([stars.status()[0], stars.count(0)], ['open', 0]);
  fighter.counters.defends = 9;
  stars.update({ time: 2, stun: still });
  assert.deepEqual([stars.status()[0], stars.count(0)], ['met', 2]);
});

test('hits in one stun count from the best stun, not all of them together', () => {
  const stars = new ArenaStars(withStars([{ kind: 'stunHits', need: 10 }]), player());
  for (const hits of [6, 0, 7]) stars.update({ time: 1, stun: { hits } });
  assert.deepEqual([stars.status()[0], stars.count(0)], ['open', 7]);
  stars.update({ time: 1, stun: { hits: 10 } });
  stars.update({ time: 1, stun: { hits: 0 } });
  assert.equal(stars.status()[0], 'met');
});

test('every star of every boss has a rule, and names a move that exists', () => {
  for (const entry of ARENA_BOSSES) {
    const { state } = arenaFight({ id: entry.id });
    assert.deepEqual(state.stars.status(), ['open', 'open', 'open']);
    entry.stars.filter(({ kind }) => kind === 'unhit').forEach(({ need }) => assert.ok(state.foe.moves[need], need));
  }
});

test('being hit by the signature attack fails its star, and other attacks do not', () => {
  const fight = calm({ id: 'frank' });
  const { game, state } = fight;
  state.foe.moveId = 'cleave';
  strike(fight);
  assert.equal(state.stars.status()[1], 'open');
  state.foe.moveId = 'hands';
  strike(fight, { shot: { moveId: 'flares' } });
  assert.equal(state.stars.status()[1], 'open');
  strike(fight);
  assert.equal(state.stars.status()[1], 'failed');
  run(game, 0.05);
});

test('a dodged, blocked or ignored signature attack fails nothing', () => {
  const fight = calm({ id: 'frank' });
  const { game, state, player: fighter } = fight;
  state.foe.moveId = 'hands';
  fighter.beyondHarm = true;
  strike(fight);
  fighter.beyondHarm = false;
  fighter.guard(game.clock, 1);
  strike(fight);
  fighter.guardUntil = -Infinity;
  fighter.blocksHit = () => true;
  strike(fight);
  assert.equal(state.stars.status()[1], 'open');
});

test('a shot and a ground attack remember which move made them', () => {
  const { state } = calm({ id: 'frank' });
  state.foe.perform('flares', 0, state);
  state.foe.fireProjectile(state);
  state.foe.moveId = 'hands';
  assert.ok(state.projectiles.every(({ moveId }) => moveId === 'flares'));
});

test('time in the pause menu and in ultimate scenes does not count', () => {
  const { game, state } = calm();
  run(game, 1);
  const { time } = state;
  state.pause();
  run(game, 2);
  assert.equal(state.time, time);
  state.paused = false;
  Object.defineProperty(state, 'cinematic', { value: true });
  run(game, 1);
  assert.equal(state.time, time);
});

test('Again starts with fresh conditions', () => {
  const fight = calm({ id: 'frank' });
  const { state } = fight;
  state.foe.moveId = 'hands';
  strike(fight);
  fallOver(fight);
  state.fight({ intro: false });
  assert.deepEqual(state.stars.status(), ['open', 'open', 'open']);
});

test('the stars are saved before the result shows', () => {
  const { game, state, player: fighter } = calm();
  fighter.counters.defends += 8;
  Object.assign(state.foe, { hp: 0, alive: false });
  assert.ok(until(game, () => state.ending));
  assert.equal(state.result, null);
  assert.deepEqual(game.run.arena.record('matt').stars, [true, true, true]);
  game.continueRun(1);
  assert.deepEqual(game.run.arena.record('matt').stars, [true, true, true]);
});

test('a condition that fails says so once, and never for a star already earned', () => {
  const { game, state } = calm();
  const names = heard(state);
  const said = [];
  state.banner.show = (text) => said.push(text);
  state.time = 121;
  run(game, 1);
  assert.equal(said.length, 1);
  assert.ok(said[0].includes('120'));
  assert.equal(names.filter((name) => name === 'starMissed').length, 1);
  game.run.arena.noteWin('matt', { time: 100, stars: [true, true, false] });
  state.fight({ intro: false });
  state.foe.update = () => {};
  state.time = 121;
  run(game, 1);
  assert.equal(said.length, 1);
});

test('new stars light up one by one, each with its own note, and old ones are lit already', () => {
  const fight = calm();
  const { game, state, player: fighter } = fight;
  game.run.arena.noteWin('matt', { time: 200, stars: [true, false, false] });
  const names = heard(state);
  fighter.counters.defends += 8;
  winNow(fight);
  const { resultView } = state;
  assert.deepEqual(resultView.lit(), [true, false, false]);
  const { gap } = WIN_SCREEN.stars;
  run(game, resultView.beats.stars + 0.05);
  assert.deepEqual(resultView.lit(), [true, true, false]);
  run(game, gap);
  assert.deepEqual(resultView.lit(), [true, true, true]);
  assert.deepEqual(names.filter((name) => name.startsWith('starLit')), ['starLit1', 'starLit2']);
  const pitch = (name) => ARENA_SOUNDS[name].tones[0].from;
  assert.ok(pitch('starLit1') < pitch('starLit2') && pitch('starLit2') < pitch('starLit3'));
  game.render();
});

test('three stars are celebrated once per boss, also after another win and a reload', () => {
  const fight = calm();
  const { game, state, player: fighter } = fight;
  let times = 0;
  const { onThreeStars } = state;
  state.onThreeStars = (entry) => {
    times += 1;
    onThreeStars.call(state, entry);
  };
  fighter.counters.defends += 8;
  winNow(fight);
  assert.deepEqual([times, state.result.allStars, game.run.arena.record('matt').rewarded], [1, true, true]);
  state.fight({ intro: false });
  fighter.counters.defends += 8;
  winNow(fight);
  assert.deepEqual([times, state.result.allStars], [1, false]);
  game.saveRun();
  game.continueRun(1);
  assert.equal(game.run.arena.record('matt').rewarded, true);
});

test('the standing stone shows the stars after leaving', () => {
  const fight = calm();
  const { game, state } = fight;
  winNow(fight);
  state.leave();
  until(game, () => !game.currentState.cinematic);
  game.render();
  const stone = game.currentState.map.landscape.props.find(({ kind, boss }) => kind === 'moonstone' && boss === 'matt');
  assert.equal(stone.variant[2], '110');
});

test('the pause menu lists the three stars beside its buttons', () => {
  const { game, state } = calm();
  state.pause();
  game.render();
  const rows = () => state.pauseMenu.side.rows();
  assert.equal(rows().length, 3);
  assert.deepEqual(rows().map(({ state: now }) => now), ['open', 'open', 'open']);
  state.time = 130;
  state.stars.update({ time: 130, stun: still });
  assert.equal(rows()[1].state, 'failed');
  game.run.arena.noteWin('matt', { time: 100, stars: [true, true, false] });
  assert.deepEqual(rows().map(({ state: now }) => now), ['earned', 'earned', 'open']);
  press(game, 'Escape');
  run(game, 0.05);
  assert.equal(state.paused, false);
});

const screens = [null, { long: 844, short: 390, notch: 47 }, { long: 667, short: 375 }];
screens.forEach((screen) => {
  test(`the star list and the menu stay apart and on screen at ${screen ? `${screen.long}x${screen.short}` : 'PC size'}`, () => {
    if (screen) {
      PhoneSizes.use();
      TouchMode.on = true;
      ScreenFit.use(screen);
    }
    const { state } = calm();
    state.pause();
    const { panel, buttons } = state.pauseMenu;
    const side = state.pauseMenu.sidePlace;
    assert.ok(panel.x >= ScreenFit.edge && panel.x + panel.width <= side.x);
    assert.ok(side.x + side.width <= CONFIG.canvas.width - ScreenFit.edge);
    assert.ok(side.y >= 0 && side.y + side.height <= CONFIG.canvas.height);
    buttons.forEach(({ x, width }) => assert.ok(x >= panel.x && x + width <= panel.x + panel.width));
    assert.ok(StarPanel.size().text >= 20);
  });
});

for (const { id } of CLASSES) {
  test(`the ${id} has its defenses counted`, () => {
    const { game, state, player: fighter } = calm({ classId: id });
    fighter.rewardDefense(game.clock, state);
    run(game, 0.05);
    assert.equal(state.stars.count(2), 1);
  });
}

for (const { id } of CLASSES) {
  test(`the ${id} can walk around the beams of Frank`, () => {
    const fight = arenaFight({ classId: id, id: 'frank' });
    const { game, state, player: fighter } = fight;
    const { foe, map } = state;
    foe.dormantUntil = -Infinity;
    fighter.guardUntil = -Infinity;
    foe.perform('hands', 0, state);
    const pace = fighter.stat('moveSpeed') / 2 / 60;
    assert.ok(pace > 0);
    let lived = 0;
    for (let index = 0; index < 900 && foe.script?.name === 'hands'; index++) {
      const now = Math.atan2(fighter.y - map.center.y, fighter.x - map.center.x);
      const turn = [1, -1].map((side) => foe.beamAngle + (side * Math.PI) / 2 - now).map((gap) => Math.atan2(Math.sin(gap), Math.cos(gap))).sort((one, other) => Math.abs(one) - Math.abs(other))[0];
      const angle = now + Math.max(-pace / 150, Math.min(pace / 150, turn));
      Object.assign(fighter, { x: map.center.x + Math.cos(angle) * 150, y: map.center.y + Math.sin(angle) * 150 });
      game.update();
      lived++;
    }
    assert.ok(lived > 400 && Number.isFinite(fighter.x));
    assert.equal(state.stars.status()[1], 'open');
  });
}

test('the boss list shows the same stars as the record', () => {
  const visit = apexVisit();
  standAt(visit, visit.place.edge);
  visit.game.run.arena.noteWin('frank', { time: 80, stars: [true, false, true] });
  run(visit.game, 0.05);
  visit.state.openBossList('frank');
  visit.game.render();
  assert.deepEqual(visit.game.run.arena.record('frank').stars, [true, false, true]);
});
