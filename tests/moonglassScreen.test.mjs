import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { run } from './helpers/headless.mjs';
import { apexVisit, arenaFight, standAt, until } from './helpers/moonglass.mjs';
import { recorder } from './helpers/recorder.mjs';
import { ARENA_PASH } from '../data/arenaBosses/pash.js';
import { CONFIG } from '../data/config.js';
import { ClearTime } from '../systems/ClearTime.js';
import { MoonRank } from '../systems/MoonRank.js';
import { PhoneSizes } from '../systems/PhoneSizes.js';
import { ScreenFit } from '../systems/ScreenFit.js';
import { TouchMode } from '../systems/TouchMode.js';
import { TouchTargets } from '../systems/TouchTargets.js';
import { FightTimer } from '../ui/arena/FightTimer.js';
import { ArenaLog } from '../world/ArenaLog.js';

afterEach(() => {
  PhoneSizes.reset();
  ScreenFit.reset();
  TouchMode.on = false;
  TouchTargets.clear();
});

const BY = { classId: 'katana', level: 85, date: '2026-12-31' };

const written = (draw) => {
  const words = [];
  const ctx = recorder();
  const { fillText } = ctx;
  ctx.fillText = (text, x, y, ...rest) => {
    fillText(text, x, y, ...rest);
    words.push({ text: String(text), x, y, size: Number(/(\d+(?:\.\d+)?)px/.exec(ctx.font)[1]), alpha: ctx.globalAlpha });
  };
  draw(ctx);
  return words;
};
const joined = (words) => words.map(({ text }) => text).join('');

const winAt = (seconds, { best = null, stun = 0, stars = [false, false, false] } = {}) => {
  const fight = arenaFight({ id: 'pash' });
  const { game, state } = fight;
  if (best !== null) game.run.arena.noteWin('pash', { time: best, stars, by: BY });
  state.foe.update = () => {};
  const heard = [];
  const { sound } = state;
  state.sound = (name, options) => {
    heard.push(name);
    sound.call(state, name, options);
  };
  if (stun > 0) state.keepStun({ damage: stun });
  state.time = seconds;
  Object.assign(state.foe, { hp: 0, alive: false });
  assert.ok(until(game, () => state.result));
  return { ...fight, heard };
};
const page = ({ state }) => written((ctx) => state.resultView.render(ctx, { x: 0, y: 0 }, false));

test('a clear time earns its moon, and each moon knows the next one', () => {
  const { half, full, gold } = ARENA_PASH.ranks;
  assert.deepEqual([half, full, gold], [150, 100, 70]);
  assert.deepEqual([null, 151, 150, 101, 100, 71, 70, 20].map((time) => MoonRank.of(ARENA_PASH, time)), [0, 1, 2, 2, 3, 3, 4, 4]);
  assert.deepEqual([0, 1, 2, 3, 4].map((rank) => MoonRank.limit(ARENA_PASH, rank + 1)), [null, 150, 100, 70, null]);
  assert.equal(MoonRank.of({ id: 'none' }, 1), 4);
});

test('times are written the same way everywhere', () => {
  assert.deepEqual([84.27, 9.99, 600].map(ClearTime.text), ['1:24.2', '0:09.9', '10:00.0']);
  assert.deepEqual([70, 100, 150].map(ClearTime.limit), ['1:10', '1:40', '2:30']);
  assert.equal(ClearTime.apart(84.27, 80.01), '4.2');
  assert.equal(ClearTime.date(new Date(2027, 0, 5, 23, 30).getTime()), '2027-01-05');
  assert.equal(ClearTime.day('2027-01-05'), '5 Jan 2027');
});

test('a best time remembers the class, the level and the day, and a slower win leaves them alone', () => {
  const log = new ArenaLog();
  log.noteWin('pash', { time: 90, stars: [true, false, false], by: BY });
  log.noteWin('pash', { time: 95, stars: [true, false, false], by: { ...BY, level: 99 } });
  assert.deepEqual(new ArenaLog(log.serialize()).record('pash').by, BY);
  log.noteWin('pash', { time: 80, stars: [true, false, false], by: { ...BY, level: 99 } });
  assert.equal(log.record('pash').by.level, 99);
  for (const by of [undefined, 4, {}, { ...BY, classId: 'nobody' }, { ...BY, level: 'x' }, { ...BY, date: '31.12.' }]) {
    assert.equal(new ArenaLog({ rules: 2, bosses: { pash: { time: 90, by } } }).record('pash').by, null);
  }
});

