import { graphics, newRun, storage } from '../../tests/helpers/headless.mjs';
import { fakeGl } from '../../tests/helpers/fakeGl.mjs';
import { CLASSES, getClass } from '../../data/classes.js';
import { ARENA_BOSSES } from '../../data/arenaBosses/index.js';
import { CONFIG } from '../../data/config.js';
import { ENEMY_TIERS } from '../../data/enemies.js';
import { DUNGEON_RANKS, DUNGEON_THEMES } from '../../data/dungeons.js';
import { TUTORIAL_LESSONS } from '../../data/tutorial.js';
import { ITEMS } from '../../data/items.js';
import { DamageSystem } from '../../systems/DamageSystem.js';
import { LevelPlanner } from '../../systems/LevelPlanner.js';
import { PhoneSizes } from '../../systems/PhoneSizes.js';
import { SceneMode } from '../../systems/SceneMode.js';
import { LoadingScreen } from '../../ui/LoadingScreen.js';
import { TouchMode } from '../../systems/TouchMode.js';
import { TouchTargets } from '../../systems/TouchTargets.js';
import { Bot, randomFrom } from './Bot.mjs';
import { DaggerWatch } from './DaggerWatch.mjs';
import { inspect, WallWatch } from './inspect.mjs';
import { YoriWatch } from './YoriWatch.mjs';

const KEY = `${CONFIG.save.slotKeyPrefix}1`;
const pick = (random, list) => list[Math.floor(random() * list.length)];
const pathOf = (random, classDef, rank) => {
  const first = pick(random, classDef.paths);
  const last = pick(random, first.finals);
  const steps = Math.floor(random() * 4);
  return [first.id, first.next.id, last.id].slice(0, rank ?? steps);
};
const chosenClass = (random) => {
  const drawn = pick(random, CLASSES);
  return process.env.HUNT_CLASS ? getClass(process.env.HUNT_CLASS) : drawn;
};

export const begin = (seed, { classId = null, rank = null } = {}) => {
  const random = randomFrom(seed * 7919 + 13);
  const drawn = chosenClass(random);
  const classDef = classId ? getClass(classId) : drawn;
  const game = newRun(classDef.id, seed);
  const { player } = game.run;
  game.run.difficulty = 1 + Math.floor(random() * 3);
  const { levelCap } = CONFIG.difficulty.levels[game.run.difficulty - 1];
  player.levelCap = levelCap;
  player.level = 1 + Math.floor(random() * levelCap);
  player.setPath(pathOf(random, classDef, rank), Math.floor(random() * 5));
  player.hp = player.maxHp;
  game.changeState('Map', { resume: true, rescale: true, player });
  game.sceneNames = new Set();
  const update = game.update.bind(game);
  game.update = () => {
    update();
    const { currentState: state } = game;
    [state.storyScene, state.ultimateScene, state.skillCast, state.rescue, state.dying?.effect].forEach((scene) => scene && game.sceneNames.add(scene.constructor.name));
    game.sceneNames.add(game.currentStateName);
    (game.run?.quests.active ?? []).forEach(({ id, stage, done }) => game.sceneNames.add(`${id} ${done ? 'done' : stage}`));
    (game.run?.quests.finished ?? []).forEach((id) => game.sceneNames.add(`${id} paid`));
  };
  const about = `${classDef.id} [${player.path}] lv${player.level} d${game.run.difficulty}`;
  return { game, random, player, about };
};

const comparable = (text) => {
  const data = JSON.parse(text);
  delete data.savedAt;
  delete data.playtime;
  data.titles?.earned?.sort();
  return data;
};

const reload = (game) => {
  if (!game.run?.player?.alive || !game.saveRun()) return null;
  const before = comparable(storage.get(KEY));
  game.exitRun(false);
  if (!game.continueRun(1)) return 'a fresh save does not load';
  game.saveRun();
  const after = comparable(storage.get(KEY));
  for (const key of ['classId', 'classPath', 'minorRank', 'level', 'levelProgress', 'inventory', 'difficulty', 'bossesDefeated', 'quests', 'titles', 'companion', 'story', 'keepsakes', 'waystone', 'discoveries', 'crystalsClaimed', 'arena']) {
    if (JSON.stringify(before[key]) !== JSON.stringify(after[key])) return `reload changes ${key}: ${JSON.stringify(before[key])?.slice(0, 160)} to ${JSON.stringify(after[key])?.slice(0, 160)}`;
  }
  return null;
};

