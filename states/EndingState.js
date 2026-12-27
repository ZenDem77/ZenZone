import { EndingDirector } from '../cinematics/ending/EndingDirector.js';
import { EndingStage } from '../cinematics/ending/EndingStage.js';
import { MorningSet } from '../cinematics/morning/MorningSet.js';
import { CONFIG } from '../data/config.js';
import { ENDING_TEXT, TITLES_AFTER } from '../data/ending.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { State } from './State.js';

export class EndingState extends State {
  constructor(game) {
    super(game);
    this.director = null;
    this.slot = null;
    this.run = null;
    this.morning = new MorningSet();
  }

  enter({ slot = null, run }) {
    const { audio, tutorialProgress } = this.game;
    this.slot = slot;
    this.run = run;
    this.director = new EndingDirector(new EndingStage({
      classId: run.classId,
      path: run.player.path,
      run,
      simple: tutorialProgress.simpleMode,
      morning: this.morning,
      sound: (name) => audio.play(name),
      startSound: (name) => audio.startSample(name),
      stopSound: (name) => audio.stopLoop(name),
    }));
  }

  loadSteps() {
    return this.morning.steps(this.game, this.run);
  }

  loadInfo() {
    const { simpleMode } = this.game.tutorialProgress;
    return { title: TITLES_AFTER.after, subtitle: TutorialText.pick(ENDING_TEXT.loading, simpleMode), theme: 'arena', place: 'boss', difficulty: this.run.difficulty, simple: simpleMode, minTime: CONFIG.loading.shortTime };
  }

  get beds() {
    return this.director?.beds ?? {};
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
    this.game.sharpen(this.morning.sharpness);
    this.director.update(this.game.step);
    if (this.director.finished) this.leave();
  }

  get touchMode() {
    return 'scene';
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
    this.morning.free();
    this.game.sharpen(1);
  }

  render(ctx) {
    this.director.render(ctx);
  }
}
