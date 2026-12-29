const enter = () => {
  const { game } = window;
  game.startRun('melee', 1);
  game.run.guide.skipped = true;
  game.guide.reset();
  game.currentState.closeGuide?.();
  game.run.difficulty = 3;
  const { player } = game.run;
  Object.assign(player, { levelCap: 100, level: 85 });
  player.setPath(['barbarian', 'berserker'], 4);
  player.hp = player.maxHp;
  game.run.companion.found = true;
  game.run.story.violet = true;
  game.run.story.tell('arrive');
  game.run.kiyo.seen = true;
  Object.assign(game.run.arena, { seen: true, visited: true });
  game.changeState('Map', { resume: true, rescale: true, player });
  const state = game.currentState;
  state.enemies = [];
  state.spawner.update = () => {};
  Object.assign(player, state.moonglass.place.edge);
  state.openBossList('pash');
  window.step(0.4);
};

const meet = () => {
  const state = window.game.currentState;
  const { entry } = state.bossList;
  state.bossList.close();
  state.paused = false;
  state.enterArena(entry);
  for (let index = 0; index < 80 && window.game.currentStateName !== 'Arena'; index++) window.step(0.1);
  window.step(1.6);
};

const order = ({ move, distance, at, turn = Math.PI / 2 }) => {
  const { game } = window;
  const state = game.currentState;
  state.intro?.skip();
  window.step(0.1);
  const { foe, player, map } = state;
  state.again();
  const boss = state.foe;
  boss.dormantUntil = -Infinity;
  Object.assign(boss, { x: map.center.x, y: map.center.y - 60, angle: turn, state: 'chasing' });
  Object.assign(player, { x: boss.x + Math.cos(turn) * distance, y: boss.y + Math.sin(turn) * distance, guardUntil: Infinity });
  boss.brain.restUntil = Infinity;
  window.step(1);
  boss.perform(move, 0, state);
  window.step(at);
};

const SHOTS = [
  ['long', 330, 'sign', 0.35], ['long', 330, 'cue', 0.7], ['long', 330, 'flight', 0.9],
  ['mountain', 330, 'sign', 0.4], ['mountain', 330, 'flight', 1.45],
  ['twins', 330, 'sign', 0.4], ['twins', 330, 'flight', 1.62],
  ['returning', 250, 'sign', 0.4], ['returning', 250, 'out', 1.15], ['returning', 250, 'back', 1.75],
  ['door', 130, 'sign', 0.25], ['door', 130, 'cue', 0.6], ['door', 130, 'hit', 0.86],
  ['palm', 260, 'sign', 0.3], ['palm', 260, 'warn', 0.95], ['palm', 260, 'hit', 1.3],
  ['hands', 280, 'sign', 0.4], ['hands', 280, 'flight', 1.1], ['hands', 280, 'hit', 1.38],
  ['step', 210, 'sign', 0.4], ['step', 210, 'cue', 0.7], ['step', 210, 'hit', 0.97],
  ['storm', 300, 'warn', 0.7], ['storm', 300, 'live', 2.4],
  ['surge', 260, 'sign', 0.6], ['surge', 260, 'late', 2.6], ['surge', 260, 'blast', 3.1],
];

export default async (page) => {
  await page.open();
  await page.evaluate(enter);
  await page.shot('00-list');
  await page.evaluate(meet);
  await page.shot('01-intro');
  for (const [index, [move, distance, name, at]] of SHOTS.entries()) {
    await page.evaluate(order, { move, distance, at });
    await page.shot(`${String(index + 2).padStart(2, '0')}-${move}-${name}`);
  }
  await page.evaluate(order, { move: 'long', distance: 560, at: 1 });
  await page.shot('40-edge-burst');
};
