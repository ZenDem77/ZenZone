import { enter } from './pash.mjs';
import { begin, meetYori } from './yori.mjs';

const load = async () => {
  const state = window.game.currentState;
  const { LoadingScreen } = await import('/ui/LoadingScreen.js');
  window.game.timeOf = (action) => { action(); return 0; };
  for (const step of state.breath.steps(state)) while (step() === LoadingScreen.WAIT) await new Promise((done) => { setTimeout(done, 5); });
  return `${state.breath.trouble?.message ?? 'ready'} ${JSON.stringify(state.breath.picture?.level ?? null)}`;
};

const start = ({ at, second }) => {
  const state = window.game.currentState;
  state.intro?.skip();
  window.step(0.1);
  if (state.ultimateScene) state.endUltimate();
  state.fight({ intro: false });
  const { foe: boss, player, map } = state;
  Object.assign(boss, { dormantUntil: -Infinity, x: map.center.x + 60, y: map.center.y - 120, state: 'chasing' });
  if (second) Object.assign(boss, { phase: 2, starsDone: 1, cracked: true, maskSeen: 'cracked' });
  Object.assign(player, { x: map.center.x + at[0], y: map.center.y + at[1], guardUntil: Infinity });
  player.hp = player.maxHp;
  boss.brain.rest = () => Object.assign(boss.brain, { combo: null, restUntil: Infinity });
  boss.brain.rest();
  window.step(0.8);
  boss.hp = boss.maxHp * (second ? 0.25 : 0.75);
  for (let index = 0; index < 60 && !state.ultimateScene; index++) window.step(1 / 60);
};

const to = (time) => {
  const scene = window.game.currentState.ultimateScene;
  while (scene.time < time - 1e-6 && !scene.finished) window.step(1 / 60);
};

const fly = ({ ending, time }) => {
  const { game } = window;
  const state = game.currentState;
  const { foe: boss, player } = state;
  while (state.ultimateScene) window.step(1 / 60);
  if (ending === 'flight') {
    window.step(time);
    return;
  }
  player.guardUntil = ending === 'dodge' ? Infinity : -Infinity;
  for (let index = 0; index < 90 && !state.ultimateScene; index++) {
    if (ending === 'answer' && !player.defend && state.goldHitIn(player) < 0.15) game.input.pressed.push({ code: 'Space', time: game.clock });
    if (ending === 'dodge' && boss.homing) break;
    window.step(1 / 60);
  }
  window.step(time);
  return state.ultimateScene ? `${state.ultimateScene.kind} ${state.ultimateScene.isSolid ? '3D' : '2D'} ${state.breath?.trouble?.message ?? ''}` : 'fight';
};

const GATHER = (process.env.TIMES ?? '0.3,0.9,1.4,1.95,2.4,2.8,3.1,3.4,3.7,4.1,4.7,4.85,4.95').split(',').map(Number);
const ALL_ENDINGS = [['flight', 0.15], ['flight', 0.5], ['flight', 0.8], ['answer', 0.2], ['answer', 0.75], ['answer', 1], ['answer', 1.5], ['cut', 0.08], ['cut', 0.25], ['cut', 0.5], ['cut', 0.9], ['dodge', 0.3], ['dodge', 0.8]];
const ENDINGS = process.env.ENDS ? process.env.ENDS.split(',').map((one) => one.split(':')).map(([ending, time]) => [ending, Number(time)]) : ALL_ENDINGS;
const only = process.env.ONLY ? new RegExp(process.env.ONLY) : null;
const at = (process.env.AT ?? '60,220').split(',').map(Number);

export default async (page) => {
  await page.open();
  await page.evaluate(enter, process.env.CLASS, process.env.PATHS?.split(','));
  await page.evaluate(begin);
  await page.evaluate(meetYori);
  if (!process.env.FLAT) console.log('3D:', await page.evaluate(load));
  const names = GATHER.map((time) => `gather-${time.toFixed(2)}`);
  if (names.some((name) => !only || only.test(name))) {
    await page.evaluate(start, { at, second: Boolean(process.env.SECOND) });
    for (const [index, time] of GATHER.entries()) {
      await page.evaluate(to, time);
      if (!only || only.test(names[index])) await page.shot(names[index]);
    }
  }
  for (const [ending, time] of ENDINGS) {
    const name = `${ending}-${time.toFixed(2)}`;
    if (only && !only.test(name)) continue;
    await page.evaluate(start, { at, second: Boolean(process.env.SECOND) });
    console.log(name, await page.evaluate(fly, { ending, time }));
    await page.shot(name);
  }
};
