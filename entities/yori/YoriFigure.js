import { YORI_MOTION, YORI_POSES } from '../../data/yori/look.js';
import { PashFigure } from '../pash/PashFigure.js';
import { YoriPoses } from './YoriPoses.js';

export class YoriFigure extends PashFigure {
  get motion() {
    return YORI_MOTION;
  }

  get blows() {
    return YORI_POSES.blows;
  }

  get pose() {
    return this.staged ?? YoriPoses.at(this.boss, this);
  }

  update(dt) {
    if (this.blow && this.boss.time >= this.blow.until) this.blow = null;
    super.update(dt);
  }

  spot(index) {
    const { boss, hands: { [index]: hand } } = this;
    return { x: boss.x + hand.x * boss.radius, y: boss.y + (hand.y + this.lift) * boss.radius };
  }
}
