import { FRAME_RATE } from '../data/frameRate.js';

const { within, parts, owed } = FRAME_RATE.snap;

export class StepClock {
  constructor(step, longest) {
    this.step = step;
    this.longest = longest;
    this.waiting = 0;
    this.owed = 0;
  }

  steady(gap) {
    const part = parts.find((share) => Math.abs(gap - share * this.step) <= within);
    if (part === undefined) return gap;
    this.owed += gap - part * this.step;
    if (Math.abs(this.owed) < this.step * owed) return part * this.step;
    const paid = this.owed;
    this.owed = 0;
    return Math.max(0, part * this.step + paid);
  }

  add(gap) {
    this.waiting += this.steady(Math.max(0, Math.min(gap, this.longest)));
  }

  take() {
    if (this.waiting < this.step - 1e-9) return false;
    this.waiting = Math.max(0, this.waiting - this.step);
    return true;
  }

  get share() {
    return Math.min(1, this.waiting / this.step);
  }
}
