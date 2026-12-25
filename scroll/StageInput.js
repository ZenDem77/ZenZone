const DIRECTIONS = [['KeyD', 1, 0], ['KeyA', -1, 0], ['KeyS', 0, 1], ['KeyW', 0, -1]];

export class StageInput {
  constructor() {
    this.held = new Set();
    this.pressed = [];
  }

  isDown(code) {
    return this.held.has(code);
  }

  wasPressed(code) {
    return this.pressed.find((press) => press.code === code) ?? null;
  }

  press(code, time) {
    this.pressed.push({ code, time });
  }

  steer(x, y) {
    for (const [code, dx, dy] of DIRECTIONS) {
      if (x * dx + y * dy > 0) this.held.add(code);
      else this.held.delete(code);
    }
  }

  endTick() {
    this.pressed.length = 0;
  }
}
