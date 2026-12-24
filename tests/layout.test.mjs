import test from 'node:test';
import assert from 'node:assert/strict';
import { onMap } from './helpers/adventure.mjs';
import { CONFIG } from '../data/config.js';
import { PauseMenu } from '../ui/PauseMenu.js';

const { width, height } = CONFIG.canvas;
const assertCentered = ({ x, y, width: wide, height: tall }) => {
  assert.ok(Math.abs(x + wide / 2 - width / 2) < 0.5);
  assert.ok(Math.abs(y + tall / 2 - height / 2) < 0.5);
  assert.ok(y >= 20);
};

test('every end screen sits in the middle with its buttons inside the panel', () => {
  for (const difficulty of [1, 2, 3]) {
    const { game, player } = onMap(difficulty);
    for (const totemLevel of [null, 12]) {
      for (const params of [{ result: 'loss' }, { result: 'win' }, { result: 'win', crystalGained: true }]) {
        game.run.totemLevel = totemLevel;
        game.changeState('End', { player, ...params });
        const state = game.currentState;
        const check = () => {
          const { panel, buttons } = state;
          assertCentered(panel);
          assert.ok(buttons.every(({ button }) => button.y > panel.y && button.y + button.height < panel.y + panel.height));
          game.render();
        };
        check();
        if (params.result === 'win' && difficulty < 3) {
          state.showWarning();
          check();
          state.hideWarning();
          check();
        }
      }
    }
  }
});

test('messages from one save never show up in another', () => {
  const { game, state } = onMap(3);
  state.areaNotice.show('A dungeon gate has opened');
  state.titleCard.show('wanderer');
  state.bondNews = { wait: 1 };
  game.exitRun(false);
  game.startRun('melee', 2);
  assert.equal(game.currentState, state);
  assert.notEqual(state.areaNotice.text, 'A dungeon gate has opened');
  assert.equal(state.titleCard.queue.includes('wanderer'), false);
  assert.equal(state.bondNews, null);
});

test('the pause menu sits in the middle', () => {
  assertCentered(new PauseMenu().panel);
});
