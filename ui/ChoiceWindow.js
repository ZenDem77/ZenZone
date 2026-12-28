import { CONFIG } from '../data/config.js';
import { TouchTargets } from '../systems/TouchTargets.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { Button } from './Button.js';
import { Enlarged } from './Enlarged.js';
import { TextFit } from './TextFit.js';
import { ThemePanel } from './ThemePanel.js';

export class ChoiceWindow {
  constructor(settings, text, choices) {
    this.settings = settings;
    this.text = text;
    this.choices = choices;
    this.active = false;
    const { width, height, padding, button } = settings;
    this.x = (CONFIG.canvas.width - width) / 2;
    this.y = (CONFIG.canvas.height - height) / 2;
    const y = this.y + height - padding - button.height;
    const make = (x, size, options) => new Button({ x, y, width: size, height: button.height, label: '', fontSize: button.fontSize, ...options });
    this.firstButton = make(this.x + padding, button.first, {});
    this.secondButton = make(this.x + width - padding - button.second, button.second, { quiet: true, sound: 'uiBack' });
  }

  get big() {
    return Enlarged.of('prompt');
  }

  open() {
    this.active = true;
  }

  close() {
    this.active = false;
  }

  get buttons() {
    return [this.firstButton, this.secondButton].slice(0, this.choices.length);
  }

  isHovering(mouse) {
    const point = this.big.toPage(mouse);
    return this.buttons.some((button) => button.isHovered(point));
  }

  choose(screenInput) {
    const input = this.big.input(screenInput);
    return this.choices[this.buttons.findIndex((button) => button.isClicked(input))] ?? null;
  }

  render(ctx, mouse, simple) {
    this.big.render(ctx, mouse, (point) => this.renderBoard(ctx, point, simple));
  }

  renderBoard(ctx, mouse, simple) {
    const { theme, canvas } = CONFIG;
    const { width, height, padding, title, note, choice } = this.settings;
    const pick = (entry) => TutorialText.pick(entry, simple);
    const line = (entry, { y, size }, color, bold = false) => {
      ctx.fillStyle = color;
      TextFit.fillLine(ctx, pick(entry), canvas.width / 2, this.y + y, width - padding * 2, size, { bold });
    };
    TouchTargets.clear();
    ctx.save();
    ctx.fillStyle = theme.pauseDim;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ThemePanel.board(ctx, this.x, this.y, width, height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    line(this.text.title, title, theme.text, true);
    line(this.text.note, note, theme.textMuted);
    line(this.text.choice, choice, theme.textMuted);
    this.buttons.forEach((button, index) => {
      button.label = pick(this.text[this.choices[index]]);
      button.render(ctx, mouse);
    });
    ctx.restore();
  }
}
