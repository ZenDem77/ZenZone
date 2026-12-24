import { EndingDirector } from '../cinematics/ending/EndingDirector.js';
import { EndingStage } from '../cinematics/ending/EndingStage.js';
import { CONFIG } from '../data/config.js';
import { State } from './State.js';

export class EndingState extends State {
  constructor(game) {
    super(game);
    this.director = null;
    this.slot = null;
  }

  enter({ slot = null, run }) {
    const { audio, tutorialProgress } = this.game;
    this.slot = slot;
    this.director = new EndingDirector(new EndingStage({
      classId: run.classId,
      path: run.player.path,
      run,
      simple: tutorialProgress.simpleMode,
      sound: (name) => audio.play(name),
      startSound: (name) => audio.startSample(name),
      stopSound: (name) => audio.stopLoop(name),
    }));
  }

  get score() {
    return this.director?.score ?? null;
  }

  update() {
    const { input } = this.game;
    if (input.wasPressed('Escape')) {
      this.leave();
      return;
    }
    if (input.wasPressed(CONFIG.bossIntro.skip.key)) this.director.skip();
    this.director.update(this.game.step);
    if (this.director.finished) this.leave();
  }

  leave() {
    if (this.slot === null) {
      this.game.closeMemory();
      return;
    }
    this.game.changeState('SaveDetail', { slot: this.slot });
  }

  exit() {
    this.director?.dispose();
  }

  render(ctx) {
    this.director.render(ctx);
  }
}
