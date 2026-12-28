const prepare = () => {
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
  Object.assign(game.run.kiyo, { seen: true });
  game.changeState('Map', { resume: true, rescale: true, player });
  const state = game.currentState;
  state.titleCard.show = () => {};
  state.spawner.update = () => {};
  state.enemies = [];
  window.openBook = (id) => {
    const book = game.currentState.characterScreen;
    game.currentState.openCharacterScreen();
    window.step(1);
    book.selectTab(book.tabs.findIndex((tab) => tab.definition.id === id));
    window.step(1.5);
  };
  window.use = async (id) => {
    const { ItemUseSystem } = await import('/systems/ItemUseSystem.js');
    const { getItem } = await import('/data/items.js');
    player.inventory.add(id, 1);
    if (!ItemUseSystem.use(getItem(id), game.currentState)) throw new Error(`${id}: ${ItemUseSystem.reason(getItem(id), game.currentState)?.standard}`);
  };
  window.findGround = async (biome) => {
    const { KeyGates } = await import('/systems/KeyGates.js');
    for (let y = 700; y < state.map.height - 700; y += 130) {
      for (let x = 700; x < state.map.width - 700; x += 130) {
        Object.assign(player, { x, y, aimAngle: 0 });
        if (biome && state.map.biomeAt(player)?.id !== biome) continue;
        if ([0, 1, 2, 3, 4, 5].some((side) => state.map.blocksEntity({ x: x + 80 + Math.cos(side) * 190, y: y + Math.sin(side) * 190, radius: 40 }))) continue;
        if (KeyGates.search(state).reason === null) {
          state.camera.follow(player, state.map, 0);
          return;
        }
      }
    }
  };
};

export default async (page) => {
  const scene = async (name, action, ...args) => {
    await page.evaluate(action, ...args);
    await page.shot(name);
  };
  await page.open();
  await page.evaluate(prepare);
  await page.evaluate(() => window.findGround());
  await scene('01-bag', () => {
    const { player } = window.game.currentState;
    ['luckyClover', 'meatBait', 'gateKeyB', 'gateKeyA', 'gateKeyS', 'huntersWhistle', 'campfireKit'].forEach((id) => player.inventory.add(id, 1));
    window.openBook('inventory');
  });
  for (const id of ['luckyClover', 'meatBait', 'gateKeyS']) {
    await scene(`02-${id}`, (item) => {
      const tab = window.game.currentState.characterScreen.activeTab;
      tab.select(item);
      window.step(0.3);
    }, id);
  }
  await scene('03-gate-question', () => {
    const tab = window.game.currentState.characterScreen.activeTab;
    tab.asking = true;
    window.step(0.3);
  });
  await scene('04-lucky', async () => {
    window.game.currentState.characterScreen.close();
    window.step(1);
    await window.use('luckyClover');
    window.step(1);
  });
  for (const [index, time] of [0.25, 0.3, 0.2, 0.15, 0.25, 1.2].entries()) {
    await scene(`05-gate-${index}`, async (first, wait) => {
      if (first) {
        await window.findGround('snow');
        window.step(0.1);
        await window.use('gateKeyA');
      }
      window.step(wait);
    }, index === 0, time);
  }
  await scene('06-map', () => {
    window.game.currentState.openMap();
    window.step(0.5);
  });
  await scene('07-bait-lands', async () => {
    const state = window.game.currentState;
    state.worldMap.active = false;
    state.paused = false;
    await window.findGround('highland');
    window.game.run.gates.open = [];
    const { player } = state;
    ['common', 'elite', 'common', 'elite', 'common', 'common'].forEach((tier, index) => {
      const enemy = state.spawner.createEnemy(tier, { x: player.x + 80 + Math.cos(index) * (230 + index * 20), y: player.y + Math.sin(index) * 230 });
      enemy.tier = { ...enemy.tier, detectionRange: 50 };
      state.enemies.push(enemy);
    });
    await window.use('meatBait');
    window.step(0.45);
  });
  await scene('08-bait-walk', () => {
    window.game.currentState.player.x -= 130;
    window.step(1.4);
  });
  await scene('09-bait-eat', () => window.step(3.4));
  await scene('10-bait-nearly-done', () => window.step(3.2));
  await scene('11-lake-throw', async () => {
    const state = window.game.currentState;
    state.enemies = [];
    const { lake } = state.lair;
    const reach = lake.radiusAt(Math.PI) + 60;
    Object.assign(state.player, { x: lake.x - reach, y: lake.y });
    state.camera.follow(state.player, state.map, 0);
    window.step(0.5);
    await window.use('meatBait');
    window.step(0.5);
  });
  await scene('12-lake-taken', () => window.step(0.3));
  await scene('13-lake-rises', () => window.step(0.8));
};
