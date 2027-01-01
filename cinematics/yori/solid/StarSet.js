import { YORI_SOLID } from '../../../data/yori/solid.js';
import { LoadingScreen } from '../../../ui/LoadingScreen.js';
import { UltimateSet } from '../../ultimates/solid/UltimateSet.js';
import { StarRehearsal } from '../StarRehearsal.js';
import { StarPicture } from './StarPicture.js';
import { YoriModel } from './YoriModel.js';

const STAGES = ['gather', 'answer', 'cut'].map((kind) => ({ kind, solid: { script: { kind } } }));

export class StarSet extends UltimateSet {
  stagesOf() {
    return STAGES;
  }

  lookOf() {
    return 'yori';
  }

  work(state, stages) {
    const [settings] = stages;
    return [
      () => { this.picture = new StarPicture(UltimateSet.firstLevel(StarPicture.levels, this.scale), settings); },
      ...Object.keys(StarPicture.sources()).map((name) => () => this.picture.compile(name)),
      ...StarPicture.parts.map((name) => () => { YoriModel.sculpt(name); }),
      () => this.picture.build(),
      () => this.picture.dress(state.player),
      () => (this.picture.settle() ? null : LoadingScreen.WAIT),
      ...stages.flatMap(({ kind }) => this.tryOut(state, kind)),
    ];
  }

  tryOut(state, kind) {
    return YORI_SOLID[kind].rehearsal.map((share) => () => StarRehearsal.hold(state, { kind, share }, (trial) => {
      this.picture.open(state, trial);
      return this.keepUp(state.game, () => this.picture.render(trial.time, trial.shown));
    }));
  }

  begin(state, scene) {
    if (!this.isReady(state)) return null;
    try {
      this.picture.dress(state.player);
      this.picture.open(state, scene);
      return this.picture;
    } catch (error) {
      this.fail(error);
      return null;
    }
  }
}
