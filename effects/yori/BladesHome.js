import { Easing } from '../../cinematics/Easing.js';
import { YORI_STAR_HOME } from '../../data/yori/ultimate.js';
import { StarArt } from '../../render/bosses/StarArt.js';

const COUNT = 4;

export class BladesHome {
  constructor({ x, y, turn }, goal, onCatch) {
    Object.assign(this, { x, y, turn, goal, onCatch, age: 0, caught: 0 });
  }

  get away() {
    return COUNT - this.caught;
  }

  get alive() {
    return this.caught < COUNT;
  }

  static arrival(index) {
    const { first, every, fly } = YORI_STAR_HOME;
    return first + index * every + fly;
  }

  update(dt) {
    this.age += dt;
    while (this.alive && this.age >= BladesHome.arrival(this.caught)) {
      this.caught++;
      this.onCatch(this.caught);
    }
  }

  renderUnder() {}

  renderOver(ctx) {
    const { burst, size, spin, fly } = YORI_STAR_HOME;
    const goal = this.goal();
    for (let index = this.caught; index < COUNT; index++) {
      const angle = this.turn + (index / COUNT) * Math.PI * 2;
      const out = Easing.out(Easing.clamp01(this.age / 0.25)) * burst;
      const home = Easing.clamp01((this.age - BladesHome.arrival(index)) / fly + 1) ** 2;
      const from = { x: this.x + Math.cos(angle) * out, y: this.y + Math.sin(angle) * out };
      StarArt.single(ctx, { x: from.x + (goal.x - from.x) * home, y: from.y + (goal.y - from.y) * home, size: size * (2.4 - 1.5 * home), turn: angle + this.age * spin, heat: 1 - home });
    }
  }
}
