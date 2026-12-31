import { openBrowser, wait } from './browser.mjs';

const option = (name, fallback) => process.argv.find((part) => part.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const scenes = option('scenes', 'calm,fight,kiyo,moonglass,zen,dungeon').split(',');
const accelerated = process.argv.includes('--gpu');
const page = await openBrowser({ name: 'chrome', extra: accelerated ? [] : ['--disable-gpu', '--disable-accelerated-2d-canvas'] });
try {
  await page.start();
  await wait(1200);
  for (const scene of scenes) {
    const rows = await page.evaluate(async (name) => {
      const { game } = window;
      game.running = false;
      Object.assign(game, { run: null, suspended: null });
      game.loading.instant = true;
      game.startRun('ranged', 1, 'QA');
      game.run.guide.skipped = true;
      game.guide.reset();
      const { player } = game.run;
      game.run.difficulty = 3;
      player.levelCap = 100;
      player.level = 90;
      player.setPath(['windrunner', 'tempest', 'stormlord'], 4);
      game.changeState('Map', { resume: true, rescale: true, player });
      const map = game.currentState;
      if (name === 'zen') { game.changeState('BossRoom', { player }); game.currentState.intro.finish(false); }
      if (name === 'moonglass') { map.bossList.open(); map.sinkInto(map.bossList.entry); map.bossList.close(); game.currentState.intro.skip(); }
      if (name === 'kiyo') { const den = map.map.ponds.find((pond) => pond.stirs); Object.assign(player, { x: den.x, y: den.y + (den.maxRadius ?? 300) + 120 }); map.map.resolveCircle(player); }
      if (name === 'dungeon') {
        const gate = { id: 1, rank: 'B', theme: 'amber', x: map.map.center.x, y: map.map.center.y, seed: 5, level: 90, progress: { floor: 4, picks: [0, 0, 0, 0, 0], cleared: false, fallen: [], looted: false, held: {}, pending: 0, offers: 0 } };
        game.run.gates.open = [gate];
        game.changeState('Dungeon', { player, gate });
        game.currentState.intro?.skip();
      }
      if (name === 'fight') for (let i = 0; i < 20; i++) {
        const enemy = map.spawner.createEnemy('elite', { x: player.x + Math.cos(i * 2.4) * 250, y: player.y + Math.sin(i * 2.4) * 250 });
        Object.assign(enemy, { state: 'chasing', hp: 1e12, maxHp: 1e12 });
        map.enemies.push(enemy);
      }
      for (let i = 0; i < 60; i++) { game.update(); player.hp = player.maxHp; }
      game.render();
      const probe = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
      const flush = () => { probe.drawImage(game.canvas, 0, 0, 1, 1); probe.getImageData(0, 0, 1, 1); };
      const spent = new Map();
      const stack = [];
      const undo = [];
      const wrap = (owner, method, label) => {
        const own = Object.hasOwn(owner, method);
        const real = owner[method];
        owner[method] = function timed(...args) {
          if (args[0] !== game.ctx) return real.apply(this, args);
          flush();
          const frame = { child: 0 };
          stack.push(frame);
          const from = performance.now();
          const result = real.apply(this, args);
          flush();
          const took = performance.now() - from;
          stack.pop();
          if (stack.length) stack.at(-1).child += took;
          const row = spent.get(label) ?? { own: 0, calls: 0 };
          row.own += took - frame.child;
          row.calls++;
          spent.set(label, row);
          return result;
        };
        undo.push(() => { if (own) owner[method] = real; else delete owner[method]; });
      };
      const seen = new Set();
      const visit = (thing, label, depth) => {
        if (!thing || typeof thing !== 'object' || seen.has(thing) || depth > 3) return;
        const kind = thing.constructor?.name;
        if (thing === game || !kind || /Canvas|Element|Context|Audio|Map$|Set$/.test(kind) && kind !== 'GameMap' && kind !== 'ArenaMap' && kind !== 'DungeonMap') return;
        seen.add(thing);
        if (Array.isArray(thing)) { thing.slice(0, 40).forEach((item) => visit(item, label, depth + 1)); return; }
        for (let proto = Object.getPrototypeOf(thing); proto && proto !== Object.prototype; proto = Object.getPrototypeOf(proto)) {
          for (const method of Object.getOwnPropertyNames(proto)) if (/^render/.test(method) && typeof Object.getOwnPropertyDescriptor(proto, method).value === 'function' && !Object.hasOwn(thing, method)) wrap(thing, method, `${kind}.${method}`);
        }
        for (const key of Object.keys(thing)) if (key !== 'game' && key !== 'tier') visit(thing[key], `${label}.${key}`, depth + 1);
      };
      visit(game.currentState, name, 0);
      const { Backdrop } = await import('/ui/Backdrop.js');
      wrap(Backdrop, 'render', 'Backdrop.render');
      const frames = 10;
      for (let i = 0; i < frames; i++) { game.update(); game.render(); }
      undo.forEach((back) => back());
      return [...spent].map(([part, { own, calls }]) => ({ part, ownMs: +(own / frames).toFixed(2), calls: calls / frames })).sort((a, b) => b.ownMs - a.ownMs).slice(0, 24);
    }, scene);
    console.log(scene);
    console.table(rows);
  }
} finally {
  await page.close();
}
process.exit();
