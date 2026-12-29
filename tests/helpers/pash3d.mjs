import { arenaFight, fullPath } from './moonglass.mjs';
import { pashFight, stand } from './pash.mjs';
import { withGl, quietly } from './solid.mjs';
import { CLASSES } from '../../data/classes.js';
import { CONFIG } from '../../data/config.js';
import { SceneMode } from '../../systems/SceneMode.js';
import { LoadingScreen } from '../../ui/LoadingScreen.js';

export const load = (steps) => steps.forEach((step) => {
  for (let i = 0; i < 80 && step() === LoadingScreen.WAIT; i++);
});

export const solidly = (action) => withGl((made) => {
  SceneMode.apply();
  try {
    return action(made);
  } finally {
    SceneMode.apply();
  }
});

export const pathOf = (id) => fullPath(CLASSES.find((entry) => entry.id === id));

export const bossFight = (id, options = {}) => arenaFight({ id, classId: 'melee', ...options });

export const staged = ({ phase = 1, seen = false, distance = 260, turn = Math.PI / 2, classId = 'melee', prepared = true, ...options } = {}) => {
  const fight = pashFight({ classId, path: pathOf(classId), ...options });
  const { boss, state, player } = fight;
  if (prepared && state.breath) load(state.breath.steps(state));
  if (phase === 2) Object.assign(boss, { phase: 2, robed: false });
  stand(fight, distance, turn);
  if (seen) ['oneFinger', 'throughMirror'].forEach((kind) => boss.scenesSeen.add(kind));
  state.look = state.wantedLook();
  state.camera.follow(state.cameraTarget(), state.map, CONFIG.mapVisuals.cameraEdgeMargin);
  player.hp = player.maxHp;
  state.updateRealtime(1 / 60);
  state.startBreath(boss);
  return { ...fight, scene: state.ultimateScene };
};

export const run3d = (fight, each = () => {}) => {
  let time = 0;
  while (fight.state.ultimateScene && time < 6) {
    fight.game.update();
    time += 1 / 60;
    each(fight.scene.time);
    fight.game.render();
  }
  return time;
};

export { quietly };
