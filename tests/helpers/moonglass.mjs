import { newRun, run } from './headless.mjs';
import { ArenaRoster } from '../../systems/ArenaRoster.js';

export const apexVisit = ({ classId = 'melee', path = [], level = 85, seen = true, seed = 1 } = {}) => {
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
  Object.assign(game.run.kiyo, { seen: true });
  if (game.run.arena) game.run.arena.seen = seen;
  game.changeState('Map', { resume: true, rescale: true, player });
  const state = game.currentState;
  state.enemies = [];
  state.spawner.update = () => {};
  state.camps.camps.forEach((camp) => { camp.status = 'opened'; });
  return { game, state, player, place: state.map.landscape.moonglass };
};

export const standAt = ({ state, player }, point) => {
  Object.assign(player, { x: point.x, y: point.y });
  state.camera.follow(player, state.map, 0);
};

export const until = (game, done, seconds = 12) => {
  for (let i = 0; i < seconds * 60 && !done(); i++) {
    const state = game.currentState;
    if (!state.paused && !state.cinematic) game.update();
    else if (state.cinematic) state.updateCinematic(1 / 60);
    state.updateRealtime(1 / 60);
  }
  return done();
};

export const arenaFight = ({ classId = 'melee', path = [], id = 'matt', hp = 0.4, level = 85, before = () => {}, intro = false } = {}) => {
  const visit = apexVisit({ classId, path, level });
  const { game, state: map, player, place } = visit;
  standAt(visit, place.edge);
  player.hp = player.maxHp * hp;
  player.dashCharges = 1;
  player.dashCooldownEndsAt = game.clock + 3;
  if (player.ultimate) player.ultimate.charge = 0.5;
  run(game, 0.05);
  before(visit);
  map.enterArena(ArenaRoster.shown().find((entry) => entry.id === id));
  until(game, () => game.currentStateName === 'Arena');
  const state = game.currentState;
  if (!intro) {
    state.intro?.skip();
    state.updateCinematic(1 / 60);
  }
  return { ...visit, map, state };
};
