import fs from 'node:fs';
import { openBrowser, wait } from './browser.mjs';

const option = (name, fallback) => process.argv.find((part) => part.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const count = Number(option('frames', 180));
const chosen = option('scenes', '').split(',').filter(Boolean);
const profiled = option('profile', '');
const software = process.argv.includes('--software');
const save = option('save', '');
const SCENES = {
  menu: {}, calm: { map: 0 }, 'fight 20': { map: 20 }, 'fight 60': { map: 60 }, 'stress 150': { map: 150 }, sparks: { map: 20, sparks: true },
  paused: { map: 20, pause: true }, zen: { room: 'zen' }, dungeon: { room: 'dungeon' }, moonglass: { room: 'moonglass' }, yori: { room: 'yori' }, kiyo: { room: 'kiyo' },
};

const page = await openBrowser({ name: 'chrome', extra: software ? ['--disable-gpu', '--disable-accelerated-2d-canvas'] : [] });
const rows = [];
const enter = (scene) => page.evaluate((plan) => {
  const { game } = window;
  game.running = false;
  game.run = null;
  game.suspended = null;
  game.loading.instant = true;
  if (plan.map === undefined && !plan.room) { game.changeState('Menu'); return; }
  game.startRun('ranged', 1, 'QA');
  game.run.guide.skipped = true;
  game.guide.reset();
  const { player } = game.run;
  game.run.difficulty = 3;
  player.levelCap = 100;
  player.level = 90;
  player.setPath(['windrunner', 'tempest', 'stormlord'], 4);
  game.changeState('Map', { resume: true, rescale: true, player });
  const state = game.currentState;
  if (plan.room === 'zen') { game.changeState('BossRoom', { player }); game.currentState.intro.finish(false); }
  if (plan.room === 'moonglass') {
    state.bossList.open();
    state.sinkInto(state.bossList.entry);
    state.bossList.close();
    game.currentState.intro.skip();
  }
  if (plan.room === 'yori') {
    Object.assign(player, state.moonglass.place.edge);
    state.bossList.open();
    state.sinkInto(state.bossList.entries.find(({ id }) => id === 'yori'));
    state.bossList.close();
    game.currentState.intro.skip();
  }
  if (plan.room === 'kiyo') {
    const den = state.lair?.den ?? state.map.ponds.find((pond) => pond.stirs);
    Object.assign(player, { x: den.x, y: den.y + (den.radiusY ?? 300) + 120 });
    state.map.resolveCircle(player);
  }
  if (plan.room === 'dungeon') {
    const gate = { id: 1, rank: 'B', theme: 'amber', x: state.map.center.x, y: state.map.center.y, seed: 5, level: 90, progress: { floor: 4, picks: [0, 0, 0, 0, 0], cleared: false, fallen: [], looted: false, held: {}, pending: 0, offers: 0 } };
    game.run.gates.open = [gate];
    game.changeState('Dungeon', { player, gate });
    game.currentState.intro?.skip();
  }
  for (let i = 0; i < (plan.map ?? 0); i++) {
    const far = 150 + (i % 8) * 60;
    const enemy = state.spawner.createEnemy('elite', { x: player.x + Math.cos(i * 2.4) * far, y: player.y + Math.sin(i * 2.4) * far });
    Object.assign(enemy, { state: 'chasing', hp: 1e12, maxHp: 1e12 });
    state.map.resolveCircle(enemy);
    state.enemies.push(enemy);
  }
  if (plan.map || plan.room) {
    Object.assign(game.input.mouse, { x: 800, y: 360 });
    game.input.mouse.buttons.add('Mouse0');
  }
}, scene);

const measure = (scene, frames) => page.evaluate(async (plan, total) => {
  const rate = await import('/systems/FrameRate.js').catch(() => null);
  if (rate) rate.FrameRate.ticks = 1;
  const { game } = window;
  const probe = window.probe ??= Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
  let seed = 7;
  const chance = Math.random;
  Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const spent = { update: [], render: [], full: [] };
  const run = (note) => {
    if (game.run?.player) game.run.player.hp = game.run.player.maxHp;
    if (plan.sparks) for (let i = 0; i < 3; i++) game.currentState.effects.burst(game.run.player.x + i * 30, game.run.player.y, '#ffcc55');
    const from = performance.now();
    game.update();
    const updated = performance.now();
    game.render();
    const drawn = performance.now();
    probe.drawImage(game.canvas, 0, 0, 1, 1);
    probe.getImageData(0, 0, 1, 1);
    const shown = performance.now();
    if (!note) return;
    spent.update.push(updated - from);
    spent.render.push(drawn - updated);
    spent.full.push(shown - from);
  };
  try {
    for (let i = 0; i < 60; i++) run(false);
    if (plan.pause) game.currentState.pause();
    for (let i = 0; i < 20; i++) run(false);
    for (let i = 0; i < total; i++) run(true);
  } finally {
    Math.random = chance;
  }
  const at = (list, share) => +[...list].sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(list.length * share))].toFixed(2);
  return { state: game.currentStateName, updateMs: at(spent.update, 0.5), drawCallsMs: at(spent.render, 0.5), wholeMs: at(spent.full, 0.5), p99Ms: at(spent.full, 0.99) };
}, scene, frames);

const hottest = ({ nodes, samples, timeDeltas }) => {
  const own = new Map();
  const byId = new Map(nodes.map((node) => [node.id, node]));
  samples.forEach((id, index) => {
    const { functionName, url, lineNumber } = byId.get(id).callFrame;
    const key = `${functionName || '(anonymous)'} ${url.replace(/^.*?:\d+\//, '')}:${lineNumber + 1}`;
    own.set(key, (own.get(key) ?? 0) + timeDeltas[index] / 1000);
  });
  return [...own].sort((a, b) => b[1] - a[1]).slice(0, 22).map(([place, ms]) => ({ place, ms: +ms.toFixed(1) }));
};

try {
  await page.start();
  await wait(1500);
  for (const [name, scene] of Object.entries(SCENES)) {
    if (chosen.length > 0 && !chosen.includes(name)) continue;
    await enter(scene);
    const profiling = profiled.split(',').includes(name);
    if (profiling) {
      await page.send('Profiler.enable');
      await page.send('Profiler.start');
    }
    rows.push({ scene: name, ...await measure(scene, count) });
    if (!profiling) continue;
    console.log(name);
    console.table(hottest((await page.send('Profiler.stop')).profile));
  }
  console.table(rows);
  if (save) fs.writeFileSync(save, JSON.stringify(rows, null, 2));
  if (page.problems.length) console.log(page.problems.slice(0, 5).join('\n'));
} finally {
  await page.close();
}
process.exit();
