export default async (page) => {
  await page.open();
  const rows = await page.evaluate(async () => {
    const { CLASSES } = await import('/data/classes.js');
    const { TouchMode } = await import('/systems/TouchMode.js');
    const { game } = window;
    const { ctx } = game;
    const found = new Set();
    let checked = 0;
    game.loading.instant = true;
    const open = (classDef, path, rank) => {
      game.suspended = null;
      game.run = null;
      game.startRun(classDef.id, 1, 'QA');
      game.run.guide.skipped = true;
      game.guide.reset();
      const { player } = game.run;
      Object.assign(player, { levelCap: 100, level: 100 });
      player.setPath(path, rank);
      game.changeState('Map', { resume: true, rescale: true, player });
      return player;
    };
    const page = (id) => {
      const { characterScreen: screen } = game.currentState;
      const tab = screen.pages.find(({ definition }) => definition.id === id);
      screen.selectTab(screen.tabs.indexOf(tab));
      return { tab, rect: screen.contentRect };
    };
    const checkClass = (player, simple, note) => {
      const { tab, rect } = page('class');
      const box = tab.detailRect(rect, player);
      for (const node of tab.nodes(rect, player)) {
        const parts = tab.partsFor(node, player, simple);
        for (const { name, text } of parts) {
          checked++;
          const lines = tab.wrap(ctx, text, box.width - tab.page.detail.padding * 2, tab.words.small).length;
          const step = tab.lineStep(box, parts.length, lines);
          if (step < tab.words.small * 1.1) found.add(`class page: ${node.stage?.name ?? node.minor.name}, ${name}: ${lines} lines, ${step.toFixed(1)} px each${note}`);
        }
      }
    };
    const checkSkills = (player, note) => {
      const { tab, rect } = page('skills');
      const { gap, cooldown, text, line, stats, row } = tab.view.skills.body;
      const cards = tab.cards(player, game.currentState);
      const tile = tab.tileRect(rect, 0, cards.length);
      for (const { title, description, stats: numbers } of cards) {
        checked++;
        const lines = tab.wrap(ctx, description, rect.width, tab.words.body).length;
        const over = tile.y + tile.height + gap + cooldown + text + lines * line + stats + numbers.length * row - rect.y - rect.height;
        if (over > row) found.add(`skills page: ${player.className}, ${title}: ${Math.round(over - row)} px too long${note}`);
      }
    };
    for (const classDef of CLASSES) for (const first of classDef.paths) for (const last of first.finals) {
      const path = [first.id, first.next.id, last.id];
      for (const depth of [0, 1, 2, 3]) for (const rank of depth ? [0, 1, 2, 3, 4] : [0]) {
        const player = open(classDef, path.slice(0, depth), rank);
        for (const touch of [false, true]) for (const simple of [false, true]) {
          TouchMode.on = touch;
          game.tutorialProgress.simpleMode = simple;
          const note = `${simple ? ' (simple)' : ''}${touch ? ' (touch)' : ''}`;
          checkClass(player, simple, note);
          checkSkills(player, note);
        }
        TouchMode.on = false;
      }
    }
    return [`${checked} descriptions checked, ${found.size} do not fit`, ...found];
  });
  console.log(rows.join('\n'));
};