export const play = (setup, { ticks, immortal = 0.7, reloads = 0.0004, blurs = 0.0005, bot: options, each = null }) => {
  const { game, random } = setup;
  const bot = new Bot(game, random, options);
  const walls = new WallWatch();
  const dagger = new DaggerWatch();
  const kept = random() < immortal;
  setup.bot = bot;
  for (let i = 0; i < ticks; i++) {
    setup.tick = i;
    bot.tick();
    if (random() < blurs) game.focused = !game.focused;
    if (!game.focused && random() < 0.05) game.focused = true;
    const { player } = game.currentState;
    if (player?.alive && random() < 0.004) {
      if (player.ultimate) Object.assign(player.ultimate, { charge: 1, readyAt: -Infinity });
      if (player.pathSkill) player.pathSkill.readyAt = -Infinity;
      setup.eager = 60;
    }
    if (setup.eager > 0 && setup.eager-- % 20 === 0) bot.strike();
    if (kept && game.currentState.player?.alive) game.currentState.player.hp = Math.max(game.currentState.player.hp, game.currentState.player.maxHp * 0.5);
    game.update();
    if (i % 12 === 0) game.render();
    const problem = inspect(game) ?? walls.check(game) ?? dagger.check(game) ?? each?.(i);
    if (problem) return problem;
    if (random() < reloads && !game.suspended) {
      const lost = reload(game);
      if (lost) return lost;
    }
    if (!game.run && ['Menu', 'SlotSelect', 'SaveDetail', 'ClassSelect', 'NameJourney'].includes(game.currentStateName) && random() < 0.02 && !game.continueRun(1)) return null;
    setup.played = (setup.played ?? 0) + (game.currentState.player && !game.currentState.paused && game.currentStateName !== 'Tutorial' ? 1 : 0);
  }
  return null;
};

const atLake = (state, random) => {
  const { lake } = state.lair;
  const angle = random() * Math.PI * 2;
  const reach = lake.radiusAt(angle) - 60 - random() * 200;
  Object.assign(state.player, { x: lake.x + Math.cos(angle) * reach, y: lake.y + Math.sin(angle) * reach });
};

const kiyoProblem = ({ lair, enemies, player }) => {
  const { head } = lair;
  const swimming = enemies.filter(({ swims }) => swims).length;
  if (swimming !== (head ? 2 : 0)) return `${swimming} parts of Kiyo while ${head ? 'awake' : 'asleep'}`;
  if (player.captor && player.captor !== player.domain && !head) return 'held by nobody';
  if (player.poison.doses > 3) return `${player.poison.doses} doses`;
  if (!head) return null;
  if (!head.alive || head.hp < 1) return 'Kiyo was killed';
  if (![head, ...head.body.spots].every(({ x, y }) => Number.isFinite(x) && Number.isFinite(y))) return 'Kiyo is nowhere';
  if (!lair.lake.contains(head, 200)) return `Kiyo left the lake during ${head.moveId}`;
  return null;
};

const wealth = ({ level, levelProgress, inventory, difficulty }) => Array.from({ length: level - 1 }, (_, index) => LevelPlanner.levelCost(index + 1)).reduce((sum, cost) => sum + cost, levelProgress + LevelPlanner.totalExp(inventory, difficulty));

const lostAtCap = ({ difficulty }) => Math.min(...Object.values(ITEMS).filter((item) => item.exp > 0 && item.difficulty === difficulty).map(({ exp }) => exp));

const screenProblem = (state, before, player) => {
  const { characterScreen, journal } = state;
  if (characterScreen.active && journal.active) return 'both screens are open';
  if (state.shownBook && !state.paused) return 'the world moves behind an open screen';
  if (state.shownBook && !state.shownBook.activeTab) return 'a screen without a page';
  const change = state.shownBook && before !== null ? wealth(player) - before : 0;
  if (change > 0.01 || change <= -lostAtCap(player)) return `exp changed from ${before} to ${wealth(player)} on ${state.shownBook.activeTab.definition.id}`;
  return null;
};

const mutate = (random, value, depth = 0) => {
  const odd = [null, undefined, -1, 0, 1.5, 1e12, 'x', '', '__proto__', 'constructor', [], {}, true, NaN];
  if (value && typeof value === 'object' && random() < 0.97) {
    const keys = Object.keys(value);
    if (keys.length === 0) return pick(random, odd);
    const key = pick(random, keys);
    if (depth > 0 && random() < 0.05) delete value[key];
    else value[key] = mutate(random, value[key], depth + 1);
    return value;
  }
  return pick(random, odd);
};

const belongings = ({ run }) => {
  const { totem = 0, ...bag } = run.player.inventory.stacks;
  const gifts = ARENA_BOSSES.filter((entry) => entry.reward === 'totem' && run.arena.record(entry.id).rewarded).length;
  return JSON.stringify([run.player.levelProgress, run.player.level, bag, totem - gifts, run.titles, run.quests]);
};

