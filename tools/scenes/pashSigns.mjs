import { enter, meet } from './pash.mjs';

const sign = ({ move, wait, distance = 260, simple = false }) => {
  const { game } = window;
  const state = game.currentState;
  game.tutorialProgress.simpleMode = simple;
  state.fight({ intro: false });
  const { foe: boss, player, map } = state;
  boss.dormantUntil = -Infinity;
  boss.brain.restUntil = Infinity;
  Object.assign(boss, { x: map.center.x, y: map.center.y - 60, state: 'chasing' });
  Object.assign(player, { x: boss.x + 40, y: boss.y + distance, guardUntil: Infinity });
  window.step(1);
  boss.perform(move, 0, state);
  window.step(wait);
};

const pause = () => {
  const state = window.game.currentState;
  state.fight({ intro: false });
  window.step(0.5);
  state.pause();
  window.step(0.3);
};

export default async (page) => {
  await page.open();
  await page.evaluate(enter);
  await page.evaluate(meet);
  await page.evaluate(() => window.game.currentState.intro?.skip());
  await page.evaluate(() => window.step(0.2));
  for (const [index, options] of [{ move: 'long', wait: 0.5 }, { move: 'long', wait: 1.1, distance: 420 }, { move: 'mountain', wait: 0.7 }, { move: 'surge', wait: 1.6 }, { move: 'storm', wait: 0.7 }, { move: 'palm', wait: 0.4, distance: -200 }, { move: 'twins', wait: 0.6, distance: 500 }].entries()) {
    await page.evaluate(sign, options);
    await page.shot(`${index}-${options.move}`);
  }
  await page.evaluate(pause);
  await page.shot('8-pause');
};
