import { ENDING_TIMING } from '../../data/ending.js';
import { TitleScene } from './TitleScene.js';

export class TitleAgainScene extends TitleScene {
  constructor(stage) {
    super(stage, ENDING_TIMING.titleAgain);
  }
}
