import { FLAT } from '../../data/worldEnd/flat.js';
import { FLAT_SCORE } from '../../data/worldEnd/flatScore.js';
import { BreakingWorld } from './BreakingWorld.js';
import { OnlyOneWorld } from './OnlyOneWorld.js';
import { Rehearsal } from './Rehearsal.js';
import { SceneSet } from './SceneSet.js';
import { Space } from './Space.js';
import { StarGiant } from './StarGiant.js';
import { WorldDisc } from './WorldDisc.js';

export class FlatSet extends SceneSet {
  constructor(worlds) {
    super('flat', worlds);
    this.flat = {};
  }

  get assets() {
    return { ...super.assets, flat: this.flat };
  }

  open(state, ultimate) {
    return new OnlyOneWorld(state, this.assets, ultimate);
  }

  worldSteps(name) {
    const settings = FLAT.worlds[name];
    const band = FLAT.disc / FLAT.bands;
    const making = {};
    return [
      ...this.paintSteps(name, settings.area, making),
      () => { making.disc = new WorldDisc(making.picture, { ...settings, size: FLAT.disc, seed: FLAT.seeds[name] }); },
      ...Array.from({ length: FLAT.bands }, (_, index) => () => making.disc.paint(index * band, (index + 1) * band)),
      () => { this.flat[name] = new BreakingWorld(name, making.disc.finish()); },
    ];
  }

  steps(state) {
    const rehearsal = new Rehearsal(state.game, () => new OnlyOneWorld(state, this.silent, null), FLAT.rehearsal);
    return [
      () => this.record(FLAT_SCORE),
      ...Object.keys(FLAT.worlds).flatMap((name) => this.worldSteps(name)),
      () => { this.flat.space = new Space(FLAT.seeds.space); },
      () => { this.flat.giant = new StarGiant(); },
      ...rehearsal.steps(),
    ];
  }
}
