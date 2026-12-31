export default async (page) => {
  await page.open();
  const rows = await page.evaluate(async () => {
    const { CLASSES } = await import('/data/classes.js');
    const { TouchMode } = await import('/systems/TouchMode.js');
    const { RichText } = await import('/tutorial/RichText.js');
    const { TutorialText } = await import('/tutorial/TutorialText.js');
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
    const checkSkills = (player, simple, note) => {
      const { tab, rect } = page('skills');
      const { numbers, back, part: partLook } = tab.page;
      const { currentState: state } = game;
      const say = (words) => found.add(`skills page: ${player.className}, ${words}${note}`);
      const pages = tab.pages(player);
      const linked = new Set(pages.flatMap(({ parts }) => parts.flatMap(({ text, secret, notes }) => [text, secret?.text, ...notes].filter(Boolean).flatMap((entry) => RichText.tokens(TutorialText.pickRich(entry, simple)).map(({ term }) => term)))).filter(Boolean));
      const { isDone } = game.run.scroll ?? {};
      for (const known of isDone ? [false, true] : [false]) {
        if (isDone) game.run.scroll.isDone = () => known;
        for (const page of pages) for (const [index, part] of page.parts.entries()) {
          checked++;
          const place = tab.columns(rect, page);
          const room = place.bottom - place.top;
          const words = tab.layoutWords(ctx, place.width, part, state).height + (linked.has(`${page.slot}/${part.id}`) ? back.height : 0);
          if (words > room) say(`${part.name}: words ${Math.round(words - room)} px too long`);
          const height = tab.numbersHeight(part, state);
          if (height > room) say(`${part.name}: numbers ${Math.round(height - room)} px too long`);
          const list = tab.partRect(rect, index);
          if (page.parts.length > 1 && list.y + list.height > rect.y + rect.height) say(`${part.name}: the list is too long`);
          if (tab.measure(part.name, Math.ceil(partLook.name * 0.98)) > partLook.width - partLook.padding * 2) say(`${part.name}: the name is cut off`);
          for (const { label, value } of tab.numberRows(part, state).rows) {
            if (tab.measure(label, Math.ceil(numbers.label * 0.98), false) > numbers.width - tab.measure(value, numbers.value) - numbers.gap) say(`${part.name}: "${label}" is cut off`);
          }
        }
      }
      if (isDone) delete game.run.scroll.isDone;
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
          checkSkills(player, simple, note);
        }
        TouchMode.on = false;
      }
    }
    return [`${checked} descriptions checked, ${found.size} do not fit`, ...found];
  });
  console.log(rows.join('\n'));
};
