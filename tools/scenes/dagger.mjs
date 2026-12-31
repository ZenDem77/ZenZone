const PATH = ['shadowbound', 'stormbound', 'umbra'];
const CROWD = [[-96, -64], [104, -36], [60, -132], [-40, 96]];
const PLACES = { grass: { difficulty: 1 }, snow: { difficulty: 3, biome: 'snow' }, dungeon: { difficulty: 1, dungeon: 'violet' } };

const SOLID = {
  nowhere: [0.2, 0.42, 0.55, 0.75, 0.9, 1.02, 1.2, 1.45, 1.66, 1.71, 1.78, 1.9, 2, 2.1, 2.24, 2.36],
  slip: [0.06, 0.18, 0.24, 0.32, 0.45, 0.56, 0.7, 0.78, 0.92, 1.03, 1.14, 1.2, 1.25, 1.34, 1.44, 1.5],
  last: [0.3, 0.6, 0.9, 1.2, 1.5, 1.68, 1.8, 2.05, 2.3, 2.5, 2.7, 2.85, 2.98, 3.1, 3.3, 3.44, 3.5, 3.62, 3.72, 3.8, 3.96, 4.05, 4.2, 4.3, 4.4, 4.6, 4.8],
};

const ACTS = {
  string: [[0, 'tap'], [0.09, null, 'rush'], [0.27, 'tap'], [0.1, null, 'left'], [0.26, 'tap'], [0.16, null, 'right'], [0.2, 'tap'], [0.16, null, 'behind']],
  backstab: [[0, 'gold'], [0.05, 'tap'], [0.12, null, 'throw'], [0.3, 'tap'], [0.12, null, 'strike']],
  reel: [[0, 'dodge'], [0.05, 'tap'], [0.12, null, 'throw'], [0.3, 'tap'], [0.12, null, 'pull'], [0.08, null, 'strike']],
  clone: [[0, 'gold'], [0.12, null, 'comes'], [0.4, null, 'cuts'], [0.5, null, 'fights'], [2.9, null, 'last'], [0.14, null, 'gone']],
  shackle: [[0, 'skill'], [0.75, null, 'locks'], [0.8, null, 'loose'], [6.7, null, 'late'], [0, 'skill'], [0.16, null, 'snap'], [0.14, null, 'after']],
  domain: [[0, 'open'], [0.16, null, 'opens'], [0.6, null, 'calm'], [0, 'tap'], [0.04, null, 'cut'], [0.2, 'skill'], [0.05, null, 'lash'], [0.2, 'tap'], [0.24, 'skill'], [0.1, null, 'gallows'], [0.3, null, 'name'], [2.9, null, 'cracks'], [1, null, 'last'], [0.75, null, 'closes']],
  rows: [[0, 'open'], [0.3, 'tap'], [0.24, 'tap'], [0.24, 'tap'], [0.24, 'skill'], [0.08, null, 'thousand'], [0.3, 'skill'], [0.24, 'skill'], [0.24, 'tap'], [0.24, 'tap'], [0.03, null, 'execution'], [0.12, null, 'after']],
  nowhere: [[0, 'charged'], [0.1, null, 'clap'], [0.18, null, 'drain'], [0.2, null, 'spread'], [0.22, null, 'chains'], [0.24, null, 'crown'], [0.05, null, 'bolt'], [0.13, null, 'eyes'], [0.14, null, 'looks'], [0.22, null, 'back'], [0.4, null, 'open']],
  last: [[0, 'open'], [1.2, 'bar', 3], [0, 'combos', Number(process.env.COMBOS ?? 4)], [0, 'ultimate'], [0.3, null, 'loose'], [0.4, null, 'stand'], [0.3, null, 'circle'], [0.12, null, 'tight'], [0.15, null, 'one'], [0.35, null, 'more'], [0.25, null, 'fast'], [0.2, null, 'last'], [0.2, null, 'close'], [0.08, null, 'coil'], [0.08, null, 'hit'], [0.1, null, 'cross'], [0.09, null, 'again'], [0.1, null, 'cracks'], [0.12, null, 'pull'], [0.05, null, 'glass'], [0.12, null, 'falls'], [0.3, null, 'behind'], [0.4, null, 'after']],
  four: [[0, 'open'], [0.3, 'tap'], ...['skill', 'tap', 'skill', 'tap', 'tap', 'tap', 'skill', 'skill', 'skill', 'tap', 'tap', 'tap', 'tap', 'tap', 'skill'].map((key) => [0.25, key]), [0.12, null, 'name'], [0.15, null, 'later']],
  carry: [[0, 'skill'], [0.9, null, 'before'], [0, 'kill'], [0.1, 'tap'], [0.25, null, 'next'], [0.5, null, 'after']],
  steps: [[0, 'bar', 3], [0, 'hold'], [0.35, null, 'one'], [0.1, null, 'calm'], [0.1, null, 'two'], [0.15, null, 'waits'], [0.05, null, 'three'], [0.05, null, 'ring'], [0.1, null, 'grows'], [0.15, null, 'wide'], [0.4, null, 'after']],
  echo: [[0, 'gold'], [0.6, 'bar', 3], [0, 'hold'], [0.8, 'release'], [0.35, null, 'black'], [0.15, null, 'beat'], [0.2, null, 'eyes'], [0.1, null, 'stare'], [0.1, null, 'dash'], [0.05, null, 'a'], [0.05, null, 'b'], [0.05, null, 'c'], [0.2, null, 'after']],
  slip: [[0, 'slip', 'red'], [0.1, null, 'still'], [0.1, null, 'cuts'], [0.1, null, 'smoke'], [0.25, null, 'chain'], [0.15, null, 'wraps'], [0.12, null, 'behind'], [0.15, null, 'crawls'], [0.13, null, 'silence'], [0.1, null, 'breaks'], [0.1, null, 'after'], [0.3, null, 'back']],
  spark: [[0, 'bar', 1], [0, 'hold'], [0.4, null, 'charge'], [0, 'release'], [0.15, null, 'strike']],
  surge: [[0, 'bar', 2], [0, 'hold'], [0.6, null, 'charge'], [0, 'release'], [0.13, null, 'one'], [0.1, null, 'two'], [0.12, null, 'three']],
  black: [[0, 'bar', 3], [0, 'hold'], [0.8, null, 'charge'], [0, 'release'], [0.17, null, 'eyes'], [0.19, null, 'strike'], [0.12, null, 'after']],
};