const arenaProblem = (game, kept) => {
  const { currentState: state, currentStateName } = game;
  const { player } = state;
  if (!player) return null;
  if ((player.spared ?? player.beyondHarm) && !(currentStateName === 'Arena' && state.foe.stun.active) && !(currentStateName === 'Arena' && !state.foe.alive)) return 'the player stays beyond harm after a stun';
  if (currentStateName !== 'Arena') return player.totem?.off || player.title?.off ? 'the arena rules stay on outside' : null;
  if (state.enemies.length > 1) return `${state.enemies.length} enemies in the arena`;
  if (state.drops.drops.length) return 'something dropped in the arena';
  if (state.map.reach(player) > state.map.floor) return 'the player left the floor';
  if (state.result && !state.paused) return 'the world moves behind the result';
  if (player.captor && player.captor !== player.domain && player.captor !== state.ultimateScene) return 'the player is held outside a scene';
  if (state.mirror.staged && state.mirror.staged !== state.ultimateScene) return 'the mirror stays staged after a scene';
  if (!state.ultimateScene && !state.cinematic && state.foe.alive && state.foe.figure?.staged) return 'the boss keeps the pose of a scene';
  if (state.map.reach(state.foe) > state.map.floor) return 'the boss left the floor';
  if (![state.camera.x, state.camera.y, state.camera.baseZoom, state.time].every(Number.isFinite)) return 'the camera or the time is not a number';
  if (state.result?.won && state.foe.alive) return 'won against a living boss';
  return kept && kept !== belongings(game) ? `the arena changed ${kept.slice(0, 200)} to ${belongings(game).slice(0, 200)}` : null;
};

const gatherCrowd = ({ game, player, random }) => {
  const state = game.currentState;
  const tiers = [...new Set(state.enemies.map(({ tierId }) => tierId))].filter((id) => ENEMY_TIERS[id]);
  for (let i = 0; i < 25; i++) {
    const enemy = state.spawner.createEnemy(pick(random, tiers), { x: player.x + (random() - 0.5) * 700, y: player.y + (random() - 0.5) * 500 });
    enemy.state = 'chasing';
    state.map.resolveCircle(enemy);
    state.enemies.push(enemy);
  }
};

const PLACES = {
  map: () => {},
  crowd: gatherCrowd,
  zen: ({ game, player }) => game.changeState('BossRoom', { player }),
  dungeon: ({ game, player, random }) => {
    const rank = pick(random, Object.keys(DUNGEON_RANKS));
    const { rooms } = DUNGEON_RANKS[rank];
    const floor = random() < 0.6 ? rooms : 0;
    const gate = { id: 1, rank, theme: pick(random, Object.keys(DUNGEON_THEMES)), x: game.currentState.map.center.x, y: game.currentState.map.center.y, seed: 5, level: player.level, progress: { floor, picks: Array(floor + 1).fill(0), cleared: false, fallen: [], looted: false, held: {}, pending: 0, offers: 0 } };
    game.run.gates.open = [gate];
    game.changeState('Dungeon', { player, gate });
  },
  arena: ({ game, player }) => {
    game.run.arena.seen = true;
    SceneMode.apply({ scenesTold: true });
    game.changeState('Map', { resume: true, rescale: true, player });
    const { currentState: state } = game;
    Object.assign(player, state.moonglass.place.edge);
    state.moonglass.standHere(player);
    state.enterArena(pick(() => 0, ARENA_BOSSES));
  },
  lake: ({ game, player }) => {
    game.run.kiyo.seen = true;
    game.changeState('Map', { resume: true, rescale: true, player });
  },
};

const freeWorld = ({ currentState: state }) => Boolean(state.player?.alive && state.enemies && !state.paused && !state.cinematic && !state.dying && !state.ultimateScene && !state.skillCast);

const openPlace = ({ game, random }) => {
  const { currentState: state } = game;
  const { player } = state;
  if (!freeWorld(game) || player.classDef.id !== 'dagger' || player.domain || !player.ultimate) return;
  const foe = state.enemies.filter((enemy) => enemy.alive && !enemy.intangible).sort((a, b) => Math.hypot(a.x - player.x, a.y - player.y) - Math.hypot(b.x - player.x, b.y - player.y))[0];
  if (!foe) return;
  if (Math.hypot(foe.x - player.x, foe.y - player.y) > 260 && !player.captor) {
    Object.assign(player, { x: foe.x + 90 + (foe.radius ?? 0), y: foe.y });
    state.map.resolveCircle(player);
  }
  Object.assign(game.input.mouse, state.camera.worldToScreen(foe));
  Object.assign(player.ultimate, { charge: 1, readyAt: -Infinity });
  player.current.set(random());
  if (random() < 0.5) player.passive?.send(game.clock, state, { force: true });
  game.input.pressed.push({ code: 'KeyQ', time: game.clock });
};

