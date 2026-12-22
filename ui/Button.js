import { CONFIG } from '../data/config.js';
import { TextFit } from './TextFit.js';
import { UiSounds } from './UiSounds.js';

export class Button {
  constructor({ x, y, width, height, label, enabled = true, fontSize = 24, style = null, font = null, quiet = false, sound = 'uiPress' }) {
    this.quiet = quiet;
    this.sound = sound;
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.label = label;
    this.enabled = enabled;
    this.fontSize = fontSize;
    this.style = style;
    this.font = font;
  }

  contains(point) {
    return point.x >= this.x && point.x <= this.x + this.width
      && point.y >= this.y && point.y <= this.y + this.height;
  }

  isHovered(mouse) {
    return this.enabled && this.contains(mouse);
  }

  isClicked(input) {
    if (input.wasPressed('Mouse0') === null || !this.contains(input.mouse)) return false;
    return UiSounds.result(this.enabled, this.sound);
  }

  render(ctx, mouse) {
    if (this.isHovered(mouse)) UiSounds.hover(`${this.x},${this.y}`);
    const { theme } = CONFIG;
    const style = this.style ?? { fill: this.quiet ? theme.buttonQuiet : theme.button, hover: this.quiet ? theme.buttonQuietHover : theme.buttonHover, disabled: theme.buttonDisabled, outline: theme.outline, text: theme.textInverse, lineWidth: 4, radius: 8 };
    ctx.fillStyle = !this.enabled ? style.disabled : this.isHovered(mouse) ? style.hover : style.fill;
    ctx.strokeStyle = style.outline;
    ctx.lineWidth = style.lineWidth;
    ctx.beginPath();
    ctx.roundRect(this.x, this.y, this.width, this.height, style.radius);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = style.text;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const maxWidth = this.width - CONFIG.textFit.buttonPadding * 2;
    TextFit.fillLine(ctx, this.label, this.x + this.width / 2, this.y + this.height / 2, maxWidth, this.fontSize, { bold: true, family: this.font ?? theme.font });
  }
}
