import { graphics, loseGraphics, storage } from '../../tests/helpers/headless.mjs';
import { fakeGl } from '../../tests/helpers/fakeGl.mjs';
import { layWeaponDown, reachMercy, readyForEnding } from '../../tests/helpers/adventure.mjs';
import { WorldPortal } from '../../effects/WorldPortal.js';
import { CLASS_CRYSTAL, ITEMS } from '../../data/items.js';
import { DOOR, LIGHTS, PRACTICE, RACE } from '../../data/memories.js';
import { FIRE_SPOTS } from '../../data/friends.js';
import { DUNGEON_ROOM } from '../../data/dungeons.js';
import { QUESTS, QUEST_RULES } from '../../data/quests.js';
import { FRIENDS } from '../../data/song.js';
import { USABLE_ITEMS, WAYSTONE } from '../../data/usableItems.js';
import { DamageSystem } from '../../systems/DamageSystem.js';
import { ClassSystem } from '../../systems/ClassSystem.js';
import { ItemUseSystem } from '../../systems/ItemUseSystem.js';
import { PhoneSizes } from '../../systems/PhoneSizes.js';
import { TouchMode } from '../../systems/TouchMode.js';
import { inspect } from './inspect.mjs';
import { begin, play } from './plans.mjs';

const pick = (random, list) => list[Math.floor(random() * list.length)];
const free = ({ currentState: state }) => Boolean(state.player?.alive && state.enemies && !state.paused && !state.cinematic && !state.dying && !state.ultimateScene && !state.skillCast);
const tap = (game, code) => game.input.pressed.push({ code, time: game.clock });
const steer = (input, dx, dy) => {
  ['KeyA', 'KeyD', 'KeyW', 'KeyS'].forEach((key) => input.keysDown.delete(key));
  if (Math.abs(dx) > 8) input.keysDown.add(dx > 0 ? 'KeyD' : 'KeyA');
  if (Math.abs(dy) > 8) input.keysDown.add(dy > 0 ? 'KeyS' : 'KeyW');
};

const resize = (game, random) => {
  const small = random() < 0.2;
  Object.assign(window, { innerWidth: small ? Math.floor(random() * 3) : 200 + random() * 2600, innerHeight: small ? Math.floor(random() * 3) : 150 + random() * 1500 });
  game.resize();
};

const onApex = (setup) => {
  const { game, player, random } = setup;
  game.run.difficulty = 3;
  Object.assign(player, { levelCap: 100, level: 70 + Math.floor(random() * 31) });
  player.hp = player.maxHp;
  game.changeState('Map', { resume: true, rescale: true, player });
};

const SOLVERS = {
  matt: (play, { input }) => {
    const goal = play.bag ?? { x: RACE.tree.x - 100, y: 420 };
    steer(input, goal.x - play.hero.x, goal.y - play.hero.y);
  },
  qyrie: (play, game) => { if (play.phase === 'swings' && !play.answered && Math.abs(play.phaseAge - PRACTICE.close) < 0.05) tap(game, 'Space'); },
  terence: (play, game) => {
    const lost = Object.values(play.friends).find((friend) => !play.found.includes(friend)) ?? LIGHTS.fire;
    steer(game.input, lost.x - play.hero.x, lost.y - play.hero.y);
    if (play.phase === 'seat') tap(game, 'KeyF');
  },
  frank: () => {},
  door: (play, game) => {
    steer(game.input, play.phase === 'choice' && play.tries < DOOR.backTries ? -100 : 100, 0);
    if (play.phase === 'choice' && play.tries >= DOOR.backTries && play.canLeave) tap(game, 'KeyF');
  },
  night: (play, game) => {
    const guest = play.guests.find(({ heard }) => !heard);
    if (guest && !play.box) steer(game.input, guest.x - play.hero.x, guest.y + 60 - play.hero.y);
    if (play.box || (guest && Math.hypot(guest.x - play.hero.x, guest.y + 60 - play.hero.y) < 14)) tap(game, 'KeyF');
  },
};

