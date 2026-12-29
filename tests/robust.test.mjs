import test from 'node:test';
import assert from 'node:assert/strict';
import { newRun, press, run, storage } from './helpers/headless.mjs';
import { AREAS } from '../data/areas.js';
import { COMPANION } from '../data/companion.js';
import { CONFIG } from '../data/config.js';
import { DUNGEON_BOSSES } from '../data/dungeonBosses.js';
import { DUNGEON_TIERS } from '../data/enemies.js';
import { CompanionLog } from '../world/CompanionLog.js';
import { Landscape } from '../world/Landscape.js';

const KEY = `${CONFIG.save.slotKeyPrefix}1`;
const withoutStorage = (action) => {
  const { setItem } = localStorage;
  localStorage.setItem = () => { throw new Error('storage is full'); };
  try {
    action();
  } finally {
    localStorage.setItem = setItem;
  }
};

test('an enemy of an unknown kind in a save is left out', () => {
  for (const tierId of ['constructor', 'toString', 'nobody', undefined]) {
    const game = newRun();
    run(game, 0.5);
    game.saveRun();
    const data = JSON.parse(storage.get(KEY));
    const count = data.snapshot.map.enemies.length;
    data.snapshot.map.enemies[0].tierId = tierId;
    storage.set(KEY, JSON.stringify(data));
    game.exitRun(false);
    assert.equal(game.continueRun(1), true);
    assert.equal(game.currentState.enemies.length, count - 1);
  }
});

test('a waiting enemy with a broken place in a save returns at an open spot', () => {
  for (const x of ['x', null, {}, undefined]) {
    const game = newRun();
    run(game, 0.5);
    game.saveRun();
    const data = JSON.parse(storage.get(KEY));
    Object.assign(data.snapshot.map, { enemies: [], pending: [{ tierId: 'legend', roaming: false, remaining: 0, fixedPosition: { x, y: 900 } }] });
    storage.set(KEY, JSON.stringify(data));
    game.exitRun(false);
    assert.equal(game.continueRun(1), true);
    run(game, 0.5);
    const { enemies } = game.currentState;
    assert.ok(enemies.length > 0);
    enemies.forEach((enemy) => assert.ok(Number.isFinite(enemy.x) && Number.isFinite(enemy.y), `${enemy.x} ${enemy.y}`));
  }
});

test('Save & Exit stays in the world when saving fails, and leaves on a second try', () => {
  const game = newRun();
  run(game, 0.5);
  game.currentState.pause();
  withoutStorage(() => {
    assert.equal(game.exitRun(true), false);
    assert.equal(game.currentStateName, 'Map');
    assert.ok(game.run && game.saveFailed && game.leavesUnsaved);
    game.render();
    assert.equal(game.exitRun(true), true);
  });
  assert.equal(game.currentStateName, 'Menu');
  assert.equal(game.saveFailed, false);
});

test('a failed autosave tells the player once, and a good save clears it', () => {
  const game = newRun();
  run(game, 0.5);
  const state = game.currentState;
  withoutStorage(() => {
    game.saveRun();
    assert.ok(state.notice.text);
    state.notice.clear();
    game.saveRun();
    assert.equal(state.notice.text, null);
  });
  game.saveRun();
  assert.equal(game.saveFailed, false);
});

test('losing the window pauses a fight, but not the menu, a scene or a lesson', () => {
  const game = newRun();
  run(game, 0.5);
  game.focused = false;
  run(game, 0.1);
  assert.equal(game.currentState.paused, true);
  game.focused = true;
  press(game, 'Escape');
  run(game, 0.1);
  assert.equal(game.currentState.paused, false);
  game.changeState('BossRoom', { player: game.run.player });
  assert.ok(game.currentState.cinematic);
  game.focused = false;
  run(game, 0.1);
  assert.equal(game.currentState.paused, false);
  game.exitRun(false);
  run(game, 0.1);
  assert.equal(game.currentStateName, 'Menu');
});

test('spark settings have everything the spark effect reads', () => {
  for (const key of ['count', 'speed', 'size', 'duration']) assert.ok(COMPANION.hop.sparks[key] > 0, key);
});

test('no village tree leaves a gap a little too narrow to walk through', () => {
  const width = CONFIG.player.radius * 2;
  for (const area of Object.values(AREAS).filter(({ landscape }) => landscape)) {
    const { props } = new Landscape(area);
    const fences = props.filter(({ kind }) => /^(fence|wall)/.test(kind));
    for (const { base } of props.filter(({ kind }) => kind === 'tree')) {
      const gap = Math.min(...fences.map(({ base: fence }) => {
        const gapX = Math.max(fence.x - base.x - base.width, base.x - fence.x - fence.width, 0);
        const gapY = Math.max(fence.y - base.y - base.height, base.y - fence.y - fence.height, 0);
        return Math.hypot(gapX, gapY);
      }));
      assert.ok(gap < width / 3 || gap > width, `${Math.round(base.x)},${Math.round(base.y)} ${gap}`);
    }
  }
});

