import { TimeSystem } from '../systems/TimeSystem.js';

export class StageClock {
  constructor(stage) {
    this.stage = stage;
    this.time = new TimeSystem();
  }

  get clock() {
    return this.stage.clock;
  }

  sharpen() {}
}
