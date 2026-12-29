export default async (page) => {
  await page.open();
  await page.evaluate(async () => {
    const { CLASSES } = await import('/data/classes.js');
    window.classes = CLASSES;
    let seen = [];
    const real = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function draw(text, x, y, ...rest) {
      const line = String(text).trim();
      if (this.canvas === window.game.canvas && this.globalAlpha > 0.3 && line.length > 1) {
        const size = this.measureText(line);
        const matrix = this.getTransform();
        const corners = [[-size.actualBoundingBoxLeft, -size.actualBoundingBoxAscent], [size.actualBoundingBoxRight, size.actualBoundingBoxDescent]].map(([dx, dy]) => matrix.transformPoint({ x: x + dx, y: y + dy }));
        const xs = corners.map((corner) => corner.x / window.game.sharpness);
        const ys = corners.map((corner) => corner.y / window.game.sharpness);
        seen.push({ line, left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) });
      }
      return real.call(this, text, x, y, ...rest);
    };
    window.look = () => {
      seen = [];
      const state = window.game.currentState;
      const hud = state.renderHudLayer;
      if (state.shownBook) state.renderHudLayer = () => {};
      window.game.render();
      if (hud) delete state.renderHudLayer;
      const { width, height } = window.game.canvas;
      const [w, h] = [width / window.game.sharpness, height / window.game.sharpness];
      const cut = seen.filter(({ left, right, top, bottom }) => right > 0 && left < w && bottom > 0 && top < h && (left < -1 || right > w + 1)).map(({ line }) => `cut "${line}"`);
      const over = [];
      seen.forEach((one, index) => seen.slice(index + 1).forEach((two) => {
        if (one.line === two.line) return;
        const wide = Math.min(one.right, two.right) - Math.max(one.left, two.left);
        const high = Math.min(one.bottom, two.bottom) - Math.max(one.top, two.top);
        if (wide > 6 && high > 4) over.push(`"${one.line.slice(0, 40)}" x "${two.line.slice(0, 40)}"`);
      }));
      return { texts: seen.length, problems: [...new Set([...cut, ...over])] };
    };
    window.shut = () => ['characterScreen', 'journal'].forEach((name) => { if (window.game.currentState[name]) window.game.currentState[name].phase = 'closed'; });
    window.play = (id, path, level, minors) => {
      const { game } = window;
      window.shut();
      game.suspended = null;
      game.run = null;
      game.startRun(id, 1, 'WWWWWWWWWWWWWWWWWWWWWWWW');
      game.run.guide.skipped = true;
      game.guide.reset();
      const { player } = game.run;
      game.run.difficulty = 3;
      game.run.playtime = 359999;
      player.levelCap = 100;
      player.level = level;
      player.setPath(path, minors);
      player.hp = player.maxHp;
      Object.assign(game.run.companion, { found: true, named: true });
      for (const item of ['shard1', 'crystal1', 'core1', 'shard2', 'totem', 'campfireKit', 'waystoneShard', 'fateCoin']) player.inventory.add(item, 9999);
      game.changeState('Map', { resume: true, rescale: true, player });
      game.currentState.enemies = [];
      game.currentState.spawner.update = () => {};
      window.step(0.5);
    };
  });
  let shown = 0;
  let screens = 0;
  const note = (name, { texts, problems }) => {
    screens++;
    shown += texts;
    problems.forEach((problem) => console.log(`${name}: ${problem}`));
  };
  for (const simple of process.env.WORDS === 'simple' ? [true] : process.env.WORDS === 'standard' ? [false] : [false, true]) {
    const builds = await page.evaluate((easy) => {
      window.game.tutorialProgress.simpleMode = easy;
      return window.classes.flatMap(({ id, paths }) => paths.flatMap((first) => first.finals.map((last) => [id, [first.id, first.next.id, last.id]])));
    }, simple);
    for (const [id, path] of builds) {
      await page.evaluate((classId, stages) => window.play(classId, stages, 100, 4), id, path);
      note(`${id} ${path[2]} map${simple ? ' simple' : ''}`, await page.evaluate(() => window.look()));
      const tabs = await page.evaluate(() => ['characterScreen', 'journal'].flatMap((screen) => {
        const { currentState: state } = window.game;
        window.shut();
        state.showBook(state[screen]);
        return state[screen].tabs.map(({ definition }, index) => ({ screen, index, tab: definition.id }));
      }));
      for (const { screen, index, tab } of tabs) {
        const found = await page.evaluate((name, at) => {
          const { currentState: state } = window.game;
          const book = state[name];
          if (state.shownBook !== book) {
            window.shut();
            state.showBook(book);
            window.step(0.6);
          }
          book.selectTab(at);
          book.activeTab.onOpen?.(window.game.currentState.characterContext());
          window.step(0.3);
          return window.look();
        }, screen, index);
        note(`${id} ${path[2]} ${tab}${simple ? ' simple' : ''}`, found);
        if (found.problems.length && process.env.SHOTS) await page.shot(`${id}-${path[2]}-${tab}${simple ? '-simple' : ''}`);
      }
    }
    for (const [name, action] of [['menu', () => window.game.changeState('Menu')], ['saves', () => window.game.changeState('SlotSelect', { mode: 'load' })], ['new save', () => window.game.changeState('SlotSelect', { mode: 'new', classId: 'melee', slot: 1 })]]) {
      await page.evaluate(() => { if (window.game.run) window.game.exitRun(true); });
      await page.evaluate(action);
      note(`${name}${simple ? ' simple' : ''}`, await page.evaluate(() => { window.step(1.2); return window.look(); }));
    }
    await page.evaluate(() => window.game.changeState('ClassSelect'));
    for (const id of await page.evaluate(() => window.classes.map((classDef) => classDef.id))) {
      for (const tab of ['about', 'upgrades']) {
        const found = await page.evaluate((classId, name) => {
          const state = window.game.currentState;
          state.select(window.classes.find((classDef) => classDef.id === classId));
          state.showTab(name);
          window.step(1.2);
          return window.look();
        }, id, tab);
        note(`classes ${id} ${tab}${simple ? ' simple' : ''}`, found);
      }
    }
    await page.evaluate(() => window.game.changeState('SaveDetail', { slot: 1 }));
    for (const tab of await page.evaluate(() => window.game.currentState.book.tabs.map(({ definition }) => definition.id))) {
      note(`save book ${tab}${simple ? ' simple' : ''}`, await page.evaluate((name) => {
        const { book } = window.game.currentState;
        book.selectTab(book.indexOf(name));
        window.step(0.6);
        return window.look();
      }, tab));
    }
  }
  console.log(`${screens} screens, ${shown} texts checked`);
};