const enter = ({ path, place, crowd, distance }) => {
  const { game } = window;
  game.startRun('dagger', 1, 'Test');
  if (game.run.guide) game.run.guide.skipped = true;
  game.guide.reset();
  game.currentState.closeGuide?.();
  const { player } = game.run;
  Object.assign(player, { levelCap: 100, level: 80 });
  player.setPath(path, 4);
  player.hp = player.maxHp;
  if (place.difficulty > 1) {
    game.run.difficulty = place.difficulty;
    game.changeState('Map', { resume: true, rescale: true, player });
  }
  const { spawner } = game.currentState;
  if (place.dungeon) game.changeState('Dungeon', { player, gate: { id: 1, rank: 'B', theme: place.dungeon, x: player.x, y: player.y, seed: 4, level: 80, progress: { floor: 0, picks: [0], cleared: false, fallen: [], looted: false, held: {}, pending: 0, offers: 0 } } });
  const state = game.currentState;
  Object.assign(state, { grantTitles: () => {}, camps: null });
  spawner.update = () => {};
  state.enemies = [];
  const { map, water } = state;
  const isFree = (x, y) => map.biomeAt({ x, y })?.id === place.biome && !map.sanctuaries.some((zone) => x > zone.x - 500 && y > zone.y - 500 && x < zone.x + zone.width + 500 && y < zone.y + zone.height + 500) && !map.blocksEntity({ x, y, radius: 330 }) && !water.inWater({ x, y, radius: 330 });
  for (let tries = 0; place.biome && tries < 4000; tries++) {
    const [x, y] = [600 + (tries % 50) * 60, 600 + Math.floor(tries / 50) * 60];
    if (!isFree(x, y)) continue;
    Object.assign(player, { x, y });
    break;
  }
  if (state.updatePick) state.updatePick = () => {};
  const spots = [[0, -distance], ...(crowd ? crowd.map(([x, y]) => [x, y - distance]) : [])];
  state.enemies = spots.map(([x, y]) => Object.assign(spawner.createEnemy('elite', { x: player.x + x, y: player.y + y }), { maxHp: 1e7, hp: 1e7, level: 80, state: 'chasing', update() {}, recoil() {} }));
  const attack = ['Mouse0', 'TouchAttack'];
  const press = (code) => game.input.pressed.push({ code, time: game.clock });
  window.acts = {
    tap() {
      attack.forEach(press);
      attack.forEach((code) => game.input.keysDown.add(code));
      window.step(1 / 60);
      attack.forEach((code) => game.input.keysDown.delete(code));
    },
    hold() {
      attack.forEach(press);
      attack.forEach((code) => game.input.keysDown.add(code));
    },
    release: () => attack.forEach((code) => game.input.keysDown.delete(code)),
    skill: () => press('KeyE'),
    ultimate: () => press('KeyQ'),
    charged() {
      Object.assign(player.ultimate, { charge: 1, readyAt: -Infinity });
      press('KeyQ');
    },
    open() {
      window.acts.charged();
      window.step(1 / 60);
      while (state.ultimateScene) window.step(1 / 60);
    },
    slip(type) {
      Object.assign(state.enemies[0], { attackType: type, attackStyle: 'slash' });
      state.enemies[0].beginWindup();
      press('KeyE');
      window.step(1 / 60);
    },
    kill() {
      state.enemies[0].hp = 1;
    },
    bar: (links) => player.current.set(links / 3),
    combos: (finished) => { player.cuts.row.finished = finished; },
    gold() {
      press('Space');
      window.step(1 / 60);
      player.tryDefend(state.enemies[0], game.clock, state);
    },
    dodge: () => player.onDashAvoid('red', game.clock, state),
  };
  Object.assign(game.input.mouse, state.camera.worldToScreen(state.enemies[0]));
  window.step(1);
};

