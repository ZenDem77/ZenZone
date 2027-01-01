const SMALLEST = { text: 19.4, button: 60 };
const only = process.env.ONLY?.split(',');

export default async (page) => {
  await page.open();
  await page.evaluate(() => {
    const seen = new Map();
    const proto = CanvasRenderingContext2D.prototype;
    for (const name of ['fillText']) {
      const real = proto[name];
      proto[name] = function draw(text, ...rest) {
        if (this.canvas === window.game.canvas && this.globalAlpha > 0.05 && String(text).trim().length > 1) {
          const { a, b } = this.getTransform();
          const size = (Number.parseFloat(this.font.match(/([\d.]+)px/)[1]) * Math.hypot(a, b)) / window.game.sharpness;
          seen.set(String(text), Math.round(size * 10) / 10);
        }
        return real.call(this, text, ...rest);
      };
    }
    window.audit = async (limits) => {
      const { TouchTargets } = await import('/systems/TouchTargets.js');
      const { KEYBOARD_WORDS } = await import('/data/touchWords.js');
      seen.clear();
      window.game.render();
      const texts = [...seen].filter(([, size]) => size < limits.text).sort((one, other) => one[1] - other[1]);
      const layout = window.game.touchLayout();
      const targets = layout.mode === 'menu' || window.game.currentState.paused ? TouchTargets.list : layout.buttons.map(({ x, y, radius }) => ({ x: x - radius, y: y - radius, width: radius * 2, height: radius * 2 }));
      const { list } = TouchTargets;
      const missed = (target) => {
        const middle = TouchTargets.middle(target);
        const spots = [-1, -0.5, 0, 0.5, 1].flatMap((down) => [-1, -0.5, 0, 0.5, 1].map((across) => ({ x: middle.x + (across * limits.button) / 2, y: middle.y + (down * limits.button) / 2 })));
        return !list.includes(target) || spots.filter((spot) => TouchTargets.at(spot).target === target).length < 20;
      };
      const buttons = targets.filter((target) => Math.min(target.width, target.height) < limits.button && missed(target)).map(({ width, height }) => `${Math.round(width)}x${Math.round(height)}`);
      const keys = [...seen.keys()].filter((text) => KEYBOARD_WORDS.test(text));
      return { all: seen.size, keys, texts, targets: targets.length, buttons };
    };
    window.key = (code) => { window.game.input.pressed.push({ code, time: window.game.clock }); window.step(0.1); };
    window.play = (id = 'melee', path = [], level = 60) => {
      const { game } = window;
      [game.currentState.characterScreen, game.currentState.journal].filter(Boolean).forEach((book) => { book.phase = 'closed'; });
      game.suspended = null;
      game.run = null;
      game.startRun(id, 1, 'Test');
      game.run.guide.skipped = true;
      game.guide.reset();
      const { player } = game.run;
      Object.assign(game.run, { difficulty: 3 });
      player.levelCap = 100;
      player.level = level;
      player.setPath(path);
      player.hp = player.maxHp;
      game.changeState('Map', { resume: true, rescale: true, player });
      const state = game.currentState;
      state.enemies = [];
      state.spawner.update = () => {};
      window.step(1);
      return state;
    };
    window.book = (id) => {
      const state = window.game.currentState;
      const book = [state.characterScreen, state.journal].find((screen) => screen.pages.some((tab) => tab.definition.id === id));
      if (!book.active) {
        [state.characterScreen, state.journal].forEach((screen) => { screen.phase = 'closed'; });
        state.showBook(book);
        window.step(0.6);
      }
      const index = book.tabs.findIndex((tab) => tab.definition.id === id);
      if (index < 0) throw new Error(`No page ${id}: ${book.tabs.map((tab) => tab.definition.id)}`);
      book.selectTab(index);
      book.activeTab.onOpen(window.game.currentState.characterContext());
      window.step(0.3);
    };
  });
  let bad = 0;
  const scene = async (name, action, ...args) => {
    if (only && !only.some((part) => name.includes(part))) return;
    try {
      await page.evaluate(action, ...args);
    } catch (error) {
      console.log(`!! ${name}: ${error.message.split('\n')[0]}`);
      return;
    }
    const { all, keys, texts, targets, buttons } = await page.evaluate((limits) => window.audit(limits), SMALLEST);
    bad += texts.length + buttons.length + keys.length;
    keys.forEach((text) => console.log(`!! ${name} names a key: ${text}`));
    console.log(`${name}: ${texts.length}/${all} texts too small, ${buttons.length}/${targets} buttons too small`);
    if (process.env.LIST) {
      texts.slice(0, Number(process.env.LIST)).forEach(([text, size]) => console.log(`     ${size} ${text.slice(0, 60)}`));
      if (buttons.length > 0) console.log(`     buttons ${[...new Set(buttons)].join(' ')}`);
    }
    await page.shot(name);
  };
  await scene('01-menu', () => { window.play(); window.game.exitRun(true); window.step(1); });
  await scene('02-settings', () => { window.game.changeState('Menu'); window.game.currentState.settingsPanel.open(); window.step(0.2); });
  await scene('03-patch-notes', () => { window.game.changeState('PatchNotes'); window.step(0.5); });
  await scene('03-classes', () => { window.game.changeState('ClassSelect'); window.step(0.3); });
  await scene('03-classes-advanced', () => { window.game.currentState.showGroup('advanced'); window.step(1); });
  for (const id of ['melee', 'summon', 'katana', 'scythe', 'dagger']) {
    await scene(`03-upgrades-${id}`, (classId) => {
      const state = window.game.currentState;
      state.select(state.players.get(classId).classDef);
      state.showTab('upgrades');
      window.step(1);
    }, id);
  }
  await scene('04-saves', () => { window.play('ranged', ['marksman', 'deadeye']); window.game.exitRun(true); window.game.changeState('SlotSelect', { mode: 'load' }); window.step(0.3); });
  await scene('04-saves-empty', () => { window.game.currentState.select(5); window.step(0.3); });
  await scene('04-saves-new', () => { window.game.changeState('SlotSelect', { mode: 'new', classId: 'ranged', slot: 1 }); window.step(0.3); });
  await scene('05-save-book', () => { window.play('melee', ['barbarian', 'berserker']); window.game.exitRun(true); window.game.changeState('SaveDetail', { slot: 1 }); window.step(1); });
  for (const id of ['stats', 'skills', 'titles', 'companion', 'memories', 'inventory']) {
    await scene(`05-save-${id}`, (tab) => {
      if (tab === 'stats') {
        window.play('melee', ['knight', 'paladin', 'dawnbringer'], 80);
        const { run } = window.game;
        Object.assign(run.companion, { found: true, named: true });
        run.keepsakes.push('matt', 'qyrie');
        run.quests.finished.push('pages');
        for (const item of ['shard1', 'crystal1', 'core1', 'shard2', 'totem', 'campfireKit', 'waystoneShard', 'fateCoin']) run.player.inventory.add(item, 4);
        window.game.exitRun(true);
        window.game.changeState('SaveDetail', { slot: 1 });
      }
      const { book } = window.game.currentState;
      if (book.indexOf(tab) < 0) throw new Error(`No page ${tab}`);
      book.selectTab(book.indexOf(tab));
      window.step(0.6);
    }, id);
  }
  await scene('06-rename', () => { const state = window.game.currentState; Object.assign(window.game.input.mouse, { x: 0, y: 0 }); state.prompt.open({ title: { standard: 'Rename', simple: 'Rename' }, confirm: { standard: 'Save name', simple: 'Save' }, value: 'Test' }); window.step(0.3); });
  await scene('07-delete', () => { const state = window.game.currentState; state.prompt.close(); state.deletePrompt.open({ slot: 1, data: state.preview.data }); window.step(0.2); });
  await scene('08-name', () => { window.game.changeState('NameJourney', { classId: 'melee', slot: 2 }); window.step(0.3); });
  await scene('09-guide', () => { window.game.startRun('melee', 1); window.step(3); });
  await scene('10-map', () => { const state = window.play(); const camp = state.map.landscape.camps[1]; Object.assign(state.player, { x: camp.x, y: camp.y + 330 }); state.game.run.quests.accept('apples', false); window.step(1); });
  await scene('11-fight', () => {
    const state = window.game.currentState;
    for (const [tier, x, y] of [['elite', 200, -40], ['common', -160, 60], ['legend', 260, 120]]) state.enemies.push(Object.assign(state.spawner.createEnemy(tier, { x: state.player.x + x, y: state.player.y + y }), { level: 60, dormantUntil: Infinity }));
    window.step(0.5);
  });
  await scene('12-pause', () => { window.key('Escape'); window.step(0.3); });
  await scene('13-world-map', () => { window.play().openMap(); window.step(0.6); });
  await scene('14-talk', () => {
    const state = window.play();
    const giver = state.settlements.residents.find((resident) => resident.id === 'ysolde');
    Object.assign(state.player, { x: giver.x + 10, y: giver.y + 90 });
    window.step(1.5);
    window.key('KeyF');
    window.step(2);
  });
  for (const [index, id] of ['level', 'stats', 'skills', 'class', 'inventory', 'quests', 'titles', 'companion', 'memories'].entries()) {
    await scene(`2${index}-book-${id}`, (tab) => {
      if (tab === 'level') {
        window.play('melee', ['knight', 'paladin', 'dawnbringer'], 80);
        const { game } = window;
        const { run } = game;
        Object.assign(run.companion, { found: true, named: true });
        run.quests.finished.push('pages', 'witness', 'keybearer');
        ['apples', 'bait', 'prowler'].forEach((quest) => run.quests.accept(quest, false));
        for (const item of ['shard1', 'crystal1', 'core1', 'shard2', 'totem', 'campfireKit', 'waystoneShard', 'fateCoin']) run.player.inventory.add(item, 4);
        window.step(1);
      }
      window.book(tab);
    }, id);
  }
  for (const [page, part] of [['quests', 'story'], ['quests', 'trust'], ['companion', 'keepsakes']]) {
    await scene(`28-book-${page}-${part}`, (tab, id) => { window.book(tab); window.game.currentState.journal.activeTab.show(id); for (let i = 0; i < 12; i++) window.step(0.05); }, page, part);
  }
  await scene('29-gate-key', () => {
    const state = window.play('melee', ['barbarian', 'berserker'], 85);
    state.player.inventory.add('gateKeyS', 1);
    window.book('inventory');
    const tab = state.journal.activeTab;
    tab.select('gateKeyS');
    tab.asking = true;
    window.step(0.3);
  });
  await scene('30-ronin-scroll', () => { window.play('katana', []).game.run.scroll.open(window.game.run.scroll.all[0].id); window.book('scroll'); });
  await scene('31-reaper-skills', () => { window.play('scythe', []).game.run.scroll.open(window.game.run.scroll.all[0].id); window.book('skills'); });
  await scene('32-reaper-notes', () => window.book('scroll'));
  await scene('33-reaper-combos', () => { const { activeTab } = window.game.currentState.characterScreen; activeTab.show(activeTab.book.combos.id, 0, window.game.run.player); window.step(0.3); });
  await scene('34-assassin-about', () => { window.play('dagger', []); window.game.exitRun(true); window.game.changeState('ClassSelect', { classId: 'dagger' }); window.step(1); });
  await scene('34-assassin-saves', () => { window.play('dagger', ['shadowbound', 'stormbound', 'umbra'], 85); window.game.exitRun(true); window.game.changeState('SlotSelect', { mode: 'load' }); window.step(1); });
  await scene('34-assassin-stats', () => { window.play('dagger', ['shadowbound', 'stormbound', 'umbra'], 85); window.book('stats'); });
  await scene('34-assassin-skills', () => { window.book('skills'); window.game.currentState.characterScreen.activeTab.jump('ultimate'); window.step(0.3); });
  for (const [id, part] of [['shadowbound', 0], ['stormbound', 0], ['stormbound', 2], ['umbra', 0], ['umbra', 1]]) {
    await scene(`34-assassin-class-${id}-${part}`, (stage, index) => {
      window.book('class');
      const { contentRect, activeTab } = window.game.currentState.characterScreen;
      activeTab.picked = activeTab.nodes(contentRect, window.game.run.player).find((node) => node.stage?.id === stage);
      activeTab.part = index;
      window.step(0.3);
    }, id, part);
  }
  await scene('35-assassin-fight', () => {
    const state = window.play('dagger', ['shadowbound', 'stormbound', 'umbra'], 85);
    for (const [tier, x, y] of [['elite', 130, -30], ['common', -160, 60]]) state.enemies.push(Object.assign(state.spawner.createEnemy(tier, { x: state.player.x + x, y: state.player.y + y }), { level: 60, dormantUntil: Infinity }));
    state.player.current.set(1);
    window.step(1);
  });
  await scene('36-assassin-link', () => { window.play('dagger', []).game.run.scroll.open(window.game.run.scroll.all[0].id); window.book('scroll'); });
  await scene('37-assassin-combos', () => { const { activeTab } = window.game.currentState.characterScreen; activeTab.show(activeTab.book.combos.id, 0, window.game.run.player); window.step(0.6); });
  await scene('40-boss', () => { const state = window.play('melee', ['knight', 'paladin', 'dawnbringer'], 90); window.game.changeState('BossRoom', { player: state.player }); window.game.currentState.intro.finish(false); window.step(1); });
  await scene('43-kiyo', () => { const state = window.play('melee', ['knight', 'paladin', 'dawnbringer'], 85); state.lair.log.seen = true; Object.assign(state.player, { x: state.lair.lake.x - 260, y: state.lair.lake.y }); state.lair.wake(state); window.step(1.4); });
  await scene('44-kiyo-ending', () => { const state = window.game.currentState; state.player.hp = state.player.maxHp; state.lair.head.hp = 1; window.step(4.5); });
  await scene('41-dungeon', () => {
    const state = window.play('melee', ['knight', 'paladin', 'dawnbringer'], 80);
    const gate = window.game.run.gates.open[0];
    window.game.changeState('Dungeon', { player: state.player, gate });
    window.step(1.5);
  });
  await scene('42-blessings', () => { const state = window.game.currentState; state.progress.pending = 1; state.pickWait = 9; state.updatePick(1); window.step(1.2); if (!state.picker.active) throw new Error('No blessings'); });
  await scene('42-blessings-chosen', () => { window.game.currentState.picker.choose(1); window.step(0.2); });
  await scene('45-moonglass', () => {
    const state = window.play('melee', ['barbarian', 'berserker'], 85);
    window.game.run.arena.seen = true;
    Object.assign(state.player, state.moonglass.place.edge);
    window.step(0.5);
    state.openBossList();
    window.step(0.5);
  });
  await scene('46-moonglass-fight', () => {
    const state = window.game.currentState;
    state.bossList.close();
    state.paused = false;
    state.sinkInto(state.bossList.entry);
    window.game.currentState.intro.skip();
    window.step(1);
  });
  await scene('46-moonglass-stun', () => {
    const state = window.game.currentState;
    window.game.run.arena.noteStun(state.entry.id, 90000);
    state.foe.dormantUntil = -Infinity;
    state.foe.collapse(state);
    window.step(1);
    if (!state.foe.stun.active) throw new Error('No stun');
  });
  await scene('46-moonglass-pash-breath', () => {
    const state = window.game.currentState;
    if (state.entry.id !== 'pash') throw new Error('Another boss');
    state.fight({ intro: false });
    Object.assign(state.foe, { dormantUntil: -Infinity, state: 'chasing' });
    state.foe.brain.restUntil = Infinity;
    window.step(0.5);
    state.foe.perform('surge', 0, state);
    window.step(1.5);
  });
  await scene('46-moonglass-pash-scene', () => {
    const state = window.game.currentState;
    for (let index = 0; index < 60 && !state.ultimateScene; index++) window.step(0.1);
    window.step(state.ultimateScene.beats.hit + 0.2);
  });
  await scene('46-moonglass-pash-after', () => {
    const state = window.game.currentState;
    window.step(4);
    if (state.ultimateScene) throw new Error('The scene never ends');
  });
  await scene('46-moonglass-yori-blades', async () => {
    const { ARENA_BOSSES } = await import('/data/arenaBosses/index.js');
    const arena = window.game.currentState;
    window.pash = arena.entry;
    arena.entry = ARENA_BOSSES.find(({ id }) => id === 'yori');
    arena.map.dress(arena.entry);
    arena.fight({ intro: false });
    const { foe, player, map } = arena;
    Object.assign(foe, { dormantUntil: -Infinity, state: 'chasing', x: map.center.x, y: map.center.y - 160 });
    foe.brain.restUntil = Infinity;
    Object.assign(player, { x: map.center.x + 60, y: map.center.y + 160 });
    window.step(0.3);
    foe.perform('roads', 0, arena);
    window.step(4);
  });
  await scene('46-moonglass-yori-immune', async () => {
    const { DamageSystem } = await import('/systems/DamageSystem.js');
    const arena = window.game.currentState;
    arena.foe.hp = arena.foe.leastHp;
    window.step(0.1);
    DamageSystem.refuse(arena.foe, arena);
    window.step(0.1);
  });
  await scene('46-moonglass-yori-star', () => {
    const arena = window.game.currentState;
    for (let index = 0; index < 120 && !arena.ultimateScene; index++) window.step(0.1);
    window.step(1.2);
  });
  await scene('46-moonglass-yori-after', () => {
    const arena = window.game.currentState;
    for (let index = 0; index < 120 && (arena.ultimateScene || arena.foe.star); index++) window.step(0.1);
    window.step(1);
    arena.entry = window.pash;
    arena.map.dress(arena.entry);
  });
  await scene('47-moonglass-pause', () => { window.key('Escape'); window.step(0.3); });
  await scene('48-moonglass-result', () => {
    const state = window.game.currentState;
    state.paused = false;
    state.player.hp = 0;
    for (let index = 0; index < 80 && !state.result; index++) window.step(0.1);
    window.step(0.6);
    if (!state.result) throw new Error('No result');
  });
  await scene('50-defeat', () => { window.play(); window.game.run.player.hp = 0; for (let i = 0; i < 600 && window.game.currentStateName !== 'End'; i++) window.game.update(); window.step(0.6); });
  await scene('51-victory', () => { const { player } = window.play(); window.game.changeState('End', { player, result: 'win' }); window.step(2); });
  await scene('52-other-tab', () => { window.play(); window.game.saveRun(); localStorage.setItem('zenzone.open.1', 'another'); window.game.checkTab(); window.step(0.1); });
  await scene('53-update', () => { window.game.otherTab.close(); window.game.run = null; window.game.changeState('Menu'); window.game.updateNotice.offer(() => {}); window.step(1); });
  for (const [name, from, seconds] of [['54-trip', 1, 2.3], ['55-trip-title', 2, 7]]) {
    await scene(name, new Function(`
      window.game.updateNotice.close();
      window.play();
      const { game } = window;
      game.run.difficulty = ${from};
      game.changeState('Crossing', { player: game.run.player, crystalGained: true });
      window.step(${seconds});
    `));
  }
  await scene('56-arrival', () => { window.step(2.2); });
  await scene('60-tutorial', () => { window.game.updateNotice.close(); window.game.run = null; window.game.changeState('Menu'); window.game.startTutorial(); window.step(2); });
  await scene('60-tutorial-world', () => { window.game.currentState.hub.showPage('world'); window.step(0.5); });
  await scene('61-glossary', () => { window.game.currentState.hub.showPage('glossary'); window.step(0.3); });
  await scene('62-lesson', () => { window.game.changeState('Tutorial', { lessonId: 'defend', classId: 'melee' }); window.step(2); });
  await scene('63-lesson-levels', () => { window.game.changeState('Tutorial', { lessonId: 'levels', classId: 'melee' }); window.step(2); });
  console.log(`${bad} things too small in all`);
};
