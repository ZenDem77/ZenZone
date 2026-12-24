import { CONFIG } from '../data/config.js';
import { COMPANION_TEXT } from '../data/companionText.js';
import { Comfort } from '../systems/Comfort.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { Button } from './Button.js';

export class ComfortControl {
  constructor(centerX, y) {
    const { width, height, gap, rowGap, fontSize } = CONFIG.menus.pause.comfort;
    const make = (x) => new Button({ x, y, width, height, label: '', fontSize, quiet: true, sound: 'uiToggle' });
    this.shakeButton = make(centerX - gap / 2 - width);
    this.flashButton = make(centerX + gap / 2);
    this.companionButton = new Button({ x: centerX - gap / 2 - width, y: y + height + rowGap, width: width * 2 + gap, height, label: '', fontSize, quiet: true, sound: 'uiToggle' });
  }

  contains(point) {
    return [this.shakeButton, this.flashButton, this.companionButton].some((button) => button.contains(point));
  }

  handleInput(input) {
    if (this.shakeButton.isClicked(input)) Comfort.cycleShake();
    else if (this.flashButton.isClicked(input)) Comfort.toggleFlashes();
    else if (this.companionButton.isClicked(input)) Comfort.toggleCompanion();
    else return false;
    return true;
  }

  render(ctx, mouse) {
    this.shakeButton.label = `Shake: ${Comfort.shake > 0 ? `${Math.round(Comfort.shake * 100)}%` : 'Off'}`;
    this.flashButton.label = `Flashes: ${Comfort.reduceFlashes ? 'Reduced' : 'Full'}`;
    this.companionButton.label = TutorialText.pick(COMPANION_TEXT.hide, false, { state: TutorialText.pick(Comfort.hideCompanion ? COMPANION_TEXT.hidden : COMPANION_TEXT.shown, false) });
    this.companionButton.render(ctx, mouse);
    this.shakeButton.render(ctx, mouse);
    this.flashButton.render(ctx, mouse);
  }
}
