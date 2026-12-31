import { DAGGER_SOLID } from '../../../data/dagger/solid.js';
import { MirrorCanvas } from '../../ultimates/solid/MirrorCanvas.js';

const { units, mirror } = DAGGER_SOLID;

export class DaggerCanvas extends MirrorCanvas {
  get glass() {
    return { share: mirror.share, unit: units.mirror };
  }
}
