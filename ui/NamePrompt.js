import { CONFIG } from '../data/config.js';
import { TouchTargets } from '../systems/TouchTargets.js';
import { JOURNEY_NAMES, NAME_TEXT } from '../data/menuText.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { Button } from './Button.js';
import { Enlarged } from './Enlarged.js';
import { TextEntry } from './TextEntry.js';
import { TextFit } from './TextFit.js';
import { ThemePanel } from './ThemePanel.js';

export class NamePrompt {
  constructor() {
    this.active = false;
    this.entry = new TextEntry();
    const { width, height, padding, button } = this.settings;
    this.x = (CONFIG.canvas.width - width) / 2;
    this.y = (CONFIG.canvas.height - height) / 2;
    const y = this.y + height - padding - button.height;
    const make = (x, size, options) => new Button({ x, y, width: size, height: button.height, label: '', fontSize: button.fontSize, ...options });
    this.cancelButton = make(this.x + padding, button.small, { quiet: true, sound: 'uiBack' });
    this.suggestButton = make(this.x + padding + button.small + button.gap, button.middle, { quiet: true, sound: 'uiToggle' });
    this.confirmButton = make(this.x + width - padding - button.wide, button.wide, { sound: 'uiSuccess' });
  }

  get settings() {
    return CONFIG.menus.namePrompt;
  }

  get big() {
    return Enlarged.of('prompt');
  }

  get buttons() {
    return [this.cancelButton, this.suggestButton, this.confirmButton];
  }

  open({ title, confirm, value }) {
    this.title = title;
    this.confirm = confirm;
    this.entry.set(value);
    this.active = true;
  }

  close() {
    this.active = false;
  }

  suggest() {
    const others = JOURNEY_NAMES.filter((name) => name !== this.entry.value);
    this.entry.set(others[Math.floor(Math.random() * others.length)]);
  }

  isHovering(mouse) {
    const point = this.big.toPage(mouse);
    return this.buttons.some((button) => button.isHovered(point));
  }

  update(realDt, screenInput) {
    const input = this.big.input(screenInput);
    this.entry.update(realDt, input);
    if (this.suggestButton.isClicked(input)) this.suggest();
    if (input.wasPressed('Escape') || this.cancelButton.isClicked(input)) return 'cancel';
    if (input.wasPressed('Enter') || this.confirmButton.isClicked(input)) return 'confirm';
    return null;
  }

  render(ctx, mouse, simple) {
    if (this.active) this.big.render(ctx, mouse, (point) => this.renderBoard(ctx, point, simple));
  }

  renderBoard(ctx, mouse, simple) {
    const { theme } = CONFIG;
    const { width, height, title, hint, field } = this.settings;
    const pick = (entry) => TutorialText.pick(entry, simple);
    const centerX = CONFIG.canvas.width / 2;
    TouchTargets.clear();
    ctx.save();
    ctx.fillStyle = theme.pauseDim;
    ctx.fillRect(0, 0, CONFIG.canvas.width, CONFIG.canvas.height);
    ThemePanel.board(ctx, this.x, this.y, width, height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = theme.text;
    ctx.font = `bold ${title.size}px ${theme.font}`;
    ctx.fillText(pick(this.title), centerX, this.y + title.y);
    ctx.fillStyle = theme.textMuted;
    ctx.font = `italic ${hint.size}px ${theme.font}`;
    ctx.fillText(pick(NAME_TEXT.hint), centerX, this.y + hint.y);
    this.renderField(ctx, centerX, this.y + field.y);
    this.cancelButton.label = pick(NAME_TEXT.cancel);
    this.suggestButton.label = pick(NAME_TEXT.suggest);
    this.confirmButton.label = pick(this.confirm);
    this.buttons.forEach((button) => button.render(ctx, mouse));
    ctx.restore();
  }

  renderField(ctx, centerX, y) {
    const { theme } = CONFIG;
    const { width, size, underline, counter } = this.settings.field;
    const { value, caretShown } = this.entry;
    TouchTargets.add({ x: centerX - width / 2, y: y - size, width, height: size + underline }, { keyboard: this.entry });
    ctx.fillStyle = theme.text;
    const fitted = TextFit.fitSize(ctx, value, width, size, { bold: true });
    ctx.fillText(value, centerX, y);
    if (caretShown) ctx.fillRect(centerX + ctx.measureText(value).width / 2 + 3, y - fitted / 2, 2, fitted);
    ThemePanel.divider(ctx, centerX, y + underline, width);
    ctx.fillStyle = theme.textMuted;
    ctx.textAlign = 'right';
    ctx.font = `${counter}px ${theme.font}`;
    ctx.fillText(`${value.length} / ${CONFIG.save.nameLength}`, centerX + width / 2, y + underline + counter * 1.3);
  }
}