const act = ([wait, name, value]) => {
  for (let left = wait; left > 1e-9; left -= 0.05) window.step(Math.min(0.05, left));
  if (name) window.acts[name](value);
};

const load = async (level) => {
  const { game } = window;
  const { LoadingScreen } = await import('/ui/LoadingScreen.js');
  game.timeOf = (action) => { action(); return 0; };
  for (const step of game.ultimates.steps(game.currentState)) while (step() === LoadingScreen.WAIT) await new Promise((done) => { setTimeout(done, 5); });
  const { picture, trouble } = game.ultimates;
  if (picture && level !== '') picture.tune(picture.constructor.levels[Number(level)]);
  return trouble ? `2D: ${trouble.message}` : `3D: ${JSON.stringify(picture?.level)}`;
};

const film = async (page, name, prefix, times, combos) => {
  await page.evaluate(([opened, slips, finished]) => {
    if (opened) window.acts.open();
    window.step(1.1);
    if (slips) {
      window.acts.slip('gold');
      return;
    }
    if (opened) window.acts.bar(3);
    if (opened) window.acts.combos(finished);
    window.acts[opened ? 'ultimate' : 'charged']();
    window.step(1 / 60);
  }, [name === 'last', name === 'slip', combos]);
  let now = 1 / 60;
  for (const at of times) {
    await page.evaluate((time) => window.step(time), at - now);
    now = at;
    await page.shot(`${prefix}-${name}3d-${at.toFixed(2)}`);
  }
};

export default async (page) => {
  const { PLACE = 'grass', ACT = Object.keys(ACTS).join(','), STEPS = '3', FAR = '150', MANY = '', SOLID: only = '', LEVEL = '', BEATS = '', COMBOS = '4' } = process.env;
  for (const name of only ? only.split(',') : ACT.split(',')) {
    await page.open();
    await page.evaluate(enter, { path: PATH.slice(0, Number(STEPS)), place: PLACES[PLACE], crowd: MANY ? CROWD : null, distance: Number(FAR) });
    const prefix = `dagger-${PLACE}${MANY ? '-five' : ''}${LEVEL}`;
    if (only) {
      console.log(await page.evaluate(load, LEVEL));
      await film(page, name, prefix, BEATS ? BEATS.split(',').map(Number) : SOLID[name], Number(COMBOS));
      continue;
    }
    for (const [wait, action, value] of ACTS[name]) {
      await page.evaluate(act, [wait, action, value]);
      if (action === null) await page.shot(`${prefix}-${name}-${value}`);
    }
  }
};
