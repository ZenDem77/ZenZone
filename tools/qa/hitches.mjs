import { openBrowser, wait } from './browser.mjs';

const instant = process.argv[2] === 'instant';
const page = await openBrowser({ name: 'chrome' });
try {
  await page.start();
  await page.evaluate(async (skip) => {
    const { game } = window;
    window.slow = [];
    const wrap = (owner, name, label) => {
      const real = owner[name];
      owner[name] = function timed(...args) {
        const from = performance.now();
        const result = real.apply(this, args);
        const took = performance.now() - from;
        if (took > 25) window.slow.push(`${Math.round(performance.now() - window.began)}ms ${label} took ${Math.round(took)}ms${game.loading.active ? ' (loading)' : ''}`);
        return result;
      };
    };
    const { map } = await import('/states/MapState.js').then(() => game.states.Map);
    window.began = performance.now();
    wrap(game, 'update', 'update');
    wrap(game, 'render', 'render');
    wrap(game.ultimates, 'tend', 'ultimates.tend');
    wrap(game.rehearsals, 'tend', 'rehearsals.tend');
    wrap(game.states.Map, 'updateEnemies', 'enemies');
    wrap(game.states.Map, 'updateArea', 'area');
    wrap(game.states.Map.minimap, 'render', 'minimap');
    wrap(game, 'saveRun', 'saveRun');
    wrap(game.states.Map, 'grantTitles', 'grantTitles');
    wrap(game.states.Map.gates, 'update', 'gates');
    game.loading.instant = skip;
    game.startRun('ranged', 1, 'QA');
    game.run.guide.skipped = true;
    game.guide.reset();
    const { player } = game.run;
    game.run.difficulty = 3;
    player.levelCap = 100;
    player.level = 90;
    player.setPath(['windrunner', 'tempest', 'stormlord'], 4);
    game.changeState('Map', { resume: true, rescale: true, player });
    wrap(game.currentState.map, 'render', 'map.render');
  }, instant);
  await wait(14000);
  console.log(`${instant ? 'instant' : 'real'} loading`);
  console.log((await page.evaluate(() => window.slow)).join('\n') || 'no slow parts');
  console.log(page.problems.join('\n'));
} finally {
  await page.close();
}
process.exit();
