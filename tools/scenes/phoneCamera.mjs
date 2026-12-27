const shots = [
  ['ultimate-2d', { classId: 'melee', path: ['knight', 'paladin', 'dawnbringer'], solid: false }, [0.05, 0.5, 1.5, 2.6, 3.3, 3.6]],
  ['ultimate-3d', { classId: 'melee', path: ['knight', 'paladin', 'dawnbringer'], solid: true }, [0.05, 0.6, 2, 4, 5.5, 6.5]],
  ['flicker', { classId: 'katana', path: ['duelist', 'blademaster', 'kensei'], skill: true, solid: false }, [0.05, 0.5, 1, 1.6, 2.4]],
];

export default async (page) => {
  await page.open();
  const wanted = process.env.ONLY?.split(',');
  for (const [name, options, times] of shots.filter(([id]) => !wanted || wanted.includes(id))) {
    await page.evaluate(async ({ classId, path, solid, skill }) => {
      const { game } = window;
      const { SceneMode } = await import('/systems/SceneMode.js');
      SceneMode.apply({ flatScenes: !solid, scenesTold: true });
      game.run = null;
      game.startRun(classId, 1, 'Test');
      game.run.guide.skipped = true;
      game.guide.reset();
      const { player } = game.run;
      game.run.difficulty = 3;
      player.levelCap = 100;
      player.level = 90;
      player.setPath(path, 4);
      player.hp = player.maxHp;
      game.changeState('Map', { resume: true, rescale: true, player });
      const state = game.currentState;
      state.enemies = [];
      state.spawner.update = () => {};
      const { ultimates } = game;
      for (let i = 0; solid && i < 2000 && !ultimates.isReady(state); i++) {
        window.step(1 / 60);
        await new Promise((resolve) => setTimeout(resolve, 5));
      }
      window.step(1.5);
      state.enemies = [[150, -40], [190, 60]].map(([x, y]) => Object.assign(state.spawner.createEnemy('elite', { x: player.x + x, y: player.y + y }), { dormantUntil: Infinity, maxHp: 1e9, hp: 1e9 }));
      window.step(0.5);
      if (skill) player.pathSkill.use(game.clock, state, { x: 0, y: 0 });
      else {
        player.ultimate.charge = 1;
        game.input.pressed.push({ code: 'KeyQ', time: game.clock });
      }
      window.at = 0;
    }, options);
    for (const time of times) {
      const seen = await page.evaluate((until) => {
        window.step(until - window.at);
        window.at = until;
        const { camera, ultimateScene } = window.game.currentState;
        return `${ultimateScene?.constructor.name ?? 'play'}${ultimateScene?.view ? ' 3D' : ''} zoom ${camera.zoom.toFixed(2)} rest ${camera.restZoom.toFixed(2)}`;
      }, time);
      console.log(name, time, seen);
      await page.shot(`${name}-${time}`);
    }
  }
};
