import assert from 'node:assert/strict';
import { graphics, newRun } from './headless.mjs';
import { fakeGl } from './fakeGl.mjs';
import { CLASSES } from '../../data/classes.js';
import { ClassSystem } from '../../systems/ClassSystem.js';
import { LoadingScreen } from '../../ui/LoadingScreen.js';

const HUGE = 1e9;

export const FINALS = CLASSES.flatMap((classDef) => classDef.paths.map((branch) => ({ classDef, branch })));

export const STRIKES = FINALS.filter(({ branch }) => !branch.finals[0].ultimate.scene);

export const withGl = (action) => {
  const made = [];
  graphics.make = () => made[made.push(fakeGl()) - 1];
  try {
    return action(made);
  } finally {
    graphics.make = () => null;
  }
};

export const quietly = (action) => {
  const { warn } = console;
  console.warn = () => {};
  try {
    return action();
  } finally {
    console.warn = warn;
  }
};

export const prepare = ({ game, state }) => game.ultimates.steps(state).forEach((step) => {
  for (let i = 0; i < 50 && step() === LoadingScreen.WAIT; i++);
});

export const enemyAt = ({ state, player }, x, y, { tier = 'elite', hp = HUGE } = {}) => {
  const enemy = state.spawner.createEnemy(tier, { x: player.x + x, y: player.y + y });
  state.enemies.push(Object.assign(enemy, { maxHp: HUGE, hp, dormantUntil: Infinity, level: 80 }));
  return enemy;
};

export const arena = ({ classDef, branch }, spots = [[150, 0], [220, 40]]) => {
  const game = newRun(classDef.id);
  const state = game.currentState;
  Object.assign(state, { enemies: [], camps: null });
  state.spawner.update = () => {};
  state.grantTitles = () => {};
  const { player } = state;
  player.levelCap = 100;
  player.level = 80;
  player.setPath(ClassSystem.fullPath(branch, 3));
  player.hp = player.maxHp;
  const visit = { game, state, player };
  return { ...visit, foes: spots.map(([x, y, kind]) => enemyAt(visit, x, y, kind)) };
};

export const cast = ({ game, state, player }, angle = 0) => {
  const heard = [];
  state.sound = (name) => { heard.push(name); };
  player.aimPoint = { x: player.x + Math.cos(angle) * 200, y: player.y + Math.sin(angle) * 200 };
  player.aimAngle = angle;
  player.ultimate.resume({ charge: 1, readyAt: -Infinity });
  assert.equal(player.ultimate.use(game.clock, state), true);
  return heard;
};

export const play = ({ game, state }, watch = () => {}, draws = () => true) => {
  let frames = 0;
  for (; frames < 600 && state.ultimateScene; frames++) {
    watch(state.ultimateScene, frames);
    if (!state.ultimateScene) break;
    game.update();
    if (draws(frames)) game.render();
  }
  assert.ok(state.ultimateScene === null);
  assert.equal(game.sharpness, 1);
  return frames;
};

export const hurt = ({ foes }) => foes.map((foe) => HUGE - foe.hp);

export const left = (gl) => [...gl.fake.living].filter(([, count]) => count !== 0);
