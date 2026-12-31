const enter = () => {
  let clock = 1000;
  performance.now = () => clock;
  const { game } = window;
  game.startRun('scythe', 1, 'Test');
  if (game.run.guide) game.run.guide.skipped = true;
  game.guide.reset();
  game.currentState.closeGuide?.();
  const state = game.currentState;
  const { player } = state;
  Object.assign(player, { levelCap: 100, level: 90 });
  player.setPath(['laughing', 'psycho', 'death'], 4);
  player.hp = player.maxHp;
  Object.assign(state, { grantTitles: () => {}, camps: null, enemies: [] });
  state.spawner.update = () => {};
  const enemy = state.spawner.createEnemy('elite', { x: player.x + 110, y: player.y });
  state.enemies = [Object.assign(enemy, { maxHp: 1e7, hp: 1e7, level: 80, state: 'chasing', update() {}, recoil() {} })];
  Object.assign(game.input.mouse, state.camera.worldToScreen(enemy));
  window.pass = (seconds) => {
    for (let tick = 0; tick < Math.round(seconds * 60); tick++) {
      clock += 1000 / 60;
      window.step(1 / 60);
    }
  };
  window.play = (keys) => {
    for (const key of keys) {
      game.input.pressed.push({ code: key === 'L' ? 'Mouse0' : 'KeyE', time: game.clock });
      window.pass(0.46);
    }
  };
  window.pass(1);
};

const combo = ({ before, keys }) => {
  const { game } = window;
  const { player } = game.currentState;
  for (let index = 0; index < before; index++) player.worseAndWorse.onFinish(game.clock, game.currentState);
  window.play(keys);
};

const hurt = () => {
  const { game } = window;
  game.currentState.player.onHurt('red', game.clock, game.currentState);
  window.pass(0.25);
};

export default async (page) => {
  await page.open();
  await page.evaluate(enter);
  await page.evaluate(combo, { before: 1, keys: 'LLEE' });
  await page.shot('1-two');
  await page.evaluate(combo, { before: 3, keys: 'LLEEE' });
  await page.shot('2-six');
  await page.evaluate(combo, { before: 3, keys: 'LELLEEE' });
  await page.shot('3-ten');
  await page.evaluate(hurt);
  await page.shot('4-lost');
};
