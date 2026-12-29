import { PASH_SCULPT } from '../../../data/pash/sculpt.js';
import { PASH_SOLID } from '../../../data/pash/solid.js';
import { LoadingScreen } from '../../../ui/LoadingScreen.js';
import { UltimateSet } from '../../ultimates/solid/UltimateSet.js';
import { OneFinger } from '../OneFinger.js';
import { PashRehearsal } from '../PashRehearsal.js';
import { ThroughMirror } from '../ThroughMirror.js';
import { BreathPicture } from './BreathPicture.js';
import { PashModel } from './PashModel.js';

const STAGES = [['oneFinger', () => OneFinger], ['throughMirror', () => ThroughMirror]].map(([kind, scene]) => ({ kind, scene, solid: { script: { kind } } }));

export class BreathSet extends UltimateSet {
  stagesOf() {
    return STAGES;
  }

  lookOf() {
    return 'pash';
  }

  work(state, stages) {
    const [settings] = stages;
    return [
      () => { this.picture = new BreathPicture(UltimateSet.firstLevel(BreathPicture.levels, this.scale), settings); },
      ...Object.keys(BreathPicture.sources()).map((name) => () => this.picture.compile(name)),
      ...Object.keys(PASH_SCULPT.parts).map((name) => () => { PashModel.sculpt(name); }),
      () => this.picture.build(),
      () => this.picture.dress(state.player),
      () => (this.picture.settle() ? null : LoadingScreen.WAIT),
      ...stages.flatMap((stage) => this.tryOut(state, stage)),
    ];
  }

  tryOut(state, { kind, scene }) {
    return PASH_SOLID[kind].rehearsal.map((share) => () => PashRehearsal.hold(state, { kind, Scene: scene(), share }, (trial) => {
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
