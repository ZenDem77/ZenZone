export default async (page) => {
  const scene = async (name, action, ...args) => {
    await page.evaluate(action, ...args);
    await page.shot(name);
  };
  await page.open();
  await scene('01-menu', () => window.step(0.1));
  await scene('01-patch-notes', () => { window.game.changeState('PatchNotes'); window.step(0.5); });
  await scene('02-class-select', () => { window.game.changeState('ClassSelect'); window.step(0.1); });
  await scene('02-class-select-advanced', () => { window.game.currentState.showGroup('advanced'); window.step(1); });
  await scene('02-class-select-upgrades', () => { window.game.currentState.showTab('upgrades'); window.step(1); });
  await scene('03-slots', () => {
    const { game } = window;
    game.startRun('ranged', 2, 'The Quiet Blade');
    game.exitRun(true);
    game.startRun('melee', 3);
    const { player } = game.run;
    player.level = 62;
    game.run.difficulty = 3;
    game.run.playtime = 41830;
    game.run.bossesDefeated.push(1, 2);
    player.levelCap = 100;
    player.setPath(['barbarian', 'berserker'], 2);
    game.exitRun(true);
    window.game.changeState('SlotSelect', { mode: 'load' });
    window.step(0.1);
  });
  await scene('03-save-book', () => { window.game.changeState('SaveDetail', { slot: 3 }); window.step(1); });
  for (const id of ['stats', 'skills', 'titles']) {
    await scene(`03-save-${id}`, (tab) => { const { book } = window.game.currentState; book.selectTab(book.indexOf(tab)); window.step(0.6); }, id);
  }
  await scene('03-save-rename', () => { const state = window.game.currentState; Object.assign(window.game.input.mouse, state.renameButton); window.game.input.pressed.push({ code: 'Mouse0', time: 0 }); window.step(0.3); });
  await scene('03-menu-continue', () => { window.game.changeState('Menu'); window.step(1); });
  await scene('03-menu-eyes', () => { window.step(9); });
  await scene('03-menu-settings', () => { window.game.currentState.settingsPanel.open(); window.step(0.1); });
  await scene('03-name', () => { window.game.changeState('NameJourney', { classId: 'melee', slot: 1 }); window.step(0.2); });
  await scene('03-dive', () => { window.game.currentState.begin('Test'); window.step(0.7); });
  await scene('04-guide', () => { window.game.startRun('melee', 1); window.step(3); });
  await scene('05-map', () => {
    window.game.run.guide.skipped = true;
    window.game.guide.reset();
    window.game.currentState.closeGuide();
    window.step(0.5);
  });
  await scene('06-pause', () => {
    window.game.input.pressed.push({ code: 'Escape', time: window.game.clock });
    window.step(0.1);
  });
  await scene('07-character-level', () => {
    const { game } = window;
    game.input.pressed.push({ code: 'Escape', time: game.clock });
    window.step(0.1);
    game.currentState.enemies = [];
    for (const [id, count] of [['shard1', 12], ['crystal1', 6], ['core1', 2], ['shard2', 3]]) game.run.player.inventory.add(id, count);
    game.currentState.openCharacterScreen();
    window.step(0.6);
  });
  for (const [index, name] of ['stats', 'skills'].entries()) {
    await scene(`08-character-${index + 1}-${name}`, (id) => {
      const screen = window.game.currentState.characterScreen;
      screen.selectTab(screen.indexOf(id));
      window.step(0.3);
    }, name);
  }
  await scene('08-journal-inventory', () => {
    const { currentState: state } = window.game;
    state.characterScreen.close();
    window.step(0.5);
    state.openJournal();
    window.step(0.8);
  });
  await scene('09-fight', () => {
    const { game } = window;
    game.exitRun(false);
    game.startRun('ranged', 1);
    game.run.guide.skipped = true;
    game.guide.reset();
    window.step(0.1);
    const { player, enemies } = game.currentState;
    const legend = enemies.find((enemy) => enemy.tierId === 'legend');
    Object.assign(legend, { x: player.x + 150, y: player.y - 60, attackType: 'red', attackStyle: 'slash', state: 'chasing' });
    legend.faceToward(player);
    legend.beginWindup();
    window.step(0.7);
  });
  for (const difficulty of [2, 3]) {
    await scene(`09-area-${difficulty}-camp`, (level) => {
      const { game } = window;
      game.run.difficulty = level;
      game.changeState('Map', { resume: true, rescale: true, player: game.run.player });
      const state = game.currentState;
      const camp = state.map.landscape.camps[1];
      Object.assign(state.player, { x: camp.x, y: camp.y + 330 });
      window.step(1);
    }, difficulty);
    await scene(`09-area-${difficulty}-map`, () => {
      window.game.currentState.openMap();
      window.step(0.5);
    });
  }
  for (const [name, x, y] of [['snow', 2170, 980], ['desert', 8000, 5650], ['rain', 4500, 3300]]) {
    await scene(`09-biome-${name}`, (at) => {
      const { game } = window;
      const state = game.currentState;
      if (state.paused) {
        game.input.pressed.push({ code: 'Escape', time: game.clock });
        window.step(0.2);
      }
      Object.assign(state.player, at);
      state.weather.entries.forEach((entry) => Object.assign(entry, { level: entry.settings.cycle.strong, strong: true, left: 60 }));
      window.step(1);
    }, { x, y });
  }
  await scene('10-boss-walk-in', () => { window.game.changeState('BossRoom', { player: window.game.run.player }); window.step(0.6); });
  await scene('10-boss-shards', () => window.step(3.5));
  await scene('10-boss-intro', () => window.step(1.5));
  await scene('11-boss-fight', () => window.step(3.5));
  await scene('12-defeat', () => {
    window.game.run.player.hp = 0;
    for (let i = 0; i < 600 && window.game.currentStateName !== 'End'; i++) window.game.update();
    window.step(0.5);
  });
  await scene('12-zen-defeated', () => {
    const { game } = window;
    game.reviveRun();
    game.changeState('BossRoom', { player: game.run.player });
    const room = game.currentState;
    room.intro.finish(false);
    window.step(0.5);
    room.boss.takeDamage(1e9, game.clock, room.player);
    window.step(2.5);
  });
  await scene('12-zen-walk-out', () => window.step(3));
  await scene('12-victory', () => { for (let i = 0; i < 900 && window.game.currentStateName !== 'End'; i++) window.game.update(); window.step(1); });
  await scene('13-tutorial-hub', () => { window.game.exitRun(false); window.game.startTutorial(); window.step(2); });
  await scene('13-glossary', () => { window.game.currentState.hub.showPage('glossary'); window.step(0.2); });
  await scene('14-lesson', () => { window.game.changeState('Tutorial', { lessonId: 'defend', classId: 'melee' }); window.step(2); });
};
