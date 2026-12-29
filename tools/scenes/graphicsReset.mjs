export default async (page) => {
  const compare = async (name, set) => {
    await page.evaluate(set);
    await page.shot(`${name}-before`);
  };
  const again = async (name) => {
    await page.evaluate(() => window.step(0.1));
    await page.shot(`${name}-after`);
  };
  const tap = (code) => page.evaluate((key) => {
    const { game } = window;
    game.input.pressed.push({ code: key, time: game.clock });
    window.step(0.6);
  }, code);
  const openMap = () => { window.game.currentState.openMap(); window.step(0.6); };
  const openCharacter = () => { window.game.currentState.openCharacterScreen(); window.step(0.8); };
  const openJournal = () => { window.game.currentState.openJournal(); window.step(0.8); };

  await page.open();
  await compare('1-world', () => {
    const { game } = window;
    game.startRun('melee', 1);
    game.run.guide.skipped = true;
    game.guide.reset();
    game.run.difficulty = 3;
    game.changeState('Map', { resume: true, rescale: true, player: game.run.player });
    const state = game.currentState;
    state.enemies = [];
    state.spawner.update = () => {};
    const waypoint = state.map.landscape.props.find(({ kind }) => kind === 'waypoint');
    Object.assign(state.player, { x: waypoint.x + 60, y: waypoint.y + 90 });
    window.step(6);
  });
  await compare('2-map', openMap);
  await tap('Escape');
  await compare('3-character', openCharacter);
  await tap('Escape');
  await compare('4-journal', openJournal);
  await tap('Escape');
  await page.crashGraphics();
  const started = await page.evaluate(() => {
    const from = performance.now();
    window.step(0.1);
    return Math.round(performance.now() - from);
  });
  console.log(`First picture after the reset: ${started} ms`);
  await again('1-world');
  await page.evaluate(openMap);
  await again('2-map');
  await tap('Escape');
  await page.evaluate(openCharacter);
  await again('3-character');
  await tap('Escape');
  await page.evaluate(openJournal);
  await again('4-journal');
  await tap('Escape');

  await compare('4-zen-room', () => {
    const { game } = window;
    game.changeState('BossRoom', { player: game.run.player });
    game.currentState.intro.finish(false);
    window.step(0.2);
  });
  await page.crashGraphics();
  await again('4-zen-room');
};
