import { MOON } from '../../data/katana/moon.js';

export class Moon {
  constructor() {
    this.points = 0;
    this.spends = 0;
  }

  static phaseOf(points) {
    return MOON.phases.findLastIndex((phase) => points >= phase.points);
  }

  get phase() {
    return Moon.phaseOf(this.points);
  }

  get full() {
    return this.points >= MOON.points;
  }

  set(points) {
    this.points = Math.min(MOON.points, Math.max(0, Math.floor(points)));
  }

  gain(amount) {
    const { phase, points } = this;
    this.set(points + amount);
    return { gained: this.points - points, phase: this.phase > phase ? this.phase : null };
  }

  lose(amount) {
    const { points } = this;
    this.set(points - amount);
    return points - this.points;
  }

  spend(phase) {
    if (this.lose(MOON.phases[phase].points) > 0) this.spends++;
  }
}
