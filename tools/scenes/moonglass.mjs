const enter = () => {
  const { game } = window;
  game.startRun('melee', 1);
  game.run.guide.skipped = true;
  game.guide.reset();
  game.currentState.closeGuide?.();
  game.run.difficulty = 3;
  const { player } = game.run;
  Object.assign(player, { levelCap: 100, level: 85 });
  player.setPath(['barbarian', 'berserker'], 4);
  player.hp = player.maxHp;
  game.run.companion.found = true;
  game.run.story.violet = true;
  game.run.story.tell('arrive');
  game.run.kiyo.seen = true;
  game.changeState('Map', { resume: true, rescale: true, player });
  const state = game.currentState;
  state.enemies = [];
  state.spawner.update = () => {};
  state.camps.camps.forEach((camp) => { camp.status = 'opened'; });
};

const stand = (x, y) => {
  const state = window.game.currentState;
  const { place } = state.moonglass;
  Object.assign(state.player, { x: place.x + x, y: place.y + y });
  state.camera.follow(state.player, state.map, 0);
  window.step(0.6);
};

const pass = (index) => {
  const state = window.game.currentState;
  const stones = state.map.landscape.props.filter(({ kind }) => kind === 'moonstone');
  const { boss } = stones[index];
  state.openBossList(boss);
  const { entry } = state.bossList;
  state.bossList.close();
  state.paused = false;
  state.moonglass.pass(entry, 0.4);
  window.step(3);
};

const earn = () => {
  const { game } = window;
  game.run.arena.noteWin('pash', { time: 80, stars: [true, false, true] });
  game.currentState.moonglass.reset(game.currentState);
  window.step(0.1);
};

export default async (page) => {
  const scene = async (name, action, ...args) => {
    await page.evaluate(action, ...args);
    await page.shot(name);
  };
  await page.open();
  await page.evaluate(enter);
  await scene('01-path', stand, 180, 1100);
  await scene('02-near', stand, 40, 620);
  await scene('03-sight-1', () => {
    const state = window.game.currentState;
    const { x, y } = state.moonglass.place.edge;
    Object.assign(state.player, { x, y });
    state.camera.follow(state.player, state.map, 0);
    window.step(1.1);
  });
  await scene('03-sight-3', () => window.step(2));
  await scene('03-sight-3.9', () => window.step(0.8));
  await scene('03-sight-4.6', () => window.step(0.7));
  await scene('03-sight-5.9', () => window.step(1.3));
  await scene('03-sight-6.8', () => window.step(0.9));
  await scene('03-sight-8', () => window.step(1.2));
  await scene('04-edge', () => window.step(1.6));
  await scene('05-water', stand, 60, 60);
  await scene('06-glimpse', pass, 0);
  await scene('07-glimpse', () => window.step(1));
  await scene('08-stars', earn);
  await scene('09-north', stand, -120, -170);
};
