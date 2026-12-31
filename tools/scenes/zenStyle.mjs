const SHOTS = {
  slash: { at: [[640, 260], [640, 400]], times: [0.3, 0.44, 0.52, 0.7, 1.05, 1.2, 1.3] },
  redSlash: { at: [[420, 300], [560, 380]], times: [0.5, 0.78, 0.86, 1.1, 1.5, 1.68, 1.78] },
  lunge: { at: [[320, 240], [760, 420]], times: [0.15, 0.3, 0.5, 0.57, 0.63, 0.75] },
  redLunge: { at: [[320, 240], [760, 420]], times: [0.3, 0.6, 0.86, 0.92, 1] },
  gold: { at: [[640, 260], [640, 420]], times: [0.5, 0.88, 0.93, 1] },
  shots: { at: [[400, 260], [900, 520]], times: [0.25, 0.48, 0.7, 0.9, 1.1, 1.3, 1.6] },
};

export default async (page) => {
  await page.open();
  for (const [id, { at, times }] of Object.entries(SHOTS)) {
    await page.evaluate((move, [zen, me]) => {
      const { game } = window;
      game.startRun('katana', 1, 'Test');
      const { player } = game.run;
      game.run.guide.skipped = true;
      game.run.difficulty = 3;
      Object.assign(player, { levelCap: 100, level: 90 });
      game.guide.reset();
      player.hp = player.maxHp;
      game.changeState('BossRoom', { player });
      const state = game.currentState;
      state.intro.finish(false);
      window.step(2.5);
      const { boss } = state;
      boss.brain.restUntil = Infinity;
      boss.brain.surgeAt = Infinity;
      boss.cancelAttack();
      boss.state = 'chasing';
      Object.assign(boss, { x: zen[0], y: zen[1] });
      Object.assign(player, { x: me[0], y: me[1], guardUntil: Infinity });
      boss.brain.refocus(player);
      boss.faceToward(player);
      boss.brain.rest = () => { boss.brain.combo = null; boss.brain.restUntil = Infinity; };
      boss.brain.combo = { intent: 'test', suits: [], moves: [move] };
      boss.brain.step = 0;
      boss.hazards = [];
      boss.perform(move, 0, state);
      boss.hitAt = boss.time + (boss.move.windup ?? { normal: 0.4, red: 0.8, gold: 0.9 }[boss.attackType]);
    }, id, at);
    let now = 0;
    for (const time of times) {
      await page.evaluate((dt) => window.step(dt), time - now);
      now = time;
      await page.shot(`zen-${id}-${time.toFixed(2)}`);
    }
  }
};
