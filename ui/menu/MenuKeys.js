const SIDES = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 };
const LEVELS = { ArrowUp: -1, KeyW: -1, ArrowDown: 1, KeyS: 1 };

const pressed = (keys, input) => Object.entries(keys).find(([code]) => input.wasPressed(code))?.[1] ?? 0;

export class MenuKeys {
  static across(input) {
    return pressed(SIDES, input);
  }

  static down(input) {
    return pressed(LEVELS, input);
  }

  static step(input) {
    return MenuKeys.across(input) || MenuKeys.down(input);
  }
}