const memories = (seed) => {
  const phone = seed % 2 === 0;
  if (phone) PhoneSizes.use();
  else PhoneSizes.reset();
  TouchMode.on = phone;
  const setup = begin(seed);
  onApex(setup);
  const { game, random } = setup;
  game.run.companion.found = random() < 0.7;
  if (random() < 0.5) game.run.quests.helped = ['tobin', 'zahra', 'hroald', 'noor', 'ebba', 'ysolde'].filter(() => random() < 0.5);
  setup.about += phone ? ' phone' : ' mouse';
  return { setup, go: () => {
    for (const id of Object.keys(SOLVERS).sort(() => random() - 0.5)) {
      const home = game.currentState;
      const replay = random() < 0.3;
      let closed = 0;
      game.openMemory(id, replay ? {} : { onClose: () => { closed++; } });
      const chaos = random() * 1500;
      for (let i = 0; i < chaos && game.currentStateName === 'Memory'; i++) {
        setup.tick = i;
        const { input } = game;
        if (random() < 0.08) {
          const key = pick(random, ['KeyW', 'KeyA', 'KeyS', 'KeyD']);
          if (input.keysDown.has(key)) input.keysDown.delete(key);
          else input.keysDown.add(key);
        }
        if (random() < 0.12) tap(game, pick(random, ['KeyF', 'KeyF', 'Space', 'Mouse0', 'Enter', 'Escape', 'KeyC', 'KeyB', 'KeyM', 'KeyQ', 'KeyE', 'Mouse2']));
        if (random() < 0.004) game.focused = !game.focused;
        if (random() < 0.01) resize(game, random);
        if (random() < 0.01) game.saveRun();
        game.update();
        if (i % 7 === 0) game.render();
        const { playing } = game.currentState;
        if (game.currentStateName === 'Memory' && ![playing.hero.x, playing.hero.y, playing.camera.x, playing.camera.y].every(Number.isFinite)) return `${id}: a place is not a number`;
      }
      game.focused = true;
      Object.assign(window, { innerWidth: 1280, innerHeight: 720 });
      game.resize();
      game.input.keysDown.clear();
      for (let i = 0; i < 9000 && game.currentStateName === 'Memory'; i++) {
        setup.tick = i;
        if (game.currentState.paused) tap(game, 'Escape');
        else SOLVERS[id](game.currentState.playing, game);
        game.update();
        if (i % 20 === 0) game.render();
      }
      game.input.keysDown.clear();
      if (game.currentStateName === 'Memory') return `${id}: cannot be finished anymore, in ${game.currentState.playing.phase}`;
      if (game.currentState !== home || game.suspended) return `${id}: did not come back`;
      if (!replay && closed !== 1) return `${id}: closed ${closed} times`;
      for (let i = 0; i < 20; i++) game.update();
      const problem = inspect(game);
      if (problem) return problem;
      if (random() < 0.3) {
        game.saveRun();
        if (!game.continueRun(1)) return 'the save does not load after a memory';
      }
    }
    return null;
  } };
};

const questProblem = ({ run, currentState: state }) => {
  if (!run || !state.quests) return null;
  const { quests } = run;
  if (quests.active.length > QUEST_RULES.maxActive) return `${quests.active.length} quests at once`;
  if (new Set(quests.active.map(({ id }) => id)).size !== quests.active.length) return 'the same quest twice';
  if (quests.active.length && !quests.find(quests.tracked)) return `tracks ${quests.tracked}`;
  if (new Set(quests.finished).size !== quests.finished.length) return `a story quest finished twice: ${quests.finished}`;
  const lost = quests.active.find(({ site }) => site && !(Number.isFinite(site.x) && Number.isFinite(site.y) && site.x > 0 && site.y > 0 && site.x < state.map.width && site.y < state.map.height));
  return lost ? `the site of ${lost.id} is off the map` : null;
};

