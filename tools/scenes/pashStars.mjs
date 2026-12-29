import { enter, meet } from './pash.mjs';

const card = ({ stars, rewarded, simple = false }) => {
  const { game } = window;
  const state = game.currentState;
  game.tutorialProgress.simpleMode = simple;
  state.bossList.close();
  game.run.arena.bosses.set('pash', { stars, time: 84.2, stun: 41200, rewarded });
  game.run.player.inventory.stacks.totem = 3;
  state.openBossList('pash');
  window.step(0.4);
};

const finish = ({ held, simple = false }) => {
  const { game } = window;
  const state = game.currentState;
  game.tutorialProgress.simpleMode = simple;
  state.fight({ intro: false });
  game.run.arena.bosses.clear();
  game.run.player.inventory.stacks.totem = held;
  if (held === 0) delete game.run.player.inventory.stacks.totem;
  state.time = 80;
  Object.assign(state.foe, { hp: 0, alive: false });
  state.win();
  state.showResult(state.ending.result);
  window.step(3);
};

const pause = ({ simple = false }) => {
  const { game } = window;
  const state = game.currentState;
  game.tutorialProgress.simpleMode = simple;
  state.fight({ intro: false });
  game.run.arena.bosses.clear();
  state.noteBreath();
  window.step(0.1);
  state.paused = true;
  window.step(0.3);
};

export default async (page) => {
  await page.open();
  await page.evaluate(enter);
  await page.shot('0-card-open');
  await page.evaluate(card, { stars: [true, true, true], rewarded: false });
  await page.shot('1-card-waits');
  await page.evaluate(card, { stars: [true, true, true], rewarded: true, simple: true });
  await page.shot('2-card-given-simple');
  await page.evaluate(meet);
  await page.evaluate(() => window.game.currentState.intro?.skip());
  await page.evaluate(() => window.step(0.2));
  await page.evaluate(pause, {});
  await page.shot('3-pause');
  await page.evaluate(finish, { held: 0 });
  await page.shot('4-result-won');
  await page.evaluate(finish, { held: 3 });
  await page.shot('5-result-full');
  await page.evaluate(finish, { held: 3, simple: true });
  await page.shot('6-result-full-simple');
};
