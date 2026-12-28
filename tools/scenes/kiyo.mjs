import { KIYO_LAKE } from '../../data/kiyo/lake.js';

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
  game.changeState('Map', { resume: true, rescale: true, player });
  const state = game.currentState;
  state.enemies = [];
  state.spawner.update = () => {};
  state.camps.camps.forEach((camp) => { camp.status = 'opened'; });
};

const stand = (distance, angle) => {
  const state = window.game.currentState;
  const { lake } = state.lair;
  const reach = lake.radiusAt(angle) + distance;
  Object.assign(state.player, { x: lake.x + Math.cos(angle) * reach, y: lake.y + Math.sin(angle) * reach });
  state.camera.follow(state.player, state.map, 0);
};

const glimpse = (kind) => {
  const { lair, camera, player } = window.game.currentState;
  lair.log.seen = true;
  lair.glimpse = lair.place(kind, camera.visibleBounds(), player);
  window.step(lair.glimpse.look.time / 2);
};

const begin = () => {
  const state = window.game.currentState;
  state.lair.log.seen = true;
  state.lair.wake(state);
  state.player.guardUntil = Infinity;
  state.lair.head.brain.update = () => {};
  window.step(1.2);
};

const attack = ({ id, at, phase = 1, kind }) => {
  const state = window.game.currentState;
  const { head } = state.lair;
  if (phase > 1 && head.phase === 1) {
    head.hp = head.maxHp * 0.45;
    window.step(2.5);
  }
  Object.assign(head, { state: 'chasing', script: null });
  head.gauge.reset();
  if (kind) head.surgeKind = kind === 'breath' ? 'tighten' : 'breath';
  head.perform(id, 0, state);
  window.step(at);
};

const fall = () => {
  const state = window.game.currentState;
  state.lair.head.collapse(state);
  window.step(1);
};

const caught = () => {
  const state = window.game.currentState;
  state.player.guardUntil = -Infinity;
  state.player.poison.add(window.game.clock);
  state.lair.head.perform('coil', 0, state);
  window.step(1.9);
};

const MOVES = [
  { id: 'strike', at: 0.62 }, { id: 'strike', at: 0.86 }, { id: 'below', at: 0.7 }, { id: 'erupt', at: 0.7 }, { id: 'tailSweep', at: 0.85 }, { id: 'tailSweep', at: 1.2 }, { id: 'coil', at: 0.5 }, { id: 'coil', at: 0.95 },
  { id: 'dragUnder', at: 0.8 }, { id: 'flick', at: 0.4 }, { id: 'snap', at: 0.4 }, { id: 'surge', at: 1.3, kind: 'tighten' }, { id: 'falseStrike', at: 0.8, phase: 2 }, { id: 'coilSecond', at: 0.4, phase: 2 }, { id: 'surge', at: 1.4, phase: 2, kind: 'breath' },
];

export default async (page) => {
  const scene = async (name, action, ...args) => {
    await page.evaluate(action, ...args);
    await page.shot(name);
  };
  await page.open();
  await page.evaluate(enter);
  await page.evaluate(stand, 60, Math.PI);
  await scene('01-sight-2.2', () => window.step(2.2));
  await scene('01-sight-3.7', () => window.step(1.5));
  await scene('01-sight-6.8', () => window.step(3.1));
  await scene('01-sight-7.8', () => window.step(1));
  await scene('01-sight-over', () => window.step(1.4));
  for (const kind of KIYO_LAKE.glimpses.kinds) await scene(`02-glimpse-${kind}`, glimpse, kind);
  await page.evaluate(stand, -150, Math.PI);
  await scene('03-circle', () => window.step(1.6));
  await scene('04-awake', begin);
  for (const [index, move] of MOVES.entries()) await scene(`05-${String(index).padStart(2, '0')}-${move.id}-${move.at}`, attack, move);
  await scene('06-fallen', fall);
  await page.evaluate(() => window.step(4));
  await scene('07-held', caught);
};
