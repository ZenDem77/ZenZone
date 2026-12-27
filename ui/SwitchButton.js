import { CONFIG } from '../data/config.js';
import { TouchTargets } from '../systems/TouchTargets.js';
import { Button } from './Button.js';
import { TextFit } from './TextFit.js';
import { UiSounds } from './UiSounds.js';
import { Switch } from './settings/Switch.js';

export class SwitchButton extends Button {
  constructor(options) {
    super({ quiet: true, sound: 'uiToggle', ...options });
    this.on = false;
    this.lever = new Switch();
  }

  get gems() {
    return false;
  }

  render(ctx, mouse) {
    const { padding, share, stretch } = CONFIG.menus.controls.button;
    const lit = this.isLit(mouse);
    const height = this.height * share;
    const width = height * stretch;
    TouchTargets.add(this, this.touch);
    if (lit) UiSounds.hover(`${this.x},${this.y}`);
    this.renderPlaque(ctx, mouse);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = CONFIG.theme.buttonText;
    TextFit.fillLine(ctx, this.label, this.x + padding, this.y + this.height / 2 + 1, this.width - width - padding * 2.5, this.fontSize, { bold: true });
    Switch.draw(ctx, { x: this.x + this.width - padding - width, y: this.y + (this.height - height) / 2, width, height }, this.lever.slide(this.on), { lit });
  }
}
