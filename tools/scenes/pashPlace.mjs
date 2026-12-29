import { enter, meet } from './pash.mjs';

const view = ({ x, y, phase = 1, wait = 1, calm = false }) => {
  const state = window.game.currentState;
  state.intro?.skip();
  window.step(0.1);
  state.fight({ intro: false });
  const { foe: boss, player, map } = state;
  boss.dormantUntil = Infinity;
  boss.brain.restUntil = Infinity;
  Object.assign(boss, { x: map.center.x, y: map.center.y - 60, phase, robed: phase === 1 });
  Object.assign(player, { x: map.center.x + x, y: map.center.y + y, guardUntil: Infinity });
  window.step(wait);
  if (calm) {
    boss.dormantUntil = -Infinity;
    boss.collapse(state);
    window.step(1.4);
  }
};

const SPOTS = [
  ['middle', { x: 0, y: 190 }], ['top', { x: 40, y: -590 }], ['left', { x: -590, y: -40 }], ['right', { x: 590, y: 160 }], ['bottom', { x: -80, y: 600 }], ['corner', { x: -430, y: 420 }],
  ['curling', { x: 0, y: -560, phase: 2, wait: 1.6 }], ['curled', { x: 0, y: -590, phase: 2, wait: 5 }], ['stun', { x: 0, y: 190, calm: true }],
];

export default async (page) => {
  await page.open();
  await page.evaluate(enter);
  await page.evaluate(meet);
  await page.shot('0-intro');
  for (const [index, [name, options]] of SPOTS.entries()) {
    await page.evaluate(view, options);
    await page.shot(`${index + 1}-${name}`);
  }
};
