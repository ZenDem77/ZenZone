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
    this.scale = 1;
  }

  static firstLevel(scale) {
    return SOLID.levels.find(({ size }) => size <= Math.max(1.25, scale + 0.25)) ?? SOLID.levels.at(-1);
  }

  get broken() {
    return this.stage?.lost ?? false;
  }

  get assets() {
    return { ...super.assets, stage: this.stage, sharpness: this.sharpness };
  }

  get sharpness() {
    return this.stage ? Math.max(1, Math.min(this.scale, this.stage.level.size)) : 1;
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
      () => {
        this.scale = state.game.screenScale;
        this.stage = new Stage(SolidSet.firstLevel(this.scale));
      },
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
    const { stage } = this;
    const { levels, speed } = SOLID;
    for (let index = 0; index < speed.tries; index++) if (game.timeOf(() => rehearsal.show(time)) <= stage.level.limit) return null;
    const next = levels[levels.indexOf(stage.level) + 1];
    if (!next) throw new SceneTrouble('slow', 'This device draws the 3D version too slowly');
    stage.tune(next);
    return LoadingScreen.WAIT;
  }
}