test('the boss lesson can replay the intro of Zen', () => {
  const game = newRun();
  game.startLessonFromRun({ lessonId: 'boss', classId: 'melee' });
  const { bossPreview } = game.currentState;
  bossPreview.enterRoom(game.currentState.player);
  bossPreview.startIntro();
  assert.equal(bossPreview.playing, true);
  for (let i = 0; i < 1200 && bossPreview.playing; i++) {
    game.update();
    if (i % 20 === 0) game.render();
  }
  assert.equal(bossPreview.introDone, true);
});

test('blocked hits on shields and bark have a spread for their sparks', () => {
  assert.ok(DUNGEON_TIERS.shieldbearer.shield.sparks.fanDegrees > 0);
  assert.ok(DUNGEON_BOSSES.matt.bark.sparks.fanDegrees > 0);
});

test('a companion never wears a keepsake that does not exist', () => {
  for (const worn of ['__proto__', 'nobody', null]) assert.equal(new CompanionLog({ found: true, worn }).worn, null);
  assert.equal(new CompanionLog({ found: true, worn: 'matt' }).worn, 'matt');
});

test('every page of the character screen opens in the leveling lesson, with and without a world', () => {
  [false, true].forEach((inWorld) => {
    const game = newRun();
    if (inWorld) game.startLessonFromRun({ lessonId: 'levels' });
    else {
      game.exitRun(false);
      game.changeState('Tutorial', { lessonId: 'levels' });
    }
    run(game, 0.5);
    const { currentState: state } = game;
    state.openCharacterScreen();
    run(game, 1);
    const { characterScreen: screen } = state;
    screen.tabs.forEach((_, index) => {
      const { x, y } = screen.tabRect(index);
      Object.assign(game.input.mouse, { x: x + 5, y: y + 5 });
      screen.selectTab(index);
      run(game, 0.1);
      game.render();
    });
    assert.deepEqual(screen.tabs.map(({ definition }) => definition.id), ['stats', 'level', 'skills', 'class']);
    screen.close();
    run(game, 1);
    press(game, 'KeyB');
    run(game, 0.5);
    assert.equal(state.shownBook, null);
  });
});

test('the save book closes when its save is gone', () => {
  const game = newRun();
  game.saveRun();
  game.exitRun(true);
  storage.clear();
  game.changeState('SaveDetail', { slot: 1 });
  assert.equal(game.currentStateName, 'Menu');
  run(game, 0.1);
  game.render();
});

test('a save with reserved words in place of names still opens and plays', () => {
  const place = { x: 900, y: 900 };
  const progress = { floor: 0, picks: [0], fallen: [] };
  for (const word of ['constructor', '__proto__', 'toString']) {
    const game = newRun();
    run(game, 0.5);
    game.saveRun();
    const data = JSON.parse(storage.get(KEY));
    const gate = { id: 1, rank: 'C', theme: 'violet', ...place, seed: 1, level: 5, progress };
    data.gates = { area: data.snapshot.map.area, open: [{ ...gate, rank: word }, { ...gate, id: 2, theme: word }], waiting: [] };
    data.quests = { active: [{ id: word }], rests: { constructor: 50 }, finished: [word] };
    data.snapshot.map.drops = [{ itemId: word, count: 1, ...place, age: 1 }];
    data.snapshot.map.enemies[0].activity = { id: word, facing: 0 };
    storage.set(KEY, JSON.stringify(data));
    game.exitRun(false);
    assert.equal(game.continueRun(1), true);
    assert.equal(game.run.gates.open.length, 0);
    assert.equal(game.run.quests.active.length, 0);
    assert.deepEqual(game.run.quests.rests, {});
    assert.equal(game.currentState.drops.drops.length, 0);
    assert.equal(game.currentState.enemies[0].activity, null);
    run(game, 0.5);
    game.render();
  }
});

test('Zen saved far outside his room returns inside it', () => {
  for (const spot of [{ x: 640, y: 1e12 }, { x: -5000, y: 300 }]) {
    const game = newRun();
    game.changeState('BossRoom', { player: game.run.player });
    game.currentState.intro.finish(false);
    run(game, 0.1);
    game.saveRun();
    const data = JSON.parse(storage.get(KEY));
    Object.assign(data.snapshot.boss, spot);
    storage.set(KEY, JSON.stringify(data));
    game.exitRun(false);
    assert.equal(game.continueRun(1), true);
    const { boss, map } = game.currentState;
    assert.equal(map.blocksEntity({ x: boss.x, y: boss.y, radius: boss.radius - 1 }), false);
  }
});
