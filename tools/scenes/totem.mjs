const TIMES = [0.06, 0.2, 0.3, 0.42, 0.56, 0.68, 0.8, 0.95, 1.1, 1.17, 1.22, 1.3, 1.42, 1.56, 1.7, 1.85, 2, 2.15];

export default async (page) => {
  await page.open();
  const { PLACE = 'map', LOOK = 'melee' } = process.env;
  await page.evaluate((place, look) => {
    const { game } = window;
    game.startRun(look, 1, 'Test');
    const { player } = game.run;
    game.run.guide.skipped = true;
    game.run.difficulty = 3;
    Object.assign(player, { levelCap: 100, level: 80 });
    game.guide.reset();
    game.changeState(place === 'zen' ? 'BossRoom' : 'Map', { resume: true, rescale: true, player });
    const state = game.currentState;
    state.closeGuide?.();
    player.hp = player.maxHp;
    window.step(place === 'zen' ? 9 : 0.5);
    if (place !== 'zen') {
      state.spawner.update = () => {};
      state.enemies = [[150, -30], [-120, 90], [40, 170]].map(([x, y]) => Object.assign(state.spawner.createEnemy('elite', { x: player.x + x, y: player.y + y }), { state: 'chasing' }));
    }
    player.inventory.add('totem', 1);
    Object.assign(player, { guardUntil: -Infinity, invincibleUntil: -Infinity });
    player.totem.survive(1e9, game.clock, state);
    window.step(1 / 60);
  }, PLACE, LOOK);
  let now = 0;
  for (const time of TIMES) {
    await page.evaluate((dt) => window.step(dt), time - now);
    now = time;
    await page.shot(`totem-${PLACE}-${time.toFixed(2)}`);
  }
};
