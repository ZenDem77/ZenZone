export default async (page) => {
  await page.open();
  await page.evaluate(() => {
    const { game } = window;
    game.startRun('dagger', 1, 'Test');
    const { player } = game.run;
    game.run.guide.skipped = true;
    Object.assign(player, { levelCap: 100, level: 80 });
    player.setPath(['shadowbound'], 0);
    game.changeState('Map', { resume: true, rescale: true, player });
    const state = game.currentState;
    player.hp = player.maxHp;
    state.spawner.update = () => {};
    state.grantTitles = () => {};
    state.enemies = [];
    Object.assign(state.map, { blocksCircle: () => false, blocksEntity: () => false, resolveCircle() {} });
    window.step(1);
    game.input.keysDown.add('Mouse2');
    game.input.pressed.push({ code: 'Mouse2', time: game.clock });
  });
  for (const [index, dt] of [0.35, 0.35].entries()) {
    await page.evaluate((time) => window.step(time), dt);
    await page.shot(`hold-${index}`);
  }
  await page.evaluate(() => {
    const { player } = window.game.run;
    for (let left = 60; !player.liveWire.active && left > 0; left--) window.step(1 / 60);
  });
  await page.shot('strike-0');
  for (const [index, dt] of [0.034, 0.034, 0.05, 0.1, 0.12].entries()) {
    await page.evaluate((time) => window.step(time), dt);
    await page.shot(`strike-${index + 1}`);
  }
  for (const [index, dt] of [0.3, 0.15].entries()) {
    await page.evaluate((time) => window.step(time), dt);
    await page.shot(`aura-${index}`);
  }
  await page.evaluate(() => {
    window.game.input.keysDown.delete('Mouse2');
    window.game.input.keysDown.add('KeyD');
  });
  for (const [index, dt] of [0.12, 0.2, 0.25].entries()) {
    await page.evaluate((time) => window.step(time), dt);
    await page.shot(`run-${index}`);
  }
  await page.evaluate(() => {
    const { game } = window;
    game.input.keysDown.delete('KeyD');
    game.input.keysDown.add('KeyS');
    window.step(0.22);
  });
  await page.shot('run-turn');
  await page.evaluate(() => {
    const { player } = window.game.run;
    for (let left = 240; player.liveWire.active && left > 0; left--) window.step(1 / 60);
    window.step(0.05);
  });
  await page.shot('run-end');
  await page.evaluate(() => {
    const { game } = window;
    game.input.keysDown.clear();
    window.step(1);
    const { player } = game.run;
    const state = game.currentState;
    const enemy = Object.assign(state.spawner.createEnemy('elite', { x: player.x + 70, y: player.y }), { state: 'chasing', maxHp: 1e9, hp: 1e9, update() {} });
    state.enemies = [enemy];
    for (let cut = 0; cut < 2; cut++) {
      game.input.pressed.push({ code: 'Mouse0', time: game.clock });
      window.step(0.35);
    }
    const slash = () => enemy.slash(game.clock, state);
    Object.assign(enemy, { attackType: 'normal', attackStyle: 'slash', angle: Math.atan2(player.y - enemy.y, player.x - enemy.x) });
    slash();
  });
  for (const [index, dt] of [0.03, 0.08, 0.15].entries()) {
    await page.evaluate((time) => window.step(time), dt);
    await page.shot(`miss-${index}`);
  }
  await page.evaluate(() => {
    const { game } = window;
    const { player } = game.run;
    window.step(1);
    player.makeImmune(game.clock, 2);
    const [enemy] = game.currentState.enemies;
    enemy.angle = Math.atan2(player.y - enemy.y, player.x - enemy.x);
    enemy.slash(game.clock, game.currentState);
    window.step(0.1);
  });
  await page.shot('immune');
};