test('a win saves who set the record', () => {
  const { game } = winAt(88);
  const { by } = game.run.arena.record('pash');
  assert.deepEqual([by.classId, by.level], ['melee', 85]);
  assert.match(by.date, /^\d{4}-\d{2}-\d{2}$/);
});

test('the best time is the largest thing on the boss screen, and the best stun comes second', () => {
  const visit = apexVisit();
  standAt(visit, visit.place.edge);
  visit.game.run.arena.noteWin('pash', { time: 84.2, stars: [true, true, true], by: BY });
  visit.game.run.arena.noteStun('pash', 41200);
  visit.state.openBossList('pash');
  run(visit.game, 0.5);
  const words = written((ctx) => visit.state.bossList.render(ctx, { x: 0, y: 0 }));
  const sizes = [...new Set(words.map(({ size }) => size))].sort((a, b) => b - a);
  assert.equal(joined(words.filter(({ size }) => size === sizes[0])), '1:24.2');
  assert.equal(joined(words.filter(({ size }) => size === sizes[1])), '41,200');
  assert.ok(sizes[0] >= sizes[1] * 2);
  const all = words.map(({ text }) => text).join('|');
  for (const part of ['Full Moon', 'Golden Moon: within 1:10', 'Ronin · Level 85 · 31 Dec 2026', 'Master Pash', 'Recommended: level 75', 'Parry and evade', 'Hundred Fists']) assert.ok(all.includes(part), part);
});

test('a boss that was never beaten shows a dark moon and an empty time', () => {
  const visit = apexVisit();
  visit.state.openBossList('pash');
  run(visit.game, 0.5);
  const words = written((ctx) => visit.state.bossList.render(ctx, { x: 0, y: 0 }));
  const all = words.map(({ text }) => text).join('|');
  assert.ok(joined(words).includes('–:––.–') && all.includes('Not beaten yet'));
});

test('a new best breaks the old time first, then raises the moon, then lights the stars', () => {
  const fight = winAt(68, { best: 71.5, stun: 5000 });
  const { game, state, heard } = fight;
  assert.equal(state.result.before, 71.5);
  assert.equal(joined(page(fight)).includes('faster'), false);
  run(game, 9);
  const order = ['timeRise', 'recordCrack', 'recordRise', 'starLit1'].map((name) => heard.indexOf(name));
  assert.ok(order.every((at, index) => at >= 0 && (index === 0 || at > order[index - 1])), order.join());
  assert.ok(heard.includes('moonGold'));
  const all = page(fight).map(({ text }) => text).join('|');
  for (const part of ['New best · 3.5s faster', 'Golden Moon', 'Best stun', 'Every breath broken']) assert.ok(all.includes(part), part);
});

test('a first win has no old time to break', () => {
  const fight = winAt(140);
  run(fight.game, 9);
  assert.ok(!fight.heard.includes('recordCrack') && !fight.heard.includes('moonGold') && fight.heard.includes('recordRise'));
  assert.ok(joined(page(fight)).includes('First win'));
});

test('a slower win says how far away the best time is', () => {
  const fight = winAt(88.5, { best: 84.2 });
  run(fight.game, 9);
  assert.ok(!fight.heard.includes('recordCrack') && !fight.heard.includes('recordRise'));
  assert.ok(joined(page(fight)).includes('4.3s behind your best, 1:24.2'));
});

test('a fall shows the dark water, keeps the best time in sight and plays no record', () => {
  const fight = arenaFight({ id: 'pash' });
  const { game, state, player } = fight;
  game.run.arena.noteWin('pash', { time: 84.2, stars: [true, false, false], by: BY });
  player.guardUntil = -Infinity;
  player.hp = 0;
  assert.ok(until(game, () => state.result));
  run(game, 1);
  const all = page(fight).map(({ text }) => text).join('|');
  assert.ok(all.includes('Nothing is lost here') && all.includes('Best time: 1:24.2'));
});

test('the buttons answer at once, before the scene is over', () => {
  const { game, state } = winAt(68, { best: 71.5 });
  game.input.pressed.push({ code: 'Enter', time: game.clock });
  run(game, 0.05);
  assert.equal(state.result, null);
});

test('the fight timer shows the time, the best time and the moon still in reach', () => {
  const show = (time, best = 84.2) => written((ctx) => FightTimer.render(ctx, { entry: ARENA_PASH, time, best, simple: false, clock: 0 })).map(({ text }) => text).join('|');
  assert.match(show(42.3), /Best 1:24\.2/);
  assert.match(show(42.3), /Golden Moon for 28s more/);
  assert.match(show(80), /Full Moon for 20s more/);
  assert.match(show(200), /Crescent Moon$/);
  assert.doesNotMatch(show(10, null), /Best/);
});

