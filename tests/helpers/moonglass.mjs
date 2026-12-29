import { newRun, run } from './headless.mjs';
import { ArenaRoster } from '../../systems/ArenaRoster.js';
import { StandIns } from './StandIns.mjs';

StandIns.join();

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

export const PATHS = {
  melee: ['barbarian', 'berserker', 'warbringer'],
  ranged: ['windrunner', 'tempest', 'stormlord'],
  summon: null,
  mage: null,
  katana: ['duelist', 'blademaster', 'kensei'],
  scythe: ['laughing', 'psycho', 'death'],
};

export const fullPath = (classDef) => {
  if (PATHS[classDef.id]) return PATHS[classDef.id];
  const [first] = classDef.paths;
  return [first.id, first.next.id, first.next.finals?.[0]?.id ?? first.finals[0].id];
};

export const stunned = ({ at = 110, ...options } = {}) => {
  const fight = arenaFight(options);
  const { game, state, player } = fight;
  const boss = state.foe;
  boss.dormantUntil = -Infinity;
  Object.assign(boss, state.map.center);
  Object.assign(player, { x: boss.x, y: boss.y + at });
  Object.assign(game.input.mouse, state.camera.worldToScreen(boss));
  const setup = { ...fight, boss, stun: boss.stun };
  options.prepare?.(setup);
  boss.collapse(state);
  run(game, 0.13);
  return setup;
};
