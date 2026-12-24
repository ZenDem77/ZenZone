import { SceneMode } from '../../systems/SceneMode.js';
import { MorningCast } from './MorningCast.js';
import { MorningFlat } from './MorningFlat.js';

export class MorningView {
  constructor(stage, run, set = null) {
    this.stage = stage;
    this.set = set;
    this.solid = null;
    this.chosen = false;
    this.cast = new MorningCast(stage, run);
    this.flat = new MorningFlat(this.cast, stage.hero);
  }

  choose() {
    this.chosen = true;
    this.solid = this.set?.ready ? this.set.picture : null;
    this.solid?.join(this.cast);
  }

  get version() {
    return this.solid && !this.solid.lost ? 'solid' : 'flat';
  }

  render(ctx, time) {
    if (!this.chosen) this.choose();
    if (this.version === 'solid') {
      try {
        this.solid.show(ctx, time);
        return;
      } catch (error) {
        console.warn(error);
        SceneMode.report(error);
      }
    }
    this.solid = null;
    this.flat.render(ctx, time);
  }
}
