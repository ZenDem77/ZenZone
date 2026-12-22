import { CONFIG } from '../data/config.js';
import { Comfort } from '../systems/Comfort.js';
import { Button } from './Button.js';

export class ComfortControl {
  constructor(centerX, y) {
    const { width, height, gap, fontSize } = CONFIG.menus.pause.comfort;
    const make = (x) => new Button({ x, y, width, height, label: '', fontSize, quiet: true, sound: 'uiToggle' });
    this.shakeButton = make(centerX - gap / 2 - width);
    this.flashButton = make(centerX + gap / 2);
  }

  contains(point) {
    return this.shakeButton.contains(point) || this.flashButton.contains(point);
  }

  handleInput(input) {
    if (this.shakeButton.isClicked(input)) Comfort.cycleShake();
    else if (this.flashButton.isClicked(input)) Comfort.toggleFlashes();
    else return false;
    return true;
  }

  render(ctx, mouse) {
    this.shakeButton.label = `Shake: ${Comfort.shake > 0 ? `${Math.round(Comfort.shake * 100)}%` : 'Off'}`;
    this.flashButton.label = `Flashes: ${Comfort.reduceFlashes ? 'Reduced' : 'Full'}`;
    this.shakeButton.render(ctx, mouse);
    this.flashButton.render(ctx, mouse);
  }
}
