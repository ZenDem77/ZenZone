import { CONFIG } from '../../data/config.js';
import { TouchTargets } from '../../systems/TouchTargets.js';
import { SAVE_TEXT } from '../../data/menuText.js';
import { TutorialText } from '../../tutorial/TutorialText.js';
import { Run } from '../../world/Run.js';
import { SAVE_BOOK_VIEW } from '../../data/menuScreens.js';
import { Button } from '../Button.js';
import { Enlarged } from '../Enlarged.js';
import { PlaqueRenderer } from '../PlaqueRenderer.js';
import { TextFit } from '../TextFit.js';
import { ThemePanel } from '../ThemePanel.js';
import { UiSounds } from '../UiSounds.js';
import { DangerButton } from '../menu/DangerButton.js';
import { SaveLabel } from './SaveLabel.js';

export class DeletePrompt {
  constructor() {
    this.active = false;
    this.holding = false;
    this.held = 0;
    const { width, height, padding, button } = this.settings;
    this.x = (CONFIG.canvas.width - width) / 2;
    this.y = (CONFIG.canvas.height - height) / 2;
    const y = this.y + height - padding - button.height;
    const make = (Kind, x, size, options) => new Kind({ x, y, width: size, height: button.height, label: '', fontSize: button.fontSize, ...options });
    this.holdButton = make(DangerButton, this.x + padding, button.hold, { sound: 'uiWarn' });
    this.holdButton.touch = { hold: true };
    this.keepButton = make(Button, this.x + width - padding - button.keep, button.keep, { sound: 'uiBack' });
  }

  get settings() {
    return CONFIG.menus.deletePrompt;
  }

  get big() {
    return Enlarged.of('prompt');
  }

  get progress() {
    return Math.min(1, this.held / this.settings.holdTime);
  }

  open({ slot, data, replaces = false }) {
    Object.assign(this, { slot, data, replaces, active: true, holding: false, held: 0 });
    UiSounds.emit('uiWarn');
  }

  close() {
    this.active = false;
  }

  isHovering(mouse) {
    const point = this.big.toPage(mouse);
    return this.holdButton.isHovered(point) || this.keepButton.isHovered(point);
  }

  update(realDt, screenInput) {
    const input = this.big.input(screenInput);
    if (input.wasPressed('Escape')) {
      UiSounds.emit('uiBack');
      return 'keep';
    }
    if (this.keepButton.isClicked(input)) return 'keep';
    if (this.holdButton.isClicked(input)) this.holding = true;
    this.holding = this.holding && input.mouse.buttons.has('Mouse0') && this.holdButton.isHovered(input.mouse);
    this.held = this.holding ? this.held + realDt : 0;
    return this.progress >= 1 ? 'delete' : null;
  }

  render(ctx, mouse, simple) {
    if (this.active) this.big.render(ctx, mouse, (point) => this.renderBoard(ctx, point, simple));
  }

  renderBoard(ctx, mouse, simple) {
    const { theme } = CONFIG;
    const { width, height, padding, title, name, detail, note } = this.settings;
    const pick = (entry, values) => TutorialText.pick(entry, simple, values);
    const { data } = this;
    const line = (text, { y, size }, color, bold = false) => {
      ctx.fillStyle = color;
      TextFit.fillLine(ctx, text, CONFIG.canvas.width / 2, this.y + y, width - padding * 2, size, { bold });
    };
    TouchTargets.clear();
    ctx.save();
    ctx.fillStyle = theme.pauseDim;
    ctx.fillRect(0, 0, CONFIG.canvas.width, CONFIG.canvas.height);
    ThemePanel.board(ctx, this.x, this.y, width, height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    line(pick(this.replaces ? SAVE_TEXT.replaceTitle : SAVE_TEXT.deleteTitle), title, theme.danger, true);
    line(SaveLabel.name(this.slot, data.name, simple), name, theme.text, true);
    line(`${SaveLabel.build(data)} · ${Run.difficultyName(data.difficulty)} · ${Run.formatTime(data.playtime)}`, detail, theme.textMuted);
    line(pick(SAVE_TEXT.deleteNote, { deletedLimit: CONFIG.save.deletedLimit }), note, theme.textMuted);
    this.keepButton.label = pick(SAVE_TEXT.keepIt);
    this.keepButton.render(ctx, mouse);
    this.renderHold(ctx, mouse, pick(this.replaces ? SAVE_TEXT.holdReplace : SAVE_TEXT.holdDelete));
    ctx.restore();
  }

  renderHold(ctx, mouse, label) {
    const { theme } = CONFIG;
    const { x, y, width, height } = this.holdButton;
    this.holdButton.label = '';
    this.holdButton.render(ctx, mouse);
    if (this.progress > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, width * this.progress, height);
      ctx.clip();
      PlaqueRenderer.render(ctx, this.holdButton, { fill: SAVE_BOOK_VIEW.danger.held, trim: theme.buttonTrim, ink: theme.ink, lit: false, enabled: true });
      ctx.restore();
    }
    ctx.fillStyle = theme.buttonText;
    TextFit.fillLine(ctx, label, x + width / 2, y + height / 2 + 1, width - this.settings.padding, this.settings.button.fontSize, { bold: true });
  }
}
