import { CONFIG } from '../data/config.js';
import { TUTORIAL_UI } from '../data/tutorial.js';
import { TOUCH_TEXT } from '../data/touch.js';
import { TouchMode } from '../systems/TouchMode.js';
import { Button } from '../ui/Button.js';
import { SwitchButton } from '../ui/SwitchButton.js';
import { TutorialText } from './TutorialText.js';
import { ScreenFit } from '../systems/ScreenFit.js';

export class PracticeOptions {
  constructor() {
    const make = () => new Button({ x: 0, y: 0, width: 0, height: 0, label: '', quiet: true, sound: 'uiToggle' });
    const makeSwitch = () => new SwitchButton({ x: 0, y: 0, width: 0, height: 0, label: '' });
    this.dummyButton = makeSwitch();
    this.speedButton = make();
    this.timingButton = makeSwitch();
    this.resetButton = make();
    this.resetButton.sound = 'uiPress';
    this.simpleButton = makeSwitch();
    this.strikeButton = make();
    this.strikeButton.sound = 'uiPress';
    this.striking = false;
    this.dummyMode = 'auto';
    this.speedIndex = 0;
    this.timing = false;
    this.place();
  }

  place() {
    const { x, y, width, height, gap, fontSize, strike } = TouchMode.fit(CONFIG.tutorial.options);
    this.column.forEach((button, index) => Object.assign(button, { x: ScreenFit.edge + x, y: y + index * (height + gap), width, height, fontSize }));
    Object.assign(this.strikeButton, { x: ScreenFit.edge + strike.x, y: strike.y ?? y, width, height, fontSize });
  }

  get column() {
    return [this.dummyButton, this.speedButton, this.timingButton, this.resetButton, this.simpleButton];
  }

  get asksToStrike() {
    return TouchMode.on && this.dummyMode === 'manual';
  }

  get buttons() {
    return this.asksToStrike ? [...this.column, this.strikeButton] : this.column;
  }

  takeStrike() {
    const { striking } = this;
    this.striking = false;
    return striking;
  }

  get speed() {
    return CONFIG.tutorial.practice.speeds[this.speedIndex];
  }

  isHovering(mouse) {
    return this.buttons.some((button) => button.isHovered(mouse));
  }

  handleInput(input) {
    this.place();
    if (this.asksToStrike && this.strikeButton.isClicked(input)) {
      this.striking = true;
      return 'strike';
    }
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
    this.timingButton.label = TutorialText.pick(TUTORIAL_UI.timing, simple);
    Object.assign(this.dummyButton, { on: this.dummyMode === 'auto' });
    Object.assign(this.timingButton, { on: this.timing });
    Object.assign(this.simpleButton, { on: simple });
    this.resetButton.label = TutorialText.pick(TUTORIAL_UI.resetRoom, simple);
    this.simpleButton.label = TutorialText.pick(TUTORIAL_UI.simpleMode, simple);
    this.strikeButton.label = TutorialText.pick(TOUCH_TEXT.strike, simple);
    this.place();
    this.buttons.forEach((button) => button.render(ctx, mouse));
  }
}
