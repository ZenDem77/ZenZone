import { CONFIG } from '../data/config.js';
import { PlaqueRenderer } from './PlaqueRenderer.js';
import { TextFit } from './TextFit.js';
import { UiSounds } from './UiSounds.js';

export class Button {
  constructor({ x, y, width, height, label, enabled = true, fontSize = 24, style = null, font = null, quiet = false, detail = '', detailGap = CONFIG.menus.plaque.detailGap, sound = 'uiPress' }) {
    this.detail = detail;
    this.detailGap = detailGap;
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
    if (this.style) this.renderStyled(ctx, mouse);
    else this.renderPlaque(ctx, mouse);
    ctx.fillStyle = this.style?.text ?? theme.buttonText;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const maxWidth = this.width - CONFIG.textFit.buttonPadding * 2;
    const { detailGap } = this;
    const { detailSize, detailMin } = CONFIG.menus.plaque;
    const middle = this.y + this.height / 2 - (this.detail ? detailGap : 0) + 1;
    TextFit.fillLine(ctx, this.label, this.x + this.width / 2, middle, maxWidth, this.fontSize, { bold: true, family: this.font ?? theme.font });
    if (!this.detail) return;
    ctx.fillStyle = theme.buttonTrim;
    TextFit.fillLine(ctx, this.detail, this.x + this.width / 2, middle + detailGap * 2, maxWidth - detailGap * 2, detailSize, { minSize: detailMin });
  }

  renderPlaque(ctx, mouse) {
    const { theme } = CONFIG;
    const lit = this.isHovered(mouse);
    const [fill, hover] = this.quiet ? [theme.buttonQuiet, theme.buttonQuietHover] : [theme.button, theme.buttonHover];
    PlaqueRenderer.render(ctx, this, { fill: !this.enabled ? theme.buttonDisabled : lit ? hover : fill, trim: theme.buttonTrim, ink: theme.ink, lit, enabled: this.enabled });
  }

  renderStyled(ctx, mouse) {
    const { style } = this;
    ctx.fillStyle = !this.enabled ? style.disabled : this.isHovered(mouse) ? style.hover : style.fill;
    ctx.strokeStyle = style.outline;
    ctx.lineWidth = style.lineWidth;
    ctx.beginPath();
    ctx.roundRect(this.x, this.y, this.width, this.height, style.radius);
    ctx.fill();
    ctx.stroke();
  }
}
