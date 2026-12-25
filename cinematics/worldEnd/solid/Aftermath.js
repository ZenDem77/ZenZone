import { LAND_SHOT } from '../../../data/worldEnd/landShot.js';
import { Track } from '../Track.js';
import { Stage } from './Stage.js';

export class Aftermath {
  constructor(landing, { held, begins }) {
    this.landing = landing;
    this.held = held;
    this.begins = begins;
  }

  render(ctx, age) {
    const { stage } = this.landing;
    const { fade, ...ends } = LAND_SHOT.end;
    const end = ends[stage.level.rich ? 'rich' : 'plain'];
    if (age < this.begins || age >= end || stage.lost) return;
    ctx.save();
    ctx.globalAlpha *= 1 - Track.smooth(age, end - fade, end);
    Stage.show(ctx, this.landing.render(age, { held: this.held, shown: false }));
    ctx.restore();
  }
}