test('the moon in the timer wanes with one soft sound per rank', () => {
  const { game, state } = arenaFight({ id: 'pash' });
  state.foe.update = () => {};
  const heard = [];
  state.sound = (name) => heard.push(name);
  state.time = 69.8;
  run(game, 1);
  state.time = 99.8;
  run(game, 1);
  assert.equal(heard.filter((name) => name === 'moonWane').length, 2);
});

test('on a wide phone every button is finger-sized, inside the screen, and every text can be read', () => {
  ScreenFit.use({ long: 844, short: 390, notch: 47 });
  PhoneSizes.use();
  TouchMode.on = true;
  const fight = winAt(68, { best: 71.5, stun: 5000 });
  run(fight.game, 9);
  const list = apexVisit().state;
  list.openBossList('pash');
  list.bossList.update(1);
  const pages = [page(fight), written((ctx) => list.bossList.render(ctx, { x: 0, y: 0 })), written((ctx) => FightTimer.render(ctx, { entry: ARENA_PASH, time: 20, best: 80, simple: false, clock: 0 }))];
  pages.flat().forEach(({ text, size }) => assert.ok(size >= 20, `${text} at ${size}`));
  for (const { x, y, width, height } of [...fight.state.resultView.buttons, ...list.bossList.buttons]) {
    assert.ok(Math.min(width, height) >= 64 && x >= ScreenFit.edge && x + width <= ScreenFit.right && y >= 0 && y + height <= CONFIG.canvas.height);
  }
});

const paused = (seconds, options = {}) => {
  const fight = arenaFight({ id: 'pash', ...options });
  const { game, state } = fight;
  state.foe.update = () => {};
  game.run.arena.noteWin('pash', { time: 84.2, stars: [true, false, false], by: BY });
  state.time = seconds;
  state.noteBossHit('storm');
  state.checkStars();
  state.pause();
  run(game, 0.5);
  return fight;
};

test('the pause menu shows the time of the fight largest, the moon in reach, the best time and every star', () => {
  const { game, state } = paused(42.3);
  const words = written((ctx) => state.pauseMenu.render(ctx, game, { x: 0, y: 0 }));
  const largest = Math.max(...words.map(({ size }) => size));
  assert.equal(joined(words.filter(({ size }) => size === largest)), '0:42.3');
  const all = words.map(({ text }) => text).join('|');
  for (const part of ['Paused', 'Golden Moon for 28s more', 'Best time: 1:24.2', 'Earned', 'Missed in this fight', 'Still possible', 'Resume', 'Retry', 'Settings', 'Leave the water']) assert.ok(all.includes(part), part);
});

test('the pause menu keeps Resume as the one main button, at the far right', () => {
  const { buttons } = paused(10).state.pauseMenu;
  const right = buttons.toSorted((one, other) => one.x - other.x).at(-1);
  assert.deepEqual([right.action, buttons.filter(({ quiet }) => !quiet).length], ['resume', 1]);
});

test('settings open on top of the paused water and lead back to it', () => {
  const { game, state } = paused(10);
  const { settings } = Object.fromEntries(state.pauseMenu.buttons.map((button) => [button.action, button]));
  Object.assign(game.input.mouse, { x: settings.x + 20, y: settings.y + 20 });
  game.input.pressed.push({ code: 'Mouse0', time: game.clock });
  run(game, 1 / 60);
  assert.equal(state.pauseMenu.settingsPanel.active, true);
  game.render();
  game.input.pressed.push({ code: 'Escape', time: game.clock });
  run(game, 1 / 60);
  assert.deepEqual([state.pauseMenu.settingsPanel.active, state.paused], [false, true]);
});

test('on a wide phone the pause menu stays readable, finger-sized and clear of the notch', () => {
  ScreenFit.use({ long: 844, short: 390, notch: 47 });
  PhoneSizes.use();
  TouchMode.on = true;
  const { game, state } = paused(42.3);
  written((ctx) => state.pauseMenu.render(ctx, game, { x: 0, y: 0 })).forEach(({ text, size }) => assert.ok(size >= 20, `${text} at ${size}`));
  for (const { x, y, width, height } of state.pauseMenu.buttons) assert.ok(Math.min(width, height) >= 76 && x >= ScreenFit.edge && x + width <= ScreenFit.right && y + height <= CONFIG.canvas.height);
});
