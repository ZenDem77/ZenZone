export class InputFrame {
  constructor({ move = { x: 0, y: 0 }, aim = { x: 0, y: 0 }, attackDown = false, uiBlocked = false, presses = {}, viewClock = null } = {}) {
    this.move = InputFrame.direction(move.x, move.y);
    this.aim = { x: aim.x, y: aim.y };
    this.attackDown = attackDown;
    this.uiBlocked = uiBlocked;
    this.presses = { ...presses };
    this.viewClock = viewClock;
  }

  static direction(x, y) {
    const length = Math.hypot(x, y);
    return length === 0 ? { x: 0, y: 0 } : { x: x / length, y: y / length };
  }

  pressed(action) {
    return this.presses[action] ?? null;
  }
}