const questActs = ({ game, random }) => {
  const { currentState: state } = game;
  if (state.talk?.active && random() < 0.05) tap(game, 'KeyF');
  if (state.storyScene && random() < 0.05) tap(game, 'KeyF');
  if (!free(game) || !state.quests || state.player.domain || random() > 0.05) return;
  const { quests } = game.run;
  const { player } = state;
  const active = quests.active.length ? pick(random, quests.active) : null;
  const goTo = (at) => { if (at) { Object.assign(player, { x: at.x + 40, y: at.y + 40 }); state.map.resolveCircle(player); } };
  pick(random, [
    () => { goTo(pick(random, state.settlements.residents)); tap(game, 'KeyF'); },
    () => { goTo(pick(random, state.settlements.residents)); tap(game, 'KeyF'); },
    () => { goTo(active && state.quests.target(active, state)); },
    () => { goTo(active && state.quests.target(active, state)); tap(game, 'KeyF'); },
    () => { if (active?.site) goTo(active.site); state.enemies.forEach((enemy) => { if (enemy.quest) enemy.hp = 0; }); },
    () => { state.enemies.forEach((enemy) => { if (enemy.quest && enemy.alive) enemy.hp = Math.min(enemy.hp, 1); }); },
    () => { if (active && random() < 0.3) quests.abandon(active.id); },
    () => { const resident = active && state.quests.giver(active, state); if (!resident) return; if (random() < 0.4) active.done = true; goTo(resident); tap(game, 'KeyF'); },
    () => { quests.rests = {}; },
    () => { const id = pick(random, Object.keys(QUESTS)); if (!quests.isFull && quests.isOffered(id)) state.quests.accept(id, state.quests.giver({ id }, state), state); },
    () => { Object.keys(quests.trust).forEach((place) => { quests.trust[place] += 2; }); },
    () => { goTo({ x: random() * state.map.width, y: random() * state.map.height }); },
    () => { if (active) quests.tracked = active.id; tap(game, 'KeyM'); },
    () => { const gate = pick(random, [...game.run.gates.open, state.entrance]); if (random() < 0.3) goTo(gate); },
    () => { if (state.spots.list.length) goTo(pick(random, state.spots.list)); tap(game, 'KeyF'); },
    () => { goTo(FIRE_SPOTS[pick(random, FRIENDS)]); tap(game, 'KeyF'); },
  ])();
};

const finishMemory = ({ game, random }) => {
  if (game.currentStateName === 'Memory' && random() < 0.01) game.currentState.playing.end();
  if (game.currentStateName === 'Ending' && random() < 0.01) game.currentState.leave();
};

const quests = (seed) => {
  const setup = begin(seed);
  onApex(setup);
  const { game, random } = setup;
  const chapters = ['pages', 'witness', 'keybearer', 'campfires', 'echoes'];
  const done = Math.floor(random() * 6);
  game.run.quests.finished = chapters.slice(0, done);
  if (done > 3) game.run.story.fires = [...FRIENDS];
  if (done > 4) Object.assign(game.run.story, { echoes: [...FRIENDS], door: random() < 0.5 });
  game.run.companion.found = random() < 0.8;
  setup.about += ` story ${done}`;
  return { setup, go: () => play(setup, { ticks: 4200, reloads: 0.001, bot: { menus: 0.002 }, each: () => {
    questActs(setup);
    finishMemory(setup);
    return questProblem(game);
  } }) };
};

