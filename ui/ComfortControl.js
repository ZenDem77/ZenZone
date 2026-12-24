import { CONFIG } from '../data/config.js';
import { COMPANION_TEXT } from '../data/companionText.js';
import { SCENE_TEXT } from '../data/sceneText.js';
import { Comfort } from '../systems/Comfort.js';
import { SceneMode } from '../systems/SceneMode.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { Button } from './Button.js';

export class ComfortControl {
  constructor(centerX, y) {
    const { width, height, gap, rowGap, fontSize, scenes } = CONFIG.menus.pause.comfort;
    const make = (x) => new Button({ x, y, width, height, label: '', fontSize, quiet: true, sound: 'uiToggle' });
    this.shakeButton = make(centerX - gap / 2 - width);
    this.flashButton = make(centerX + gap / 2);
    const wide = { x: centerX - gap / 2 - width, width: width * 2 + gap, label: '', fontSize, quiet: true, sound: 'uiToggle' };
    this.companionButton = new Button({ ...wide, y: y + height + rowGap, height });
    this.sceneButton = new Button({ ...wide, y: y + (height + rowGap) * 2, ...scenes });
  }

  get buttons() {
    return [this.shakeButton, this.flashButton, this.companionButton, this.sceneButton];
  }

  contains(point) {
    return this.buttons.some((button) => button.contains(point));
  }

  handleInput(input) {
    if (this.shakeButton.isClicked(input)) Comfort.cycleShake();
    else if (this.flashButton.isClicked(input)) Comfort.toggleFlashes();
    else if (this.companionButton.isClicked(input)) Comfort.toggleCompanion();
    else if (this.sceneButton.isClicked(input)) SceneMode.toggle();
    else return false;
    return true;
  }

  render(ctx, mouse, simple = false) {
    this.shakeButton.label = `Shake: ${Comfort.shake > 0 ? `${Math.round(Comfort.shake * 100)}%` : 'Off'}`;
    this.flashButton.label = `Flashes: ${Comfort.reduceFlashes ? 'Reduced' : 'Full'}`;
    this.companionButton.label = TutorialText.pick(COMPANION_TEXT.hide, simple, { state: TutorialText.pick(Comfort.hideCompanion ? COMPANION_TEXT.hidden : COMPANION_TEXT.shown, simple) });
    this.sceneButton.label = TutorialText.pick(SCENE_TEXT.label, simple, { state: SCENE_TEXT.modes[SceneMode.flat ? 'flat' : 'solid'] });
    this.sceneButton.detail = TutorialText.pick(SCENE_TEXT.details[SceneMode.status], simple);
    this.buttons.forEach((button) => button.render(ctx, mouse));
  }
}
