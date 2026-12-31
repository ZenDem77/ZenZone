const BUILDS = [
  ['assassin-heavy', 'dagger', ['shadowbound', 'stormbound', 'umbra'], 4, 'heavy', null],
  ['assassin-double', 'dagger', ['shadowbound', 'stormbound', 'umbra'], 4, 'passives', 'double'],
  ['assassin-start', 'dagger', [], 0, 'attack', null],
  ['swordsman-heavy', 'melee', ['barbarian', 'berserker', 'warbringer'], 4, 'heavy', 'strike'],
  ['swordsman-skill', 'melee', ['knight', 'paladin', 'dawnbringer'], 4, 'skill', null],
  ['archer-heavy', 'ranged', ['marksman', 'deadeye', 'astralHunter'], 4, 'heavy', 'pierce'],
  ['archer-skill', 'ranged', ['windrunner', 'tempest', 'stormlord'], 4, 'skill', null],
  ['summoner-heavy', 'summon', ['houndmaster', 'packAlpha', 'wildSovereign'], 4, 'heavy', 'call'],
  ['summoner-ultimate', 'summon', ['warden', 'beastbound', 'wildheart'], 4, 'ultimate', 'claws'],
  ['summoner-start', 'summon', [], 0, 'passives', null],
  ['mage-heavy', 'mage', ['emberMage', 'pyromancer', 'cataclyst'], 4, 'heavy', 'lightning'],
  ['mage-ice', 'mage', ['tideMage', 'cryomancer', 'winterborn'], 4, 'heavy', 'ice'],
  ['ronin-heavy', 'katana', ['duelist', 'blademaster', 'kensei'], 4, 'heavy', null],
  ['ronin-full', 'katana', ['duelist', 'blademaster', 'kensei'], 4, 'heavy', 'full'],
  ['ronin-uses', 'katana', ['duelist', 'blademaster', 'kensei'], 4, 'skill', 'uses'],
  ['ronin-moon', 'katana', ['duelist', 'blademaster', 'kensei'], 4, 'passives', 'moon'],
  ['ronin-start', 'katana', [], 0, 'defend', null],
  ['reaper-start', 'scythe', [], 0, 'heavy', 'charge'],
  ['reaper-drink', 'scythe', ['laughing', 'psycho', 'death'], 4, 'heavy', 'charge'],
  ['reaper-skill', 'scythe', ['laughing', 'psycho', 'death'], 4, 'skill', 'cuts'],
  ['reaper-wound', 'scythe', ['laughing', 'psycho', 'death'], 4, 'skill', 'wound'],
  ['reaper-steps', 'scythe', ['laughing', 'psycho', 'death'], 4, 'attack', 'steps'],
  ['reaper-blood', 'scythe', ['laughing', 'psycho', 'death'], 4, 'passives', 'blood'],
  ['reaper-ultimate', 'scythe', ['laughing', 'psycho', 'death'], 4, 'ultimate', 'agony'],
  ['reaper-wild', 'scythe', ['laughing', 'psycho', 'death'], 4, 'ultimate', 'wild'],
];

export default async (page) => {
  await page.open();
  await page.evaluate(() => {
    const { game } = window;
    game.loading.instant = true;
    window.skills = (classId, path, rank, slot, part) => {
      Object.assign(game, { suspended: null, run: null });
      game.startRun(classId, 1, 'Snow');
      game.run.guide.skipped = true;
      game.run.difficulty = 3;
      game.guide.reset();
      const { player } = game.run;
      Object.assign(player, { levelCap: 100, level: 90 });
      player.setPath(path, rank);
      game.changeState('Map', { resume: true, rescale: true, player });
      const state = game.currentState;
      state.openCharacterScreen();
      window.step(0.6);
      const { characterScreen: screen } = state;
      screen.selectTab(screen.indexOf('skills'));
      screen.activeTab.jump(slot, part);
      window.step(0.6);
    };
  });
  for (const [name, ...build] of BUILDS) {
    await page.evaluate((...args) => window.skills(...args), ...build);
    await page.shot(name);
  }
  await page.evaluate(() => {
    window.skills('dagger', ['shadowbound', 'stormbound'], 0, 'heavy', null);
    const { player, characterScreen: { activeTab } } = window.game.currentState;
    player.setPath(['shadowbound', 'stormbound', 'umbra'], 1);
    activeTab.follow('heavy/bolt', activeTab.shown(activeTab.pages(player)));
    window.step(0.3);
  });
  await page.shot('linked');
  await page.evaluate(() => {
    const { game } = window;
    game.exitRun(true);
    game.changeState('SaveDetail', { slot: 1 });
    window.step(1);
    const { book } = game.currentState;
    book.selectTab(book.indexOf('skills'));
    window.step(1);
  });
  await page.shot('save-book');
};
