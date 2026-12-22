import { CONFIG } from '../data/config.js';
import { TUTORIAL_UI } from '../data/tutorial.js';
import { Button } from '../ui/Button.js';
import { TutorialText } from './TutorialText.js';

export class LessonControls {
  constructor() {
    const { width, height } = CONFIG.tutorial.controls;
    const make = (sound) => new Button({ x: 0, y: 0, width, height, label: '', fontSize: 15, quiet: true, sound });
    this.back = make('uiBack');
    this.skip = make();
    this.next = make(null);
    this.next.quiet = false;
    this.replay = make();
  }

  get buttons() {
    return [this.back, this.skip, this.next, this.replay];
  }

  place(centerX, y) {
    const { width, gap } = CONFIG.tutorial.controls;
    const total = this.buttons.length * width + (this.buttons.length - 1) * gap;
    this.buttons.forEach((button, index) => {
      button.x = centerX - total / 2 + index * (width + gap);
      button.y = y;
    });
  }

  setLabels(simple, nextLabel = TUTORIAL_UI.next) {
    this.back.label = TutorialText.pick(TUTORIAL_UI.back, simple);
    this.skip.label = TutorialText.pick(TUTORIAL_UI.skip, simple);
    this.next.label = TutorialText.pick(nextLabel, simple);
    this.replay.label = TutorialText.pick(TUTORIAL_UI.replay, simple);
  }

  isHovering(mouse) {
    return this.buttons.some((button) => button.isHovered(mouse));
  }

  handleInput(input) {
    if (this.back.isClicked(input)) return 'back';
    if (this.skip.isClicked(input)) return 'skip';
    if (this.next.isClicked(input)) return 'next';
    if (this.replay.isClicked(input)) return 'replay';
    return null;
  }

  render(ctx, mouse) {
    this.buttons.forEach((button) => button.render(ctx, mouse));
  }
}
