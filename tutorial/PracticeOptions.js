import { CONFIG } from '../data/config.js';
import { TUTORIAL_UI } from '../data/tutorial.js';
import { Button } from '../ui/Button.js';
import { TutorialText } from './TutorialText.js';

export class PracticeOptions {
  constructor() {
    const { x, y, width, height, gap } = CONFIG.tutorial.options;
    const make = (index) => new Button({ x, y: y + index * (height + gap), width, height, label: '', fontSize: 15, quiet: true, sound: 'uiToggle' });
    this.dummyButton = make(0);
    this.speedButton = make(1);
    this.timingButton = make(2);
    this.resetButton = make(3);
    this.resetButton.sound = 'uiPress';
    this.simpleButton = make(4);
    this.dummyMode = 'auto';
    this.speedIndex = 0;
    this.timing = false;
  }

  get buttons() {
    return [this.dummyButton, this.speedButton, this.timingButton, this.resetButton, this.simpleButton];
  }

  get speed() {
    return CONFIG.tutorial.practice.speeds[this.speedIndex];
  }

  isHovering(mouse) {
    return this.buttons.some((button) => button.isHovered(mouse));
  }

  handleInput(input) {
    if (this.dummyButton.isClicked(input)) {
      this.dummyMode = this.dummyMode === 'auto' ? 'manual' : 'auto';
      return 'dummy';
    }
    if (this.speedButton.isClicked(input)) {
      this.speedIndex = (this.speedIndex + 1) % CONFIG.tutorial.practice.speeds.length;
      return 'speed';
    }
    if (this.timingButton.isClicked(input)) {
      this.timing = !this.timing;
      return 'timing';
    }
    if (this.resetButton.isClicked(input)) return 'reset';
    if (this.simpleButton.isClicked(input)) return 'simple';
    return null;
  }

  render(ctx, mouse, simple) {
    this.dummyButton.label = TutorialText.pick(this.dummyMode === 'auto' ? TUTORIAL_UI.dummyAuto : TUTORIAL_UI.dummyManual, simple);
    this.speedButton.label = TutorialText.pick(TUTORIAL_UI.speed, simple, { speed: this.speed.toFixed(1) });
    this.timingButton.label = TutorialText.pick(this.timing ? TUTORIAL_UI.timingOn : TUTORIAL_UI.timingOff, simple);
    this.resetButton.label = TutorialText.pick(TUTORIAL_UI.resetRoom, simple);
    this.simpleButton.label = `${TutorialText.pick(TUTORIAL_UI.simpleMode, simple)}: ${simple ? 'On' : 'Off'}`;
    this.buttons.forEach((button) => button.render(ctx, mouse));
  }
}
