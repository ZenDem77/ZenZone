import { openBrowser, wait } from './browser.mjs';

const seconds = Number(process.argv[2] ?? 4);
const SPEEDS = { full: 1, 'slowed 6x': 6 };
const rows = [];
for (const [processor, rate] of Object.entries(SPEEDS)) {
  const page = await openBrowser({ name: 'chrome' });
  try {
    await page.start();
    await page.evaluate(() => {
      const { game } = window;
      game.loading.instant = true;
      game.startRun('melee', 1, 'QA');
      game.run.guide.skipped = true;
      game.guide.reset();
      const { player } = game.run;
      game.run.difficulty = 3;
      Object.assign(player, { levelCap: 100, level: 90 });
      game.changeState('Map', { resume: true, rescale: true, player });
      const draw = game.render.bind(game);
      window.drawn = 0;
      game.render = () => { window.drawn++; draw(); };
    });
    await page.send('Emulation.setCPUThrottlingRate', { rate });
    await wait(1500);
    for (const mode of ['30', '60', '120', 'unlimited', 'auto']) {
      rows.push({ processor, mode, ...await page.evaluate(async (choice, time) => {
        const { FrameRate } = await import('/systems/FrameRate.js');
        const { game } = window;
        const { player } = game.run;
        const state = game.currentState;
        Object.assign(state, { enemies: [], camps: null });
        state.spawner.update = () => {};
        Object.assign(player, { x: state.map.center.x, y: state.map.center.y, hp: player.maxHp });
        FrameRate.choose(choice);
        await new Promise((done) => { setTimeout(done, 400); });
        game.meter.reset();
        game.focused = true;
        const from = { real: performance.now(), clock: game.clock, drawn: window.drawn };
        await new Promise((done) => { setTimeout(done, time * 1000); });
        const real = (performance.now() - from.real) / 1000;
        const { low, worstMs, spikes, workMs } = game.meter.summary();
        return { screenHz: Math.round(FrameRate.refresh), fps: +((window.drawn - from.drawn) / real).toFixed(1), low: Math.round(low), worstMs: Math.round(worstMs), spikes, workMs: +workMs.toFixed(2), gameSpeed: +((game.clock - from.clock) / real).toFixed(3) };
      }, mode, seconds) });
    }
    if (page.problems.length) console.log(page.problems.slice(0, 5).join('\n'));
  } finally {
    await page.close();
  }
}
console.table(rows);
process.exit();