const items = (seed) => {
  const setup = begin(seed);
  const { game, player, random } = setup;
  if (random() < 0.7) onApex(setup);
  USABLE_ITEMS.forEach(({ id, stackLimit }) => player.inventory.add(id, stackLimit));
  return { setup, go: () => play(setup, { ticks: 4200, reloads: 0.0015, bot: { menus: 0.002 }, each: () => {
    const { currentState: state } = game;
    if (!state.player || !game.run) return null;
    if (game.currentStateName === 'Map' && free(game)) {
      if (random() < 0.02) {
        const item = pick(random, USABLE_ITEMS);
        const before = state.player.inventory.count(item.id);
        const used = ItemUseSystem.use(item, state);
        const after = state.player.inventory.count(item.id);
        if (after !== before - (used ? 1 : 0)) return `${item.id}: ${before} became ${after}, used ${used}`;
      }
      if (random() < 0.004) state.enemies.forEach((enemy) => { if (CALM.has(enemy.state) === false) enemy.state = 'returning'; });
      if (random() < 0.004 && !state.player.domain) {
        const { x, y } = pick(random, [state.entrance, ...state.landmarks.waypoints, ...game.run.gates.open, ...(state.landmarks.camps ?? []), ...(state.settlements?.settlements.map(({ mark }) => mark) ?? []), ...(state.lair ? [state.lair.lake] : [])]);
        Object.assign(state.player, { x, y: y + 90 });
        state.map.resolveCircle(state.player);
      }
      const travel = state.waystone ? WAYSTONE : state.landmarks.waypoints[0];
      if (travel && !state.player.domain && random() < 0.003) state.travelTo(travel.id);
    }
    if (random() < 0.01) USABLE_ITEMS.forEach(({ id }) => { if (state.player.inventory.count(id) === 0) state.player.inventory.add(id, 1); });
    const extra = game.run.gates.open.filter((gate) => gate.extra).length;
    if (extra > 1) return `${extra} key gates`;
    const over = USABLE_ITEMS.find(({ id, stackLimit }) => state.player.inventory.count(id) > stackLimit);
    return over ? `${state.player.inventory.count(over.id)} of ${over.id}` : null;
  } }) };
};
const CALM = new Set(['idle', 'returning']);

const upgrades = (seed) => {
  const setup = begin(seed, { rank: 0 });
  const { game, random } = setup;
  onApex(setup);
  Object.values(ITEMS).filter(({ stackLimit }) => stackLimit !== 0).forEach(({ id }) => game.run.player.inventory.add(id, 20));
  const room = random();
  if (room < 0.3) game.changeState('BossRoom', { player: setup.player });
  return { setup, go: () => play(setup, { ticks: 3600, reloads: 0.001, bot: { menus: 0.004 }, each: () => {
    const { currentState: state } = game;
    const { player } = state;
    if (!game.run?.player || !player?.alive || !state.enemies || random() > 0.02) return null;
    const { classDef } = player;
    if (random() < 0.3) game.run.player.inventory.add(CLASS_CRYSTAL.id, 3);
    if (!state.cinematic && !state.dying && (state.shownBook || free(game))) {
      if (random() < 0.6) {
        const [option] = ClassSystem.options(player).sort(() => random() - 0.5);
        if (option) ClassSystem.upgrade(player, option.id ?? option, state, game.clock);
      } else ClassSystem.upgradeMinor(player, state, game.clock);
    }
    const clean = ClassSystem.cleanPath(classDef, player.path);
    if (JSON.stringify(clean) !== JSON.stringify(player.path)) return `path ${player.path} should be ${clean}`;
    if (player.level > player.levelCap) return `level ${player.level} over ${player.levelCap}`;
    const { ultimate, hp, maxHp } = player;
    return hp > maxHp + 0.01 || (ultimate && !Number.isFinite(ultimate.charge)) ? `hp ${hp} of ${maxHp}` : null;
  } }) };
};