const insidePlace = ({ game, random, bot }) => {
  const { currentState: state } = game;
  const { player } = state;
  if (!freeWorld(game) || !player.domain) return;
  if (random() < 0.12) bot.press(pick(random, ['Mouse0', 'Mouse0', 'KeyE', 'KeyE', 'KeyQ']));
  if (random() < 0.03) game.input.pressed.push(...['Mouse0', 'KeyE', 'KeyQ', 'Space', 'Mouse2'].filter(() => random() < 0.5).map((code) => ({ code, time: game.clock })));
  if (random() < 0.02) player.current.set(1);
  if (random() > 0.006) return;
  const foe = pick(random, state.enemies.filter((enemy) => enemy.alive));
  pick(random, [
    () => foe && Object.assign(foe, { hp: 1 }),
    () => state.enemies.forEach((enemy) => { if (enemy !== state.boss && !enemy.fearless) enemy.hp = Math.min(enemy.hp, 1); }),
    () => foe?.applyStagger?.(game.clock, 2),
    () => foe && DamageSystem.deal(foe, player, { clock: game.clock, flat: 1e12, world: state }),
    () => { player.hp = random() < 0.4 ? 0 : 1; },
    () => { if (random() < 0.3) game.exitRun(true); },
    () => { player.setPath([...player.path], Math.floor(random() * 5)); },
    () => { game.focused = false; },
    () => { player.passive?.send(game.clock, state, { force: true }); },
    () => { const spawned = state.moonglass ? null : state.spawner?.createEnemy?.('elite', { x: player.x + 200, y: player.y }); if (!spawned) return; state.map.resolveCircle(spawned); state.enemies.push(spawned); },
  ])();
};

const breakScene = ({ game, random }) => {
  const { currentState: state } = game;
  const { ultimateScene: scene, player } = state;
  if (!scene || player?.classDef.id !== 'dagger' || random() > 0.02) return;
  pick(random, [
    () => state.pause?.(),
    () => { game.focused = false; },
    () => { Object.assign(window, { innerWidth: 300 + random() * 1800, innerHeight: 300 + random() * 900 }); game.resize(); },
    () => { if (scene.view) scene.view.picture.render = () => { throw new Error('stopped on purpose'); }; },
    () => { if (random() < 0.3) game.exitRun(true); },
    () => { player.hp = random() < 0.3 ? 0 : 1; },
    () => { state.enemies.forEach((enemy) => { if (!enemy.fearless) enemy.hp = Math.min(enemy.hp, 1); }); },
    () => SceneMode.toggle(),
    () => game.input.pressed.push({ code: 'KeyQ', time: game.clock }, { code: 'KeyE', time: game.clock }, { code: 'Mouse0', time: game.clock }),
  ])();
};

const readyScenes = (game) => {
  const { currentState: state } = game;
  if (!graphics.make() || !state.enemies || !state.map || state.cinematic || game.ultimates.isReady(state)) return;
  game.ultimates.steps(state).forEach((step) => { for (let i = 0; i < 80 && step() === LoadingScreen.WAIT; i++); });
};

const reloadPlace = (setup) => {
  const { game, random } = setup;
  const { currentStateName: name, currentState: { player } } = game;
  if (player?.classDef.id !== 'dagger' || game.suspended || !freeWorld(game) || random() > (player.domain || player.pathSkill?.chain ? 0.01 : 0.0005)) return null;
  if (game.currentState.lair?.awake) return reload(game);
  const before = DaggerWatch.note(game);
  const lost = reload(game);
  if (lost || game.currentStateName !== name) return lost;
  for (let i = 0; i < 2 && !game.currentState.player.domain; i++) game.update();
  return game.currentState.player.alive && freeWorld(game) ? DaggerWatch.compare(before, DaggerWatch.note(game)) : null;
};

const loadScenes = (state) => state.breath?.steps(state).forEach((step) => {
  for (let i = 0; i < 80 && step() === LoadingScreen.WAIT; i++);
});

const sceneActs = (game, random) => {
  const { currentState: state } = game;
  const { foe, ultimateScene: scene } = state;
  if (foe.scenesSeen && !state.cinematic && !state.paused && foe.alive && !foe.stun.active && state.player.alive && !state.dying && random() < 0.004) {
    if (random() < 0.5) Object.assign(foe, { phase: 2, robed: false });
    if (random() < 0.5) foe.scenesSeen.clear();
    else ['oneFinger', 'throughMirror'].forEach((kind) => foe.scenesSeen.add(kind));
    state.startBreath(foe);
    return;
  }
  if (!scene?.beats || random() > 0.03) return;
  pick(random, [
    () => state.pause(),
    () => { game.focused = false; },
    () => { Object.assign(window, { innerWidth: 300 + random() * 1800, innerHeight: 300 + random() * 900 }); game.resize(); },
    () => { if (scene.view) scene.view.picture.render = () => { throw new Error('stopped on purpose'); }; },
    () => { if (random() < 0.4) state.leave({ list: random() < 0.3 }); },
    () => { if (random() < 0.3) state.player.hp = 1; },
  ])();
};

