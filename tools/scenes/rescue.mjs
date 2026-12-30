const TIMES = [0.2, 0.4, 0.56, 0.7, 0.85, 1, 1.15, 1.22, 1.3, 1.42, 1.6, 1.8];
const LOOKS = { notDoneYet: 'scythe', secondDawn: 'melee', lastOneStanding: 'melee', totem: 'melee' };

export default async (page) => {
  await page.open();
  const { SAVES = 'notDoneYet,secondDawn,lastOneStanding' } = process.env;
  for (const id of SAVES.split(',')) {
    await page.evaluate((save, look) => {
      const { game } = window;
      game.startRun(look, 1, 'Test');
      const { player } = game.run;
      game.run.guide.skipped = true;
      game.run.difficulty = 3;
      Object.assign(player, { levelCap: 100, level: 80 });
      if (look === 'scythe') {
        player.setPath(['laughing', 'psycho'], 0);
        player.blood.set(0.18);
      }
      game.guide.reset();
      game.changeState('Map', { resume: true, rescale: true, player });
      const state = game.currentState;
      state.closeGuide?.();
      state.grantTitles = () => {};
      state.spawner.update = () => {};
      state.enemies = [];
      window.step(0.5);
      player.hp = player.maxHp * 0.2;
      const blessings = { progress: {} };
      const release = (guard) => ({ release: (world) => guard.release.call({ player }, world) });
      if (save === 'totem') {
        player.inventory.add('totem', 1);
        player.totem.survive(1e9, game.clock, state);
      } else if (save === 'notDoneYet') player.notDoneYet.survive(1e9, game.clock, state);
      else if (save === 'lastOneStanding') {
        player.blessings = blessings;
        player.title.stand(game.clock, state);
        player.blessings = null;
      } else state.rescue = { id: save, guard: release({ release: () => {} }) };
      window.step(1 / 60);
    }, id, LOOKS[id]);
    let now = 0;
    for (const time of TIMES) {
      await page.evaluate((dt) => window.step(dt), time - now);
      now = time;
      await page.shot(`${id}-${time.toFixed(2)}`);
    }
  }
};