const echoes = (seed) => {
  const setup = begin(seed);
  onApex(setup);
  const { game, player, random } = setup;
  game.run.quests.finished = ['pages', 'witness', 'keybearer', 'campfires'];
  game.run.story.fires = [...FRIENDS];
  game.run.companion.found = random() < 0.8;
  const map = game.currentState;
  map.quests.accept('echoes', map.quests.giver({ id: 'echoes' }, map), map);
  const enter = () => {
    const { story } = game.run.gates;
    if (game.currentStateName === 'Map' && free(game) && story) game.changeState('Dungeon', { player: game.run.player, gate: story });
  };
  enter();
  return { setup, go: () => play(setup, { ticks: 9000, immortal: 1, reloads: 0.0008, bot: { menus: 0.001 }, each: (i) => {
    const { currentState: state } = game;
    if (game.currentStateName === 'Map' && i % 200 === 0) enter();
    if (game.currentStateName === 'Memory' && i % 300 === 0) game.currentState.playing.end();
    if (game.currentStateName !== 'Dungeon' || state.paused || state.cinematic || state.dying) return null;
    if (i % 200 === 199) state.enemies.forEach((enemy) => { enemy.hp = 0; });
    if (i % 200 === 100 && state.doorsOpen && state.doors.length) Object.assign(state.player, { x: pick(random, state.doors).x, y: state.doors[0].y });
    if (state.beaten && i % 100 === 0) Object.assign(state.player, DUNGEON_ROOM.exit);
    if (new Set(game.run.story.echoes).size !== game.run.story.echoes.length) return 'an echo twice';
    return null;
  } }) };
};

const poke = ({ game, random }) => {
  if (random() < 0.02) tap(game, pick(random, ['Escape', 'Escape', 'Enter', 'Space', 'KeyF', 'Mouse0', 'Mouse2', 'KeyC', 'KeyB', 'KeyM', 'KeyQ', 'KeyE']));
  if (random() < 0.01) Object.assign(game.input.mouse, { x: random() * 1280, y: random() * 720 });
  if (random() < 0.002) game.focused = !game.focused;
  if (!game.focused && random() < 0.05) game.focused = true;
  if (random() < 0.003) resize(game, random);
  if (random() < 0.003 && game.run) game.saveRun();
};

const trip = (seed) => {
  const solid = seed % 3 === 0;
  graphics.make = () => (solid ? fakeGl() : null);
  const setup = begin(seed);
  const { game, player, random } = setup;
  const world = 1 + (seed % 3);
  game.run.difficulty = world;
  Object.assign(player, { levelCap: 100, level: 60 + Math.floor(random() * 40) });
  player.levelCap = game.run.settings.levelCap;
  player.level = Math.min(player.level, player.levelCap);
  player.hp = player.maxHp;
  game.run.companion.found = random() < 0.8;
  const last = world === 3 && random() < 0.7;
  if (last) readyForEnding(game, { named: random() < 0.8 });
  setup.about += ` world ${world}${last ? ' last fight' : ''}${solid ? ' 3D' : ''}`;
  return { setup, go: () => {
    const from = game.run.difficulty;
    const crystals = player.inventory.count(CLASS_CRYSTAL.id);
    game.changeState('BossRoom', { player });
    const lastFight = last && game.currentState.boss.leastHp > 0;
    if (lastFight) {
      reachMercy(setup);
      if (random() < 0.8) layWeaponDown(setup);
    } else {
      const state = game.currentState;
      state.intro.finish(false);
      for (let i = 0; i < 30; i++) game.update();
      if (state.boss.ultimate) state.boss.ultimate.used = true;
      state.boss.hp = 1;
    }
    let left = false;
    const chaos = random() * 5000;
    for (let i = 0; i < chaos + 11000; i++) {
      setup.tick = i;
      const calm = i > chaos;
      const state = game.currentState;
      const name = game.currentStateName;
      if (name === 'BossRoom' && state.boss.alive && !lastFight && free(game)) {
        if (state.boss.phase === 2 || !state.boss.styled) state.boss.hp = Math.min(state.boss.hp, 1);
        player.guard?.(game.clock, 1);
        if (i % 60 === 0) DamageSystem.deal(null, state.boss, { clock: game.clock, flat: 1e9, world: state });
      }
      if (name === 'BossRoom' && !state.boss.alive && free(game)) Object.assign(state.player, WorldPortal.spot(state.room));
      if (state.mercy && !state.mercy.laying && !state.paused && random() < 0.01) tap(game, 'KeyF');
      if (calm) {
        if (i === Math.ceil(chaos)) {
          Object.assign(window, { innerWidth: 1280, innerHeight: 720 });
          game.resize();
          game.input.keysDown.clear();
        }
        game.focused = true;
        if (state.paused && i % 40 === 0) tap(game, 'Escape');
        if (name === 'End' || (name === 'Map' && free(game))) break;
        if (name === 'Tutorial' || name === 'TutorialHub' || name === 'Yard' || name === 'Ending' || name === 'Memory') left = true;
      } else poke(setup);
      game.update();
      if (i % 10 === 0) game.render();
      const problem = inspect(game);
      if (problem) return problem;
      if (!game.run) {
        left = true;
        if (!game.continueRun(1)) return 'the save is gone after the fight';
        if (!(game.run.difficulty >= from)) return `the world went back from ${from} to ${game.run.difficulty}`;
      }
    }
    if (!left && !['End', 'Map'].includes(game.currentStateName)) {
      const { boss, mercy, ending, paused, dying, cinematic } = game.currentState;
      return `stuck in ${game.currentStateName}: boss alive ${boss?.alive}, mercy ${Boolean(mercy)}, ending ${Boolean(ending)}, paused ${paused}, dying ${Boolean(dying)}, cinematic ${cinematic}`;
    }
    if (left) return null;
    if (game.run.difficulty > 3 || game.run.difficulty - from > 1) return `world ${from} became ${game.run.difficulty}`;
    if (game.run.player && game.run.player.inventory.count(CLASS_CRYSTAL.id) > crystals + 3) return 'too many class crystals';
    return null;
  } };
};