export const PLANS = {
  map: (seed) => {
    const setup = begin(seed);
    return { setup, go: () => play(setup, { ticks: 3600 }) };
  },
  crowd: (seed) => {
    const setup = begin(seed);
    gatherCrowd(setup);
    return { setup, go: () => play(setup, { ticks: 1500, bot: { menus: 0.001 } }) };
  },
  boss: (seed) => {
    const setup = begin(seed);
    const { game, player } = setup;
    game.changeState('BossRoom', { player });
    return { setup, go: () => play(setup, { ticks: 4200 }) };
  },
  dungeon: (seed) => {
    const setup = begin(seed);
    const { game, player, random } = setup;
    const rank = pick(random, Object.keys(DUNGEON_RANKS));
    const theme = pick(random, Object.keys(DUNGEON_THEMES));
    const { rooms } = DUNGEON_RANKS[rank];
    const floor = random() < 0.4 ? rooms : Math.floor(random() * rooms);
    const progress = { floor, picks: Array(floor + 1).fill(0), cleared: false, fallen: [], looted: false, held: {}, pending: 0, offers: 0 };
    const gate = { id: 1, rank, theme, x: game.currentState.map.center.x, y: game.currentState.map.center.y, seed: seed % 997, level: player.level, progress };
    game.run.gates.open = [gate];
    setup.about += ` ${rank} ${theme} floor ${floor}`;
    game.changeState('Dungeon', { player, gate });
    return { setup, go: () => play(setup, { ticks: 4200, each: (i) => {
      const state = game.currentState;
      if (i % 400 === 399 && game.currentStateName === 'Dungeon' && !state.boss) state.enemies.forEach((enemy) => { enemy.hp = 0; });
      if (i % 400 === 200 && game.currentStateName === 'Dungeon' && state.doorsOpen && !state.paused && !state.cinematic && state.doors.length) Object.assign(state.player, { x: state.doors[0].x, y: state.doors[0].y });
      return null;
    } }) };
  },
  arena: (seed) => {
    const setup = begin(seed);
    const { game, player, random } = setup;
    game.run.difficulty = 3;
    Object.assign(player, { levelCap: 100, level: 1 + Math.floor(random() * 100) });
    player.hp = player.maxHp;
    game.run.arena.seen = true;
    const solid = random() < 0.4;
    graphics.make = () => (solid ? fakeGl() : null);
    SceneMode.apply({ scenesTold: true });
    game.changeState('Map', { resume: true, rescale: true, player });
    setup.about += ` arena lv${player.level}${solid ? ' 3D' : ''}`;
    let kept = null;
    return { setup, go: () => play(setup, { ticks: 4200, immortal: 0.4, bot: { menus: 0.002 }, each: (i) => {
      const state = game.currentState;
      if (game.currentStateName === 'Map' && i % 200 === 0 && state.moonglass && state.player.alive && !state.player.domain && !state.cinematic && !state.paused && !state.dying) {
        Object.assign(state.player, state.moonglass.place.edge);
        state.moonglass.standHere(state.player);
        if (random() < 0.5) state.openBossList();
        else state.enterArena(pick(random, ARENA_BOSSES));
      }
      if (game.currentStateName !== 'Arena') {
        kept = null;
        if (solid && random() < 0.002) SceneMode.toggle();
        return arenaProblem(game);
      }
      if (solid && kept === null) loadScenes(state);
      kept ??= belongings(game);
      if (random() < 0.004 && !state.cinematic && !state.paused && state.foe.alive && !state.foe.collapsed) state.foe.collapse(state);
      if (random() < 0.002 && !state.cinematic && !state.paused) state.foe.hp = 1;
      if (random() < 0.0015 && !state.cinematic && !state.paused) state.player.hp = 1;
      sceneActs(game, random);
      if (game.currentState !== state) return arenaProblem(game);
      if (state.result && random() < 0.05) {
        const next = random();
        if (next < 0.5) state.fight({ intro: false });
        else state.leave({ list: next < 0.75 });
        return null;
      }
      return arenaProblem(game, kept);
    } }) };
  },
  yori: (seed) => {
    const setup = begin(seed);
    const { game, player, random } = setup;
    game.run.difficulty = 3;
    Object.assign(player, { levelCap: 100, level: 60 + Math.floor(random() * 41) });
    player.hp = player.maxHp;
    game.run.arena.seen = true;
    const solid = random() < 0.35;
    graphics.make = () => (solid ? fakeGl() : null);
    SceneMode.apply({ scenesTold: true });
    game.changeState('Map', { resume: true, rescale: true, player });
    setup.about += ` yori lv${player.level}${solid ? ' 3D' : ''}`;
    const entry = ARENA_BOSSES.find(({ id }) => id === 'yori');
    const watch = new YoriWatch();
    const answers = pick(random, [0, 0.5, 1]);
    let kept = null;
    let scene = null;
    return { setup, go: () => play(setup, { ticks: 5400, immortal: 0.75, bot: { menus: 0.0015 }, each: (i) => {
      const state = game.currentState;
      if (game.currentStateName === 'Map' && i % 60 === 0 && state.moonglass && state.player.alive && !state.player.domain && !state.cinematic && !state.paused && !state.dying) {
        Object.assign(state.player, state.moonglass.place.edge);
        state.moonglass.standHere(state.player);
        state.enterArena(entry);
      }
      if (game.currentStateName !== 'Arena') {
        kept = null;
        return arenaProblem(game);
      }
      if (solid && kept === null) loadScenes(state);
      kept ??= belongings(game);
      const { foe } = state;
      if (state.ultimateScene?.beats && state.ultimateScene !== scene && state.ultimateScene.isSolid) game.sceneNames.add(`${state.ultimateScene.constructor.name} 3D`);
      scene = state.ultimateScene;
      const free = state.entry.id === 'yori' && !state.cinematic && !state.paused && foe.alive && state.player.alive;
      if (free) {
        if (random() < 0.003 && foe.hp > foe.leastHp + 1) foe.hp = foe.leastHp + (random() < 0.5 ? 1 : foe.maxHp * 0.01);
        if (random() < 0.003) foe.gauge.add('blade', foe.time);
        if (random() < 0.0015 && !foe.collapsed) foe.collapse(state);
        if (random() < 0.001 && foe.leastHp === 0) foe.hp = 1;
        if (random() < (foe.star ? 0.01 : 0.0006)) state.player.hp = 1;
        const coming = state.goldHitIn(state.player);
        if (coming < 0.2 && coming > 0.04 && random() < answers * 0.3) setup.bot.press('Space');
      }
      sceneActs(game, random);
      if (game.currentState !== state) return arenaProblem(game);
      if (state.result && random() < 0.08) {
        if (random() < 0.6) state.fight({ intro: false });
        else state.leave({ list: random() < 0.5 });
        return null;
      }
      return arenaProblem(game, kept) ?? (state.cinematic || state.paused ? null : watch.check(state));
    } }) };
  },
  kiyo: (seed) => {
    const setup = begin(seed);
    const { game, player, random } = setup;
    game.run.difficulty = 3;
    Object.assign(player, { levelCap: 100, level: 70 + Math.floor(random() * 30) });
    player.hp = player.maxHp;
    game.run.kiyo.seen = random() < 0.8;
    game.changeState('Map', { resume: true, rescale: true, player });
    setup.about += ` lake lv${player.level}`;
    return { setup, go: () => play(setup, { ticks: 4200, bot: { menus: 0.001 }, each: (i) => {
      const state = game.currentState;
      const { lair } = state;
      if (game.currentStateName !== 'Map' || !lair || state.cinematic) return null;
      if (lair.log.rest > 0 && random() < 0.02) lair.log.rest = 0;
      if (i % 300 === 0 && !lair.awake && state.player.alive && !state.player.domain) atLake(state, random);
      if (lair.head && random() < 0.0012) lair.head.hp = Math.max(1, lair.head.hp * 0.45);
      if (lair.head && random() < 0.0008) lair.head.hp = 1;
      return kiyoProblem(state);
    } }) };
  },
  touch: (seed) => {
    PhoneSizes.use();
    TouchMode.on = true;
    const setup = begin(seed);
    const { game, player, random } = setup;
    if (random() < 0.3) game.changeState('BossRoom', { player });
    const { touch } = game.input;
    const fingers = new Map();
    const spot = () => {
      const layout = game.touchLayout();
      const menu = layout.mode === 'menu' || layout.mode === 'map';
      const targets = menu ? TouchTargets.list.map(({ x, y, width, height }) => ({ x: x + width / 2, y: y + height / 2 })) : layout.buttons;
      if (targets.length && random() < 0.7) return { x: pick(random, targets).x, y: pick(random, targets).y };
      return random() < 0.5 ? { x: 60 + random() * 400, y: 300 + random() * 380 } : { x: random() * CONFIG.canvas.width, y: random() * CONFIG.canvas.height };
    };
    const fingersMove = (i) => {
      if (i === 0) return null;
      TouchMode.on = true;
      if (random() < 0.12 && fingers.size < 4) {
        const id = i;
        const at = spot();
        fingers.set(id, at);
        touch.start(id, at, at);
      }
      for (const [id, at] of [...fingers]) {
        if (random() < 0.1) {
          Object.assign(at, { x: at.x + (random() - 0.5) * 220, y: at.y + (random() - 0.5) * 220 });
          touch.move(id, { ...at }, { ...at });
        }
        if (random() < 0.08) {
          fingers.delete(id);
          touch.end(id);
        }
      }
      if (random() < 0.0008) touch.clear();
      return null;
    };
    return { setup, go: () => play(setup, { ticks: 3600, bot: { quiet: true }, each: fingersMove }) };
  },
  extremes: (seed) => {
    const setup = begin(seed);
    const { game, random } = setup;
    if (random() < 0.4) game.changeState('BossRoom', { player: setup.player });
    return { setup, go: () => play(setup, { ticks: 2400, immortal: 0, each: () => {
      const state = game.currentState;
      const { player } = state;
      if (!player?.alive || !state.enemies || state.paused || state.dying || state.cinematic || random() > 0.03) return null;
      const foe = pick(random, state.enemies.filter((enemy) => enemy.alive));
      const amount = pick(random, [0, 1e-9, 0.4, 1, 1e15, Number.MAX_SAFE_INTEGER]);
      const acts = [
        () => { player.hp = 1; },
        () => { player.hp = 1e-6; },
        () => { player.dashCharges = 0; },
        () => foe && Object.assign(foe, { hp: 1 }),
        () => foe && DamageSystem.deal(player, foe, { clock: game.clock, flat: amount, world: state }),
        () => foe && random() < 0.15 && DamageSystem.deal(foe, player, { clock: game.clock, flat: amount, world: state }),
        () => state.enemies.forEach((enemy) => { if (enemy !== state.boss) enemy.hp = Math.min(enemy.hp, 1); }),
        () => { if (player.ultimate) Object.assign(player.ultimate, { charge: 1, readyAt: -Infinity }); game.input.pressed.push({ code: 'KeyQ', time: game.clock }, { code: 'KeyE', time: game.clock }, { code: 'Mouse2', time: game.clock }, { code: 'Space', time: game.clock }); },
        () => foe && !player.domain && Object.assign(player, { x: foe.x, y: foe.y }),
        () => { if (player.domain) return; const wall = pick(random, state.map.obstacles.length ? state.map.obstacles : [{ x: 0, y: 0, width: 1, height: 1 }]); Object.assign(player, { x: wall.x + wall.width / 2, y: wall.y + wall.height / 2 }); },
        () => { player.path.length && player.setPath([...player.path], Math.floor(random() * 5)); },
        () => { if (random() < 0.2) player.hp = 0; },
      ];
      pick(random, acts)();
      return null;
    } }) };
  },
  saves: (seed) => {
    const setup = begin(seed);
    const { game, random } = setup;
    return { setup, go: () => {
      for (let i = 0; i < 40; i++) game.update();
      if (random() < 0.3) game.changeState('BossRoom', { player: setup.player });
      game.saveRun();
      const text = storage.get(KEY);
      for (let round = 0; round < 40; round++) {
        const data = JSON.parse(text);
        const count = 1 + Math.floor(random() * 4);
        for (let i = 0; i < count; i++) mutate(random, data);
        const broken = random() < 0.05 ? text.slice(0, Math.floor(random() * text.length)) : JSON.stringify(data);
        storage.set(KEY, broken);
        setup.save = broken;
        game.exitRun(false);
        for (const name of ['SlotSelect', 'Menu']) {
          game.changeState(name, { mode: 'load' });
          game.update();
          game.render();
        }
        if (!game.continueRun(1)) continue;
        for (let i = 0; i < 50; i++) {
          setup.tick = i;
          game.update();
          if (i % 25 === 0) game.render();
          const problem = inspect(game);
          if (problem) return problem;
        }
        if (game.run?.player?.alive && !game.saveRun()) return 'a repaired save cannot be saved';
        if (game.run) {
          if (game.currentState.openCharacterScreen && !game.currentState.cinematic) {
            const state = game.currentState;
            for (const screen of [state.characterScreen, state.journal]) {
              state.showBook(screen);
              for (let tab = 0; tab < screen.tabs.length; tab++) {
                screen.selectTab(tab);
                game.update();
                game.render();
              }
              screen.phase = 'closed';
            }
          }
        }
      }
      return null;
    } };
  },
  menus: (seed) => {
    const setup = begin(seed);
    const { game, random } = setup;
    if (random() < 0.7) game.exitRun(true);
    return { setup, go: () => {
      const bot = new Bot(game, random, { aims: 0 });
      setup.bot = bot;
      let same = 0;
      let last = '';
      for (let i = 0; i < 4000; i++) {
        setup.tick = i;
        if (i % 3 === 0) {
          bot.aim();
          bot.press(random() < 0.85 ? 'Mouse0' : pick(random, ['Escape', 'Enter', 'Space', 'ArrowRight', 'ArrowLeft', 'KeyE']));
        } else bot.letGo('Mouse0');
        if (random() < 0.05) game.input.wheel += (random() - 0.5) * 900;
        if (random() < 0.03) game.input.typed?.push(pick(random, ['a', 'Backspace', ' ', 'Z']));
        game.update();
        if (i % 6 === 0) game.render();
        const problem = inspect(game);
        if (problem) return problem;
        same = game.currentStateName === last ? same + 1 : 0;
        last = game.currentStateName;
        if (same > 1200 && ['Map', 'End', 'Tutorial'].includes(last)) game.exitRun(false);
      }
      return null;
    } };
  },
  screens: (seed) => {
    const phone = seed % 2 === 0;
    if (phone) PhoneSizes.use();
    else PhoneSizes.reset();
    TouchMode.on = phone;
    const setup = begin(seed);
    const { game, player, random } = setup;
    Object.values(ITEMS).forEach(({ id }) => { if (random() < 0.7) player.inventory.add(id, 1 + Math.floor(random() * 40)); });
    game.run.companion.found = random() < 0.7;
    if (random() < 0.5) player.level = player.levelCap - Math.floor(random() * 3);
    player.hp = player.maxHp;
    setup.about += phone ? ' phone' : ' mouse';
    const click = (point) => {
      if (!phone) {
        Object.assign(game.input.mouse, point);
        setup.bot.press('Mouse0');
        return;
      }
      game.input.touch.start(1, point, point);
      setup.lift = true;
    };
    const targets = () => {
      const { shownBook: book } = game.currentState;
      if (!book || random() < 0.35) return null;
      if (phone && TouchTargets.list.length) return TouchTargets.list.filter(({ width }) => width > 0);
      return [...book.tabs.map((_, index) => book.tabRect(index)), book.contentRect, book.contentRect, book.contentRect];
    };
    return { setup, go: () => {
      setup.bot = new Bot(game, random, { quiet: true });
      const opened = {};
      for (let i = 0; i < 2400; i++) {
        setup.tick = i;
        const state = game.currentState;
        if (setup.lift) {
          game.input.touch.end(1);
          setup.lift = false;
        } else setup.bot.letGo('Mouse0');
        if (state.player && !state.paused && !state.cinematic && random() < 0.3) setup.bot.press(random() < 0.5 ? CONFIG.characterScreen.key : CONFIG.journal.key);
        else if (random() < 0.01) setup.bot.press(pick(random, ['Escape', 'Enter', CONFIG.characterScreen.key, CONFIG.journal.key, 'Mouse2']));
        else if (random() < 0.3) {
          const list = targets();
          const area = list?.length ? pick(random, list) : { x: 0, y: 0, width: CONFIG.canvas.width, height: CONFIG.canvas.height };
          click({ x: area.x + random() * area.width, y: area.y + random() * area.height });
        }
        if (random() < 0.05) game.input.wheel += (random() - 0.5) * 600;
        const { shownBook } = state;
        const before = shownBook ? wealth(state.player) : null;
        game.update();
        if (i % 2 === 0) game.render();
        const problem = inspect(game) ?? (state === game.currentState && state.characterScreen ? screenProblem(state, before, state.player) : null);
        if (problem) return problem;
        if (shownBook) opened[shownBook.activeTab.definition.id] = 1;
        if (random() < 0.0008 && !game.suspended) {
          const lost = reload(game);
          if (lost) return lost;
        }
        if (!game.run && !game.continueRun(1)) return null;
      }
      setup.pages = opened;
      return null;
    } };
  },
  domain: (seed) => {
    const setup = begin(seed, { classId: 'dagger', rank: seed % 9 === 0 ? 2 : 3 });
    const { game, player, random } = setup;
    const drawn = pick(random, Object.keys(PLACES));
    const place = process.env.HUNT_PLACE || drawn;
    if (place === 'arena' || place === 'lake') {
      game.run.difficulty = 3;
      Object.assign(player, { levelCap: 100, level: 75 + Math.floor(random() * 26) });
      player.hp = player.maxHp;
    }
    const solid = random() < 0.4;
    graphics.make = () => (solid ? fakeGl() : null);
    PLACES[place](setup);
    setup.about += ` ${place} lv${player.level}${solid ? ' 3D' : ''}`;
    return { setup, go: () => play(setup, { ticks: 4200, immortal: 0.8, bot: { menus: 0.002 }, each: (i) => {
      const { currentState: state } = game;
      if (place === 'lake' && i % 300 === 0 && state.lair && !state.lair.awake && !state.player.domain && freeWorld(game)) atLake(state, random);
      if (place === 'zen' && i % 900 === 0 && state.boss) state.boss.hp = state.boss.maxHp * random();
      if (solid && i % 240 === 119) readyScenes(game);
      if (i % 240 === 120) openPlace(setup);
      breakScene(setup);
      insidePlace(setup);
      return reloadPlace(setup);
    } }) };
  },
  lessons: (seed) => {
    const setup = begin(seed);
    const { game, random } = setup;
    const lesson = pick(random, TUTORIAL_LESSONS);
    const classId = chosenClass(random).id;
    setup.about = `${lesson.id} ${classId}`;
    if (random() < 0.5) game.startLessonFromRun({ lessonId: lesson.id, classId: game.run.classId });
    else { game.exitRun(false); game.changeState('Tutorial', { lessonId: lesson.id, classId }); }
    return { setup, go: () => play(setup, { ticks: 3000, reloads: 0 }) };
  },
};
