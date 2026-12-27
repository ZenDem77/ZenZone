export default async (page) => {
  const scene = async (name, action, ...args) => {
    await page.evaluate(action, ...args);
    await page.shot(name);
  };
  await page.open();
  await scene('01-offer', () => {
    const { game } = window;
    game.startRun('melee', 1, 'Test');
    const { player } = game.run;
    game.run.guide.skipped = true;
    game.run.difficulty = 3;
    player.levelCap = 100;
    player.level = 78;
    game.run.quests.trust.evermoor = 2;
    game.changeState('Map', { resume: true, rescale: true, player });
    const state = game.currentState;
    game.guide.reset();
    state.closeGuide?.();
    window.giver = (id) => state.settlements.residents.find((resident) => resident.id === id);
    window.stand = (id) => {
      const { x, y } = window.giver(id);
      Object.assign(state.player, { x: x + 10, y: y + 90 });
      state.enemies = [];
      state.player.guardUntil = Infinity;
    };
    window.openBook = (id) => {
      const book = window.game.currentState.characterScreen;
      window.game.currentState.openCharacterScreen();
      window.step(1);
      book.selectTab(book.tabs.findIndex((tab) => tab.definition.id === id));
      window.step(1.5);
    };
    window.stand('ysolde');
    window.step(1.6);
  });
  await scene('02-arrival', () => window.step(3));
  await scene('03-chapter', () => {
    const { currentState: state } = window.game;
    window.step(5);
    state.quests.accept('pages', window.giver('ysolde'), state);
    window.step(1.9);
  });
  await scene('04-waiting', () => { window.step(5); });
  await scene('05-ready', () => {
    window.game.run.quests.find('pages').done = true;
    window.step(0.5);
  });
  await scene('06-world-map', () => {
    window.game.input.pressed.push({ code: 'KeyM', time: window.game.clock });
    window.step(1);
  });
  const book = async (name, prepare) => {
    await scene(name, (source) => {
      const { game } = window;
      const state = game.currentState;
      state.worldMap.active = false;
      new Function('game', 'state', source)(game, state);
      window.step(0.3);
      window.openBook('quests');
    }, prepare);
    await page.evaluate(() => { window.game.input.pressed.push({ code: 'Escape', time: window.game.clock }); window.step(0.5); });
  };
  await book('07-book-active', "['apples', 'bait'].forEach((id) => game.run.quests.accept(id, false));");
  await book('08-book-middle', "const { quests, companion } = game.run; quests.active.length = 0; quests.tracked = null; quests.finished.push('pages', 'witness', 'keybearer'); companion.found = true; companion.named = true; ['apples', 'bait', 'prowler'].forEach((id) => quests.accept(id, false));");
  await book('09-book-last', "const { quests, story } = game.run; quests.active.length = 0; quests.tracked = null; quests.finished.push('campfires', 'echoes'); story.door = true; story.night = true;");
  await book('10-book-start', "const { quests, story } = game.run; quests.finished.length = 0; story.door = false; story.night = false; quests.trust.evermoor = 1;");
  await scene('11-totem-crack', () => {
    const { game } = window;
    const state = game.currentState;
    window.stand('ysolde');
    state.player.inventory.add('totem', 3);
    window.step(0.5);
    state.player.totem.survive(1e9, game.clock, state);
    window.step(0.24);
  });
  await scene('12-totem-burst', () => window.step(0.35));
  await scene('13-full', async () => {
    const { game } = window;
    const state = game.currentState;
    window.step(5);
    state.player.inventory.add('totem', 3);
    const ItemDrop = (await import('/entities/ItemDrop.js')).ItemDrop;
    const { TOTEM } = await import('/data/items.js');
    state.drops.add(new ItemDrop(TOTEM, state.player.x + 60, state.player.y, 1));
    window.step(1);
  });
  await scene('14-inventory', () => {
    const { player } = window.game.currentState;
    ['campfireKit', 'waystoneShard', 'huntersWhistle', 'fateCoin'].forEach((id, index) => { try { player.inventory.add(id, index + 2); } catch {} });
    window.openBook('inventory');
  });
  await scene('15-end', () => {
    const { game } = window;
    game.run.quests.finished.push('pages', 'witness');
    game.changeState('End', { player: game.run.player, result: 'win' });
    window.step(2);
  });
};
