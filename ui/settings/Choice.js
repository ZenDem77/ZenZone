import { CONFIG } from '../../data/config.js';
import { FrameRate } from '../../systems/FrameRate.js';
import { TouchMode } from '../../systems/TouchMode.js';
import { TouchTargets } from '../../systems/TouchTargets.js';
import { TutorialText } from '../../tutorial/TutorialText.js';
import { TextFit } from '../TextFit.js';
import { UiSounds } from '../UiSounds.js';

export class Choice {
  constructor({ options, wide = false }) {
    this.options = options;
    this.wide = wide;
    this.parts = [];
    this.slid = null;
  }

  place({ x, y, width, height }) {
    const share = width / this.options.length;
    this.parts = this.options.map(({ value }, index) => ({ value, x: x + index * share, y, width: share, height }));
    return this.parts;
  }

  partAt(point) {
    return this.parts.find(({ x, y, width, height }) => point.x >= x && point.x < x + width && point.y >= y && point.y <= y + height) ?? null;
  }

  contains(point) {
    return this.partAt(point) !== null;
  }

  handleInput(input, value, change) {
    if (!input.wasPressed('Mouse0')) return;
    const part = this.partAt(input.mouse);
    if (!part || part.value === value) return;
    UiSounds.emit('uiToggle');
    change(part.value);
  }

  render(ctx, { right, middle, value, mouse, size, simple }) {
    const { height, wide } = size.choice;
    const width = this.wide ? wide : size.choice.width;
    this.draw(ctx, { x: right - width, y: middle - height / 2, width, height }, { value, mouse, simple, fontSize: size.choice.fontSize });
  }

  draw(ctx, box, { value, mouse, simple, fontSize }) {
    const { theme } = CONFIG;
    const { outline, line, inset, ease, radius, colors } = CONFIG.menus.controls;
    this.place(box).forEach((part) => TouchTargets.add(part));
    const chosen = Math.max(0, this.parts.findIndex((part) => part.value === value));
    this.slid = this.slid === null ? chosen : this.slid + (chosen - this.slid) * FrameRate.eased(ease);
    if (Math.abs(chosen - this.slid) < 0.01) this.slid = chosen;
    const share = this.parts[0].width;
    ctx.save();
    ctx.lineWidth = line;
    ctx.strokeStyle = outline;
    ctx.beginPath();
    ctx.roundRect(box.x, box.y, box.width, box.height, radius);
    ctx.fillStyle = colors.off;
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(box.x + this.slid * share + inset, box.y + inset, share - inset * 2, box.height - inset * 2, radius - inset);
    ctx.fillStyle = colors.chosen;
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    this.parts.forEach((part, index) => {
      const lit = mouse && (!TouchMode.on || TouchMode.pressing) && this.partAt(mouse) === part;
      if (lit) UiSounds.hover(`${part.x},${part.y}`);
      ctx.fillStyle = index === Math.round(this.slid) ? theme.buttonText : lit ? theme.accent : theme.text;
      TextFit.fillLine(ctx, TutorialText.pick(this.options[index].name, simple), part.x + share / 2, box.y + box.height / 2 + 1, share - inset * 4, fontSize, { bold: true });
    });
    ctx.restore();
  }
}
