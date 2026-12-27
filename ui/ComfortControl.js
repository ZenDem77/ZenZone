import { CONFIG } from '../data/config.js';
import { COMPANION_TEXT } from '../data/companionText.js';
import { MENU_TEXT } from '../data/menuText.js';
import { SCENE_TEXT } from '../data/sceneText.js';
import { TEMPER_TEXT } from '../data/reaper/temper.js';
import { Comfort } from '../systems/Comfort.js';
import { Fullscreen } from '../systems/Fullscreen.js';
import { SceneMode } from '../systems/SceneMode.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { Button } from './Button.js';

export class ComfortControl {
  constructor(centerX, top, talks = false) {
    const { comfort } = CONFIG.menus.pause;
    const { width, height, gap, rowGap, fontSize, companionWidth, scenes } = talks ? { ...comfort, ...comfort.crowded } : comfort;
    const y = talks ? top + comfort.crowded.y - comfort.y : top;
    const make = (x) => new Button({ x, y, width, height, label: '', fontSize, quiet: true, sound: 'uiToggle' });
    this.shakeButton = make(centerX - gap / 2 - width);
    this.flashButton = make(centerX + gap / 2);
    const wide = { x: centerX - gap / 2 - width, width: width * 2 + gap, label: '', fontSize, quiet: true, sound: 'uiToggle' };
    const second = y + height + rowGap;
    const shared = Fullscreen.supported;
    this.companionButton = new Button({ ...wide, y: second, width: shared ? companionWidth : wide.width, height });
    this.fullscreenButton = shared ? new Button({ ...wide, x: wide.x + companionWidth + gap, y: second, width: wide.width - companionWidth - gap, height }) : null;
    this.languageButton = talks ? new Button({ ...wide, y: y + (height + rowGap) * 2, height }) : null;
    this.sceneButton = new Button({ ...wide, y: y + (height + rowGap) * (talks ? 3 : 2), ...scenes });
  }

  get buttons() {
    return [this.shakeButton, this.flashButton, this.companionButton, this.fullscreenButton, this.languageButton, this.sceneButton].filter(Boolean);
  }

  contains(point) {
    return this.buttons.some((button) => button.contains(point));
  }

  handleInput(input) {
    if (this.shakeButton.isClicked(input)) Comfort.cycleShake();
    else if (this.flashButton.isClicked(input)) Comfort.toggleFlashes();
    else if (this.companionButton.isClicked(input)) Comfort.toggleCompanion();
    else if (this.fullscreenButton?.isClicked(input)) Fullscreen.toggle();
    else if (this.languageButton?.isClicked(input)) Comfort.toggleLanguage();
    else if (this.sceneButton.isClicked(input)) SceneMode.toggle();
    else return false;
    return true;
  }

  render(ctx, mouse, simple = false) {
    this.shakeButton.label = `Shake: ${Comfort.shake > 0 ? `${Math.round(Comfort.shake * 100)}%` : 'Off'}`;
    this.flashButton.label = `Flashes: ${Comfort.reduceFlashes ? 'Reduced' : 'Full'}`;
    this.companionButton.label = TutorialText.pick(COMPANION_TEXT.hide, simple, { state: TutorialText.pick(Comfort.hideCompanion ? COMPANION_TEXT.hidden : COMPANION_TEXT.shown, simple) });
    if (this.fullscreenButton) this.fullscreenButton.label = TutorialText.pick(MENU_TEXT.fullscreen, simple, { state: Fullscreen.active ? 'On' : 'Off' });
    if (this.languageButton) this.languageButton.label = TutorialText.pick(TEMPER_TEXT.strong, simple, { state: Comfort.strongLanguage ? 'On' : 'Off' });
    this.sceneButton.label = TutorialText.pick(SCENE_TEXT.label, simple, { state: SCENE_TEXT.modes[SceneMode.flat ? 'flat' : 'solid'] });
    this.sceneButton.detail = TutorialText.pick(SCENE_TEXT.details[SceneMode.status], simple);
    this.buttons.forEach((button) => button.render(ctx, mouse));
  }
}
