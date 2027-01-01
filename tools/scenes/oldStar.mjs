import { enter } from './pash.mjs';
import { begin, meetYori } from './yori.mjs';

const look = ({ at, phase = 1, groove = null, stun = false, time = 1 }) => {
  const state = window.game.currentState;
  state.intro?.skip();
  window.step(0.1);
  state.fight({ intro: false });
  const { foe: boss, player, map } = state;
  Object.assign(boss, { dormantUntil: Infinity, phase, x: map.center.x + at[0] * 0.75, y: map.center.y + at[1] * 0.75 - 110 });
  Object.assign(player, { x: map.center.x + at[0], y: map.center.y + at[1], guardUntil: Infinity });
  if (stun) {
    boss.dormantUntil = -Infinity;
    boss.collapse(state);
  }
  window.step(phase > 1 ? 3.5 : 0.6);
  if (groove !== null) map.visuals.carve(boss, groove);
  window.step(time);
};

const SHOTS = [
  ['middle', { at: [0, 120] }], ['top', { at: [0, -600] }], ['top-left', { at: [-430, -430] }], ['left', { at: [-610, 0] }], ['right', { at: [610, 60] }], ['bottom', { at: [80, 600] }],
  ['storm', { at: [560, 260], phase: 2 }], ['storm-top', { at: [200, -570], phase: 2 }], ['groove-hot', { at: [0, 200], phase: 2, groove: 1.2, time: 0.6 }], ['groove-cold', { at: [0, 200], phase: 2, groove: 1.2, time: 6 }], ['stun', { at: [0, 120], stun: true }],
];

const only = process.env.ONLY ? new RegExp(process.env.ONLY) : null;

export default async (page) => {
  await page.open();
  await page.evaluate(enter);
  await page.evaluate(begin);
  await page.evaluate(meetYori);
  for (const [index, [name, settings]] of SHOTS.entries()) {
    if (only && !only.test(name)) continue;
    await page.evaluate(look, settings);
    await page.shot(`${String(index + 1).padStart(2, '0')}-${name}`);
  }
};
