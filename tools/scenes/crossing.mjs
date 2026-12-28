const TIMES = [0.6, 1.5, 2.3, 3.2, 4.4, 5.1, 5.65, 6.3, 7.2];

export default async (page) => {
  await page.open();
  await page.evaluate(async () => {
    const { Game } = await import('/Game.js');
    const { BondSystem } = await import('/systems/BondSystem.js');
    const { WorldTrip } = await import('/systems/WorldTrip.js');
    const game = new Game(document.querySelector('canvas'));
    window.game = game;
    game.loading.instant = true;
    game.changeState('Menu');
    window.trip = (from, classId) => {
      game.startRun(classId, 1, 'Trip');
      game.run.companion.found = true;
      BondSystem.keep(game.run, 'matt');
      game.run.guide.skipped = true;
      game.run.difficulty = from;
      game.run.player.level = from === 1 ? 14 : 42;
      WorldTrip.begin(game, game.run.player, true);
    };
    window.reach = (time) => {
      const { trip } = game.currentState;
      while (game.currentStateName === 'Crossing' && trip.time < time) game.update();
      game.updatedSinceRender = true;
      game.render();
    };
  });
  for (const [from, classId] of [[1, 'melee'], [2, 'katana']]) {
    await page.evaluate((world, id) => window.trip(world, id), from, classId);
    for (const time of TIMES) {
      await page.evaluate((at) => window.reach(at), time);
      await page.shot(`world${from + 1}-${String(time).replace('.', '_')}`);
    }
    await page.evaluate(() => { window.reach(99); for (let i = 0; i < 70; i++) window.game.update(); window.game.render(); });
    await page.shot(`world${from + 1}-landed`);
  }
  const ids = await page.evaluate(async () => (await import('/data/classes.js')).CLASSES.map(({ id }) => id));
  for (const id of ids) {
    await page.evaluate((name) => { window.trip(1, name); window.reach(7); }, id);
    await page.shot(`class-${id}`);
  }
};
