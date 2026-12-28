import { newRun, run } from './headless.mjs';
import { KIYO_LAKE } from '../../data/kiyo/lake.js';

export const lakeVisit = ({ classId = 'melee', path = [], level = 85, seen = true, seed = 1 } = {}) => {
  const game = newRun(classId, seed);
  game.run.difficulty = 3;
  const { player } = game.run;
  player.levelCap = 100;
  player.level = level;
  if (path.length) player.setPath(path, 4);
  player.hp = player.maxHp;
  game.run.companion.found = true;
  game.run.story.violet = true;
  game.run.story.tell('arrive');
  Object.assign(game.run.kiyo, { seen });
  game.changeState('Map', { resume: true, rescale: true, player });
  const state = game.currentState;
  state.enemies = [];
  state.camps.camps.forEach((camp) => { camp.status = 'opened'; });
  const lake = state.water.ponds.find(({ lair }) => lair === KIYO_LAKE.id);
  const visit = { game, state, player, lake };
  placeFromShore(visit, 300);
  return visit;
};

export const placeFromShore = ({ state, player, lake }, distance, angle = Math.PI) => {
  const reach = lake.radiusAt(angle) + distance;
  Object.assign(player, { x: lake.x + Math.cos(angle) * reach, y: lake.y + Math.sin(angle) * reach });
  state.camera.follow(player, state.map, 0);
};

export const stepIn = (visit, seconds) => {
  placeFromShore(visit, -120);
  run(visit.game, seconds);
};

export const stepOut = (visit, seconds) => {
  placeFromShore(visit, 60);
  run(visit.game, seconds);
};

export const watch = ({ state }, seconds) => {
  for (let i = 0; i < Math.round(seconds * 60); i++) {
    if (state.cinematic) state.updateCinematic(1 / 60);
    state.updateRealtime(1 / 60);
  }
};

export const wake = (visit) => {
  stepIn(visit, KIYO_LAKE.wake.attack + 0.1);
  return visit;
};
