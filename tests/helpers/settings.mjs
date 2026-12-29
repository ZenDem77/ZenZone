import { press } from './headless.mjs';
import { SETTINGS_ROWS, SETTINGS_TABS } from '../../data/settingsMenu.js';

export const clickAt = (game, { x, y }) => {
  Object.assign(game.input.mouse, { x, y });
  press(game, 'Mouse0');
  game.update();
  game.input.mouse.buttons.clear();
};

const middle = ({ x, y, width, height }) => ({ x: x + width / 2, y: y + height / 2 });

export const change = (game, panel, id, value) => {
  panel.tab = SETTINGS_TABS.find(({ rows }) => rows.includes(id)).id;
  game.render();
  const control = panel.controls[id];
  const kind = SETTINGS_ROWS[id].control;
  if (kind === 'switch') clickAt(game, middle(control.area));
  if (kind === 'choice') clickAt(game, middle(control.parts.find((part) => part.value === value)));
  if (kind === 'slider') clickAt(game, control.pointFor(value));
};

export const pauseSettings = (game) => {
  const { pauseMenu } = game.currentState;
  if (!game.currentState.paused) game.currentState.pause();
  clickAt(game, middle(pauseMenu.button('settings')));
  return pauseMenu.settingsPanel;
};
