import { openBrowser, wait } from './browser.mjs';

const seconds = Number(process.argv[2] ?? 45);
const kinds = (process.argv[3] ?? 'fight,travel,menus,kiyo').split(',');
const cycle = async (page, kind, seed) => page.evaluate(async (what, round) => {
  const { CLASSES } = await import('/data/classes.js');
  const { GateBoard } = await import('/world/GateBoard.js');
  const { game } = window;
  const run = (time) => { for (let i = 0; i < time * 60; i++) game.update(); game.render(); };
  const [part, only] = what.split(':');
  const turn = only === undefined ? round : Number(only);
  const classDef = CLASSES[turn % CLASSES.length];
  const first = classDef.paths[turn % classDef.paths.length];
  const start = () => {
    game.suspended = null;
    game.run = null;
    game.loading.instant = true;
    game.startRun(classDef.id, 1, 'QA');
    game.run.guide.skipped = true;
    game.guide.reset();
    const { player } = game.run;
    game.run.difficulty = 3;
    player.levelCap = 100;
    player.level = 90;
    player.setPath([first.id, first.next.id, first.finals[0].id], 4);
    player.hp = player.maxHp;
    game.changeState('Map', { resume: true, rescale: true, player });
    run(0.3);
    return player;
  };
  const player = start();
  if (part === 'fight') {
    const state = game.currentState;
    for (let i = 0; i < 15; i++) {
      const enemy = state.spawner.createEnemy('elite', { x: player.x + Math.cos(i) * 200, y: player.y + Math.sin(i) * 200 });
      Object.assign(enemy, { state: 'chasing', hp: i < 10 ? 1 : enemy.hp });
      state.enemies.push(enemy);
    }
    player.ultimate.charge = 1;
    player.ultimate.readyAt = -Infinity;
    Object.assign(game.input.mouse, { x: 740, y: 360 });
    ['KeyE', 'KeyQ', 'Mouse2'].forEach((code) => { game.input.pressed.push({ code, time: game.clock }); run(1); });
    for (let i = 0; i < 12; i++) { player.hp = player.maxHp; run(0.5); }
  }
  if (part === 'travel') {
    game.changeState('BossRoom', { player });
    run(1);
    const [gate] = game.run.gates.open;
    game.changeState('Map', { resume: true, player });
    if (gate) {
      game.changeState('Dungeon', { player, gate });
      run(1);
      game.currentState.leave();
      Object.assign(gate.progress, GateBoard.freshProgress());
      game.run.gates.open.unshift(gate);
      game.run.gates.waiting.pop();
      run(0.5);
    }
  }
  if (part === 'kiyo') {
    const state = game.currentState;
    state.lair.log.seen = true;
    Object.assign(player, { x: state.lair.lake.x, y: state.lair.lake.y });
    state.lair.wake(state);
    for (let i = 0; i < 40; i++) { player.hp = player.maxHp; run(0.05); await new Promise((done) => { setTimeout(done, 0); }); }
    if (state.lair.head) state.lair.head.hp = 1;
    run(0.1);
    for (let i = 0; i < 90 && state.storyScene; i++) run(0.1);
  }
  if (part === 'yori') {
    const { ARENA_BOSSES } = await import('/data/arenaBosses/index.js');
    const { LoadingScreen } = await import('/ui/LoadingScreen.js');
    Object.assign(player, game.currentState.moonglass.place.edge);
    game.currentState.moonglass.standHere(player);
    game.currentState.sinkInto(ARENA_BOSSES.find(({ id }) => id === 'yori'));
    const state = game.currentState;
    game.timeOf = (action) => { action(); return 0; };
    for (const step of state.breath.steps(state)) while (step() === LoadingScreen.WAIT) await new Promise((done) => { setTimeout(done, 5); });
    state.intro?.skip();
    run(0.5);
    for (const mark of [0.75, 0.25]) {
      state.foe.dormantUntil = -Infinity;
      state.foe.hp = state.foe.maxHp * mark;
      for (let i = 0; i < 150; i++) { player.hp = player.maxHp; run(0.05); }
    }
    if (!state.breath.picture) throw new Error(`No 3D: ${state.breath.trouble?.message}`);
    state.leave();
  }
  if (part === 'menus') {
    for (let i = 0; i < 5; i++) {
      const state = game.currentState;
      for (const screen of [state.characterScreen, state.journal]) {
        state.showBook(screen);
        screen.tabs.forEach((_, tab) => { screen.selectTab(tab); run(0.1); });
        screen.close();
        run(1);
      }
      state.openMap?.();
      run(0.2);
      game.input.pressed.push({ code: 'KeyM', time: game.clock });
      run(0.3);
    }
  }
  game.exitRun(true);
  for (const name of ['ClassSelect', 'SlotSelect', 'TutorialHub', 'Menu']) { game.changeState(name, { mode: 'load' }); run(0.1); }
}, kind, seed);

const watch = async (kind) => {
  const page = await openBrowser({ name: 'chrome' });
  const marks = [];
  try {
    await page.start();
    await page.evaluate(() => { window.game.running = false; });
    const until = performance.now() + seconds * 1000;
    let round = 0;
    const mark = async () => {
      const { JSHeapUsedSize, JSEventListeners, Nodes } = await page.metrics();
      marks.push({ round, heapMB: Math.round(JSHeapUsedSize / 1e5) / 10, listeners: JSEventListeners, nodes: Nodes });
    };
    while (performance.now() < until) {
      for (let i = 0; i < 6; i++) await cycle(page, kind, round++);
      await wait(50);
      await mark();
    }
    return { kind, marks, problems: page.problems };
  } finally {
    await page.close();
  }
};
const results = await Promise.all(kinds.map(watch));
let bad = false;
for (const { kind, marks, problems } of results) {
  const settled = marks.slice(1);
  const step = Math.max(1, Math.floor(settled.length / 6));
  const [from, to] = [settled[0], settled.at(-1)];
  const growth = (to.heapMB - from.heapMB) / Math.max(1, to.round - from.round);
  const failed = growth > 0.15 || to.listeners > from.listeners + 5 || problems.length > 0;
  bad ||= failed;
  console.log(`${failed ? 'CHECK' : 'OK'} ${kind}: ${to.round} cycles, heap grows ${growth.toFixed(3)} MB per cycle, listeners ${from.listeners} to ${to.listeners}, nodes ${from.nodes} to ${to.nodes}`);
  console.log(`   ${settled.filter((_, index) => index % step === 0).map(({ round, heapMB }) => `${round}:${heapMB}MB`).join('  ')} ${[...new Set(problems)].slice(0, 3).join(' | ')}`);
}
process.exit(bad ? 1 : 0);
