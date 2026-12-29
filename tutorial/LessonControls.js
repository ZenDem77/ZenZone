import { CONFIG } from '../data/config.js';
import { TUTORIAL_UI } from '../data/tutorial.js';
import { TouchMode } from '../systems/TouchMode.js';
import { Button } from '../ui/Button.js';
import { TutorialText } from './TutorialText.js';

export class LessonControls {
  constructor() {
    const make = (sound, quiet = true) => new Button({ x: 0, y: 0, width: 0, height: 0, label: '', quiet, sound });
    this.replay = make();
    this.back = make('uiBack');
    this.main = make(null, false);
    this.skips = false;
  }

  static get settings() {
    return TouchMode.fit(CONFIG.tutorial.controls);
  }

  get buttons() {
    return [this.replay, this.back, this.main];
  }

  place(centerX, y) {
    const { main, width, height, gap, fontSize } = LessonControls.settings;
    let x = centerX - (width * 2 + main + gap * 2) / 2;
    this.buttons.forEach((button) => {
      Object.assign(button, { x, y, width: button === this.main ? main : width, height, fontSize });
      x += button.width + gap;
    });
  }

  show(simple, { goes, skips, label = TUTORIAL_UI.next }) {
    this.skips = skips && !goes;
    this.replay.label = TutorialText.pick(TUTORIAL_UI.replay, simple);
    this.back.label = TutorialText.pick(TUTORIAL_UI.back, simple);
    Object.assign(this.main, { label: TutorialText.pick(this.skips ? TUTORIAL_UI.skip : label, simple), quiet: this.skips, enabled: goes || this.skips });
  }

  isHovering(mouse) {
    return this.buttons.some((button) => button.isHovered(mouse));
  }

  handleInput(input) {
    if (this.replay.isClicked(input)) return 'replay';
    if (this.back.isClicked(input)) return 'back';
    if (this.main.enabled && this.main.isClicked(input)) return this.skips ? 'skip' : 'next';
    return null;
  }

  render(ctx, mouse) {
    this.buttons.forEach((button) => button.render(ctx, mouse));
  }
}
