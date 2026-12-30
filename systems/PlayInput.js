import { TOUCH } from '../data/touch.js';

const codeOf = (code) => (code === 'Mouse0' ? TOUCH.attack : code);

export class PlayInput {
  constructor(input) {
    this.input = input;
  }

  get mouse() {
    return this.input.mouse;
  }

  get interruptions() {
    return this.input.interruptions;
  }

  get stick() {
    return this.input.stick;
  }

  get hand() {
    return this.input.touch.hand;
  }

  isDown(code) {
    return this.input.isDown(codeOf(code));
  }

  wasPressed(code) {
    return this.input.wasPressed(codeOf(code));
  }

  pressOrder(codes) {
    return this.input.pressOrder(codes.map(codeOf)).map((pressed) => codes.find((code) => codeOf(code) === pressed));
  }
}
