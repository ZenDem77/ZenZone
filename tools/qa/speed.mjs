import { openBrowser, wait } from './browser.mjs';

const throttles = (process.argv[2] ?? '1,4').split(',').map(Number);
const SCENES = { 'calm Apex map': 0, 'fight, 20 enemies': 20, 'fight, 60 enemies': 60, 'stress, 150 enemies': 150, 'boss room': -1, 'dungeon boss': -2, 'Moonglass fight': -3 };
const page = await openBrowser({ name: 'chrome' });
const rows = [];
try {
  await page.start();
  await page.evaluate(() => {
    const { game } = window;
    const spent = { update: 0, render: 0 };
    for (const name of ['update', 'render']) {
      const real = game[name].bind(game);
      game[name] = () => { const from = performance.now(); real(); spent[name] += performance.now() - from; };
    }
    window.measure = (ms) => new Promise((resolve) => {
      spent.update = 0;
      spent.render = 0;
      const times = [];
      let last = performance.now();
      const until = last + ms;
      const next = (now) => {
        times.push(now - last);
        last = now;
        if (game.run?.player) game.run.player.hp = game.run.player.maxHp;
        if (now < until) requestAnimationFrame(next);
        else {
          times.sort((a, b) => a - b);
          const total = times.reduce((sum, time) => sum + time, 0);
          resolve({ fps: Math.round((times.length / total) * 1000), median: +times[Math.floor(times.length / 2)].toFixed(1), p99: +times[Math.floor(times.length * 0.99)].toFixed(1), worst: +times.at(-1).toFixed(1), updateMs: +(spent.update / times.length).toFixed(2), renderMs: +(spent.render / times.length).toFixed(2) });
        }
      };
      requestAnimationFrame(next);
    });
  });
  for (const rate of throttles) {
    for (const [scene, enemies] of Object.entries(SCENES)) {
      await page.send('Emulation.setCPUThrottlingRate', { rate: 1 });
      await page.evaluate((count) => {
        const { game } = window;
        game.run = null;
        game.loading.instant = true;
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
        if (count === -2) {
          const gate = { id: 1, rank: 'B', theme: 'amber', x: state.map.center.x, y: state.map.center.y, seed: 5, level: 90, progress: { floor: 4, picks: [0, 0, 0, 0, 0], cleared: false, fallen: [], looted: false, held: {}, pending: 0, offers: 0 } };
          game.run.gates.open = [gate];
          game.changeState('Dungeon', { player, gate });
          game.currentState.intro?.skip();
          return;
        }
        if (count === -3) {
          state.bossList.open();
          state.sinkInto(state.bossList.entry);
          state.bossList.close();
          game.currentState.intro.skip();
          return;
        }
        if (count < 0) { game.changeState('BossRoom', { player }); game.currentState.intro.finish(false); return; }
        for (let i = 0; i < count; i++) {
          const far = 150 + (i % 8) * 60;
          const enemy = state.spawner.createEnemy(['common', 'elite', 'legend'][i % 3] in { common: 1 } ? state.enemies[0].tierId : 'elite', { x: player.x + Math.cos(i * 2.4) * far, y: player.y + Math.sin(i * 2.4) * far });
          Object.assign(enemy, { state: 'chasing', hp: 1e12, maxHp: 1e12 });
          state.map.resolveCircle(enemy);
          state.enemies.push(enemy);
        }
        Object.assign(game.input.mouse, { x: 800, y: 360 });
        game.input.mouse.buttons.add('Mouse0');
      }, enemies);
      await page.send('Emulation.setCPUThrottlingRate', { rate });
      await wait(1200);
      rows.push({ slowed: `${rate}x`, scene, ...await page.evaluate(() => window.measure(3500)), effects: await page.evaluate(async () => (await import('/systems/Smoothness.js')).Smoothness.level) });
    }
  }
  console.table(rows);
  if (page.problems.length) console.log(page.problems.slice(0, 5).join('\n'));
} finally {
  await page.close();
}
process.exit();