const glitches = (seed) => {
  graphics.canvases = [];
  const setup = begin(seed);
  const { game, random } = setup;
  if (random() < 0.4) game.changeState('BossRoom', { player: setup.player });
  const write = globalThis.localStorage.setItem;
  const working = storage;
  const acts = [
    () => { resize(game, random); },
    () => { loseGraphics(game.canvas); },
    () => { globalThis.localStorage.setItem = () => { throw new Error('QuotaExceededError'); }; },
    () => { globalThis.localStorage.setItem = write; },
    () => { game.lastFrameTime = 0; game.running = true; game.frame(pick(random, [0, 1, 1e7, -5000, 16, 3.6e6])); },
    () => { for (let i = 0; i < 30; i++) tap(game, pick(random, ['Escape', 'KeyC', 'KeyB', 'KeyM', 'Enter', 'Space', 'KeyQ', 'KeyE', 'KeyF', 'Mouse0', 'Mouse2'])); },
    () => { ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'KeyQ', 'KeyE', 'KeyF'].forEach((key) => { game.input.keysDown.add(key); tap(game, key); }); },
    () => { game.input.keysDown.clear(); },
    () => { Object.assign(game.input.mouse, { x: pick(random, [-1e6, 1e6, 0, 640]), y: pick(random, [-1e6, 1e6, 0, 360]) }); },
    () => { const { player, camera } = game.currentState; if (player && camera) Object.assign(game.input.mouse, camera.worldToScreen(player)); },
    () => { TouchMode.on = !TouchMode.on; },
    () => { game.input.wheel += pick(random, [1e9, -1e9, 1]); },
    () => { if (random() < 0.2 && game.run) game.exitRun(random() < 0.5); },
    () => { if (random() < 0.3) game.recoverPicture?.(); },
    () => { if (free(game) && random() < 0.4) { game.openMemory(pick(random, Object.keys(SOLVERS))); } },
    () => { if (game.currentStateName === 'Memory') game.closeMemory(); },
    () => { if (!game.suspended && ['Menu'].includes(game.currentStateName)) game.changeState('PatchNotes'); },
  ];
  return { setup, go: () => {
    try {
      return play(setup, { ticks: 3600, reloads: 0, bot: { menus: 0.006 }, each: () => {
        if (random() < 0.03) pick(random, acts)();
        return working.size > 60 ? `${working.size} saved entries` : null;
      } });
    } finally {
      globalThis.localStorage.setItem = write;
    }
  } };
};

export const ODD_PLANS = { memories, quests, echoes, items, upgrades, trip, glitches };
