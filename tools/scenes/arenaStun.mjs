import { CLASSES } from '../../data/classes.js';
import { ClassSystem } from '../../systems/ClassSystem.js';

const enter = (id, classId = 'melee', path = ['barbarian', 'berserker']) => {
  const { game } = window;
  game.startRun(classId, 1);
  game.run.guide.skipped = true;
  game.guide.reset();
  game.currentState.closeGuide?.();
  game.run.difficulty = 3;
  const { player } = game.run;
  Object.assign(player, { levelCap: 100, level: 85 });
  player.setPath(path, 4);
  player.hp = player.maxHp;
  Object.assign(game.run.arena, { seen: true, visited: true });
  game.run.kiyo.seen = true;
  game.run.companion.found = true;
  game.run.story.violet = true;
  game.run.story.tell('arrive');
  game.run.arena.noteStun(id, 90000);
  game.changeState('Map', { resume: true, rescale: true, player });
  const map = game.currentState;
  map.openBossList(id);
  const { entry } = map.bossList;
  map.bossList.close();
  map.paused = false;
  map.sinkInto(entry);
  const state = game.currentState;
  state.intro.skip();
  window.step(1);
  const { center } = state.map;
  state.foe.dormantUntil = -Infinity;
  Object.assign(state.foe, { x: center.x, y: center.y - 40 });
  Object.assign(player, { x: center.x, y: center.y + 80 });
  window.step(0.1);
  state.foe.collapse(state);
};

const fight = (seconds) => {
  const { game } = window;
  const state = game.currentState;
  for (let left = seconds; left > 0 && state.foe.collapsed; left -= 0.1) {
    Object.assign(game.input.mouse, state.camera.worldToScreen(state.foe));
    game.input.mouse.buttons.add('Mouse0');
    if (left % 0.6 < 0.1) game.input.mouse.buttons.delete('Mouse0');
    window.step(0.1);
  }
  game.input.mouse.buttons.delete('Mouse0');
};

export default async (page) => {
  const scene = async (name, action, ...args) => {
    await page.evaluate(action, ...args);
    await page.shot(name);
  };
  await page.open();
  for (const id of ['matt', 'frank']) {
    await page.evaluate(enter, id);
    await scene(`${id}-1-break`, () => window.step(0.2));
    await scene(`${id}-2-stun`, fight, 3.5);
    await scene(`${id}-3-last`, () => {
      const { foe } = window.game.currentState;
      for (let index = 0; index < 200 && foe.stun.left > 0.8; index++) window.step(0.1);
    });
    await scene(`${id}-4-end`, () => {
      const { foe } = window.game.currentState;
      for (let index = 0; index < 60 && foe.collapsed; index++) window.step(0.05);
      window.step(0.2);
    });
  }
  for (const { id, paths } of CLASSES.slice(1)) {
    await page.evaluate(enter, 'matt', id, ClassSystem.fullPath(paths[0], 3).slice(0, 2));
    await scene(`class-${id}`, fight, 3);
  }
};
