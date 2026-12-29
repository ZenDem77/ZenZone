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
  game.run.arena.seen = true;
  game.changeState('Map', { resume: true, rescale: true, player });
  const state = game.currentState;
  state.enemies = [];
  state.spawner.update = () => {};
  state.camps.camps.forEach((camp) => { camp.status = 'opened'; });
  Object.assign(player, state.moonglass.place.edge);
  window.step(4);
};

const list = (at) => {
  window.game.currentState.openBossList(at);
  window.step(0.4);
};

const choose = (seconds) => {
  const state = window.game.currentState;
  const { entry } = state.bossList;
  state.bossList.close();
  state.paused = false;
  state.enterArena(entry);
  window.step(seconds);
};

const fall = (won) => {
  const { currentState: state } = window.game;
  if (won) {
    state.time = 95;
    Object.assign(state.foe, { hp: 0, alive: false });
  } else {
    state.player.guardUntil = -Infinity;
    state.player.hp = 0;
  }
  for (let index = 0; index < 80 && !state.result; index++) window.step(0.1);
  window.step(0.6);
};

export default async (page) => {
  const scene = async (name, action, ...args) => {
    await page.evaluate(action, ...args);
    await page.shot(name);
  };
  await page.open();
  await page.evaluate(enter);
  await scene('01-list', list, 'matt');
  await scene('02-list-frank', list, 'frank');
  await scene('03-sink', choose, 0.6);
  await scene('03-sink-late', () => window.step(0.55));
  await scene('04-intro', () => {
    for (let index = 0; index < 60 && window.game.currentStateName !== 'Arena'; index++) window.step(0.1);
    window.step(1.6);
  });
  await scene('05-fight', () => {
    window.game.currentState.intro?.skip();
    window.step(1);
  });
  await scene('06-fight-edge', () => {
    const { player, map } = window.game.currentState;
    Object.assign(player, { x: map.center.x - 560, y: map.center.y });
    player.guardUntil = Infinity;
    window.step(1.5);
  });
  await scene('07-missed', () => {
    const state = window.game.currentState;
    state.noteBossHit('hands');
    window.step(0.8);
  });
  await scene('07-pause', () => {
    const state = window.game.currentState;
    state.stars.facts.stunHits = 9;
    state.pause();
    window.step(0.2);
  });
  await scene('08-won', () => {
    window.game.currentState.paused = false;
  });
  await scene('08-won-result', fall, true);
  await scene('08-won-lit', () => window.step(2.2));
  await scene('09-again', () => {
    window.game.currentState.fight({ intro: false });
    window.step(0.5);
  });
  await scene('10-fell', fall, false);
  await scene('11-wake', () => {
    window.game.currentState.leave();
    window.step(0.7);
  });
  await scene('12-back', () => window.step(1.5));
};
