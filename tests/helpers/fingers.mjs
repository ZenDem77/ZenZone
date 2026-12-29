import assert from 'node:assert/strict';
import { press, run } from './headless.mjs';
import { CONFIG } from '../../data/config.js';
import { ScreenFit } from '../../systems/ScreenFit.js';
import { TouchMode } from '../../systems/TouchMode.js';
import { TouchTargets } from '../../systems/TouchTargets.js';

const TICK = 1 / 60;

export const handsOn = (game, phone) => {
  const show = (seconds = TICK * 2) => {
    run(game, seconds);
    game.render();
  };
  const tap = ({ x, y, width = 0, height = 0 }) => {
    const point = { x: x + width / 2, y: y + height / 2 };
    if (phone) {
      game.input.touch.start(1, point);
      show();
      game.input.touch.end(1);
    } else {
      Object.assign(game.input.mouse, point);
      press(game, 'Mouse0');
      show(TICK);
      game.input.mouse.buttons.delete('Mouse0');
    }
    show();
  };
  const key = (code) => {
    press(game, code);
    show();
  };
  return { show, tap, key };
};

export const allOnScreen = (game, where) => {
  const { on } = TouchMode;
  TouchMode.on = true;
  game.render();
  TouchMode.on = on;
  assert.ok(TouchTargets.list.length > 0, where);
  for (const { x, y, width, height } of TouchTargets.list) {
    assert.ok(x >= ScreenFit.edge && x + width <= ScreenFit.right && y >= 0 && y + height <= CONFIG.canvas.height, `${where}: ${[x, y, width, height]}`);
  }
};
