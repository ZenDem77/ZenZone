export default async (page) => {
  const scene = async (name, action, ...args) => {
    await page.evaluate(action, ...args);
    await page.shot(name);
  };
  await page.open();
  await page.evaluate(() => {
    const { game } = window;
    game.startRun('katana', 1, 'Test');
    game.run.guide.skipped = true;
    game.guide.reset();
    game.currentState.closeGuide?.();
    game.sceneMode && (game.sceneMode.solid = false);
    const state = game.currentState;
    const { player } = state;
    player.levelCap = 100;
    player.level = 80;
    player.setPath(['duelist', 'blademaster'], 4);
    player.hp = player.maxHp;
    state.grantTitles = () => {};
    state.camps = null;
    state.spawner.update = () => {};
    state.enemies = [[110, -30], [170, 60], [-120, 70]].map(([x, y]) => {
      const enemy = state.spawner.createEnemy('elite', { x: player.x + x, y: player.y + y });
      return Object.assign(enemy, { maxHp: 1e6, hp: 1e6, level: 80, state: 'chasing', update() {}, recoil() {} });
    });
    game.input.mouse.x = 900;
    game.input.mouse.y = 330;
    window.tap = () => {
      game.input.mouse.buttons.add('Mouse0');
      game.input.pressed.push({ code: 'Mouse0', time: game.clock });
      window.step(1 / 60);
      game.input.mouse.buttons.delete('Mouse0');
      window.step(1 / 60);
    };
    window.step(6);
  });
  await scene('01-cut-plain', () => { window.tap(); window.step(0.08); });
  await scene('02-sweep', () => {
    window.step(1.5);
    const state = window.game.currentState;
    state.player.moon.set(4);
    state.player.gainMoon(2, window.game.clock, state);
    window.step(0.2);
  });
  await scene('03-pool', () => window.step(1.2));
  await scene('04-cut-lit', () => { window.tap(); window.step(0.08); });
  await scene('05-numbers', () => {
    window.step(1);
    const state = window.game.currentState;
    state.player.pathSkill.usedAt = window.game.clock;
    state.player.pathSkill.use(window.game.clock, state, { x: 0, y: 0 });
    window.step(state.ultimateScene.beats.click + 0.36);
  });
  await scene('06-extra-uses', () => {
    const state = window.game.currentState;
    state.player.pathSkill.openChain(3, 2, window.game.clock);
    window.step(0.9);
  });
};
