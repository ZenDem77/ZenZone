import { enter, meet } from './pash.mjs';

const list = ({ time = null, stars = [false, false, false], stun = 0, empty = false, simple = false }) => {
  const { game } = window;
  const state = game.currentState;
  game.tutorialProgress.simpleMode = simple;
  state.bossList.close();
  game.run.arena.bosses.set('pash', { stars, time, stun, rewarded: false, by: time ? { classId: 'katana', level: 85, date: '2026-12-31' } : null });
  game.run.player.inventory.stacks.totem = 3;
  state.openBossList('pash');
  if (empty) state.bossList.entries = [];
  window.step(0.7);
};

const finish = ({ time, best = null, stun = 0, won = true, after = 6, simple = false }) => {
  const { game } = window;
  const state = game.currentState;
  game.tutorialProgress.simpleMode = simple;
  state.fight({ intro: false });
  delete game.run.player.inventory.stacks.totem;
  game.run.arena.bosses.clear();
  if (best) game.run.arena.noteWin('pash', { time: best, stars: [true, false, false], by: { classId: 'katana', level: 84, date: '2026-12-30' } });
  if (stun) state.keepStun({ damage: stun });
  state.time = time;
  if (won) {
    Object.assign(state.foe, { hp: 0, alive: false });
    state.win();
    state.showResult(state.ending.result);
  } else state.onPlayerDefeated();
  window.step(after);
};

const fight = ({ time }) => {
  const { game } = window;
  const state = game.currentState;
  state.paused = false;
  state.fight({ intro: false });
  game.run.arena.noteWin('pash', { time: 84.2, stars: [true, false, false] });
  state.time = time;
  window.step(0.1);
};

export default async (page) => {
  await page.open();
  await page.evaluate(enter);
  await page.evaluate(list, {});
  await page.shot('0-dark');
  await page.evaluate(list, { time: 171.6, stars: [true, false, false], stun: 21300 });
  await page.shot('1-crescent');
  await page.evaluate(list, { time: 84.2, stars: [true, true, true], stun: 41200 });
  await page.shot('2-full');
  await page.evaluate(list, { time: 68.8, stars: [true, true, true], stun: 41200, simple: true });
  await page.shot('3-gold-simple');
  await page.evaluate(list, { empty: true });
  await page.shot('4-empty');
  await page.evaluate(list, {});
  await page.evaluate(meet);
  await page.evaluate(() => { window.game.currentState.intro?.skip(); window.step(0.2); });
  await page.evaluate(finish, { time: 83.1, best: 118.7, stun: 41200, after: 2.2 });
  await page.shot('5-best-crack');
  await page.evaluate(finish, { time: 83.1, best: 118.7, stun: 41200 });
  await page.shot('6-best');
  await page.evaluate(finish, { time: 68.8, best: 71.6, stun: 41200 });
  await page.shot('7-gold');
  await page.evaluate(finish, { time: 131.4, stun: 41200, simple: true });
  await page.shot('8-first-simple');
  await page.evaluate(finish, { time: 88.5, best: 84.2 });
  await page.shot('9-slower');
  await page.evaluate(finish, { time: 42.5, best: 84.2, stun: 9000, won: false, after: 1 });
  await page.shot('10-fell');
  await page.evaluate(fight, { time: 42.3 });
  await page.shot('11-timer');
  await page.evaluate(() => { const s = window.game.currentState; s.keepStun({ damage: 30100 }); s.noteBossHit('storm'); s.checkStars(); s.pause(); window.step(0.6); });
  await page.shot('13-pause');
  await page.evaluate(() => { window.game.currentState.pauseMenu.settingsPanel.open(); window.step(0.1); });
  await page.shot('14-pause-settings');
  await page.evaluate(() => { window.game.currentState.pauseMenu.settingsPanel.close(); });
  await page.evaluate(fight, { time: 100.1 });
  await page.shot('12-timer-wanes');
};
