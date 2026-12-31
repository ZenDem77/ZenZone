import { LastLinkScene } from '../cinematics/dagger/LastLinkScene.js';
import { StagePair } from './StagePair.js';

export class StageLastLink extends StagePair(LastLinkScene) {
  shatter() {
    this.clear();
  }
}
