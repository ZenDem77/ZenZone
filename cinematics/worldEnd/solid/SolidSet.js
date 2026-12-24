import { SOLID } from '../../../data/worldEnd/solid.js';
import { SOLID_SCORE } from '../../../data/worldEnd/solidScore.js';
import { LoadingScreen } from '../../../ui/LoadingScreen.js';
import { SceneTrouble } from '../../SceneTrouble.js';
import { Rehearsal } from '../Rehearsal.js';
import { SceneSet } from '../SceneSet.js';
import { Stage } from './Stage.js';
import { Worldfall } from './Worldfall.js';

export class SolidSet extends SceneSet {
  constructor(worlds) {
    super('solid', worlds);
    this.stage = null;
  }

  get broken() {
    return this.stage?.lost ?? false;
  }

  get assets() {
    return { ...super.assets, stage: this.stage };
  }

  drop() {
    super.drop();
    this.stage?.free();
  }

  open(state, ultimate) {
    return new Worldfall(state, this.assets, ultimate);
  }

  steps(state) {
    const paintings = {};
    const rehearsal = new Rehearsal(state.game, () => new Worldfall(state, this.silent, null), SOLID.rehearsal);
    return [
      () => { this.stage = new Stage(); },
      () => this.record(SOLID_SCORE),
      ...Stage.programNames.map((name) => () => this.stage.compile(name)),
      ...Object.entries(SOLID.areas).flatMap(([name, area]) => this.worldSteps(name, area, paintings)),
      () => this.stage.plant(),
      () => this.stage.paint(paintings),
      () => (this.stage.settle() ? null : LoadingScreen.WAIT),
      ...rehearsal.steps(SOLID.speed.times.map((time) => () => this.keepUp(state.game, rehearsal, time))),
    ];
  }

  worldSteps(name, area, paintings) {
    const making = {};
    return [...this.paintSteps(name, area, making), () => { paintings[name] = making.picture; }];
  }

  keepUp(game, rehearsal, time) {
    const { tries, limit, sizes } = SOLID.speed;
    const best = Math.min(...Array.from({ length: tries }, () => game.timeOf(() => rehearsal.show(time))));
    if (best <= limit) return null;
    const smaller = sizes.find((size) => size < this.stage.canvas.size);
    if (!smaller) throw new SceneTrouble('slow', 'This device draws the 3D version too slowly');
    this.stage.canvas.resize(smaller);
    return LoadingScreen.WAIT;
  }
}
