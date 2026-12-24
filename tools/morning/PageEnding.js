import { EndingDirector } from '../../cinematics/ending/EndingDirector.js';
import { ENDING_SCENES } from '../../data/ending.js';
import { EndingState } from '../../states/EndingState.js';

const SCENES = ENDING_SCENES.filter(({ id }) => ['morning', 'title'].includes(id));

export class PageEnding extends EndingState {
  enter(options) {
    super.enter(options);
    this.director = new EndingDirector(this.director.stage, { scenes: SCENES });
  }

  leave() {
    this.game.running = false;
    this.exit();
    this.director = null;
    this.onLeave();
  }
}
