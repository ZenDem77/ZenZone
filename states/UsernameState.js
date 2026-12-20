import { State } from './State.js';
import { CONFIG } from '../data/config.js';
import { Button } from '../ui/Button.js';
import { TextFit } from '../ui/TextFit.js';
import { OnlineText } from '../systems/online/OnlineText.js';

export class UsernameState extends State {
  constructor(game) {
    super(game);
    const ui = CONFIG.online.ui;
    const x = (CONFIG.canvas.width - ui.panelWidth) / 2;
    this.field = { id: 'username', label: 'usernameLabel', x, y: ui.fieldStartY, width: ui.panelWidth, height: ui.fieldHeight };
    this.messageY = ui.fieldStartY + ui.fieldHeight + ui.messageGap;
    const buttonY = this.messageY + ui.messageHeight + ui.messageGap;
    this.confirmButton = new Button({ x, y: buttonY, width: ui.panelWidth, height: ui.buttonHeight, label: '', fontSize: ui.buttonFontSize });
    this.laterButton = new Button({ x, y: buttonY + ui.buttonHeight + ui.buttonGap, width: ui.panelWidth, height: ui.linkHeight, label: '', fontSize: ui.linkFontSize, style: ui.linkStyle });
    this.message = null;
    this.busy = false;
  }

  enter() {
    this.message = null;
    this.busy = false;
    const { maxLength } = CONFIG.online.username;
    this.game.textInputs.show([{ ...this.field, label: OnlineText.pick('usernameLabel', this.simple), maxLength, autocomplete: 'off', autocapitalize: false, focus: true }], {
      onSubmit: () => this.submit(),
      onCancel: () => this.later(),
    });
  }

  exit() {
    this.game.textInputs.hide();
  }

  get simple() {
    return this.game.online.simple;
  }

  update() {
    const { input } = this.game;
    const buttons = [this.confirmButton, this.laterButton];
    buttons.forEach((button) => { button.enabled = !this.busy; });
    this.game.setPointer(buttons.some((button) => button.isHovered(input.mouse)));
    if (this.busy) return;
    if (this.confirmButton.isClicked(input)) this.submit();
    else if (this.laterButton.isClicked(input) || input.wasPressed('Escape')) this.later();
  }

  later() {
    if (this.busy) return;
    this.game.online.deferUsername();
    this.game.changeState('Menu');
  }

  async submit() {
    if (this.busy) return;
    const username = this.game.textInputs.value('username').trim();
    this.busy = true;
    this.message = { key: 'working', type: 'muted' };
    this.game.textInputs.setDisabled(true);
    const result = await this.game.online.createUsername(username);
    this.busy = false;
    this.game.textInputs.setDisabled(false);
    if (this.game.currentState !== this) return;
    if (result.ok) {
      this.game.changeState('Menu');
      return;
    }
    this.message = { key: OnlineText.has(result.error) ? result.error : 'unknown', type: 'error' };
  }

  render(ctx) {
    const { mouse } = this.game.input;
    const ui = CONFIG.online.ui;
    const simple = this.simple;
    this.drawCenteredText(ctx, OnlineText.pick('usernameTitle', simple), ui.titleY, ui.titleSize);
    ctx.fillStyle = CONFIG.theme.textMuted;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    TextFit.fillLine(ctx, OnlineText.pick('usernameSubtitle', simple), CONFIG.canvas.width / 2, ui.subtitleY, ui.subtitleMaxWidth, ui.subtitleSize);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = CONFIG.theme.text;
    ctx.font = TextFit.font(ui.labelSize, { bold: true });
    ctx.fillText(OnlineText.pick(this.field.label, simple), this.field.x, this.field.y - ui.labelOffset + ui.labelSize / 2);
    if (this.message) {
      ctx.fillStyle = ui.colors[this.message.type] ?? ui.colors.muted;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      TextFit.fillBlock(ctx, OnlineText.pick(this.message.key, simple), CONFIG.canvas.width / 2, this.messageY, ui.panelWidth, ui.messageHeight, ui.messageSize, { bold: true });
    }
    this.confirmButton.label = OnlineText.pick('confirmUsernameButton', simple);
    this.laterButton.label = OnlineText.pick('laterButton', simple);
    this.confirmButton.render(ctx, mouse);
    this.laterButton.render(ctx, mouse);
  }
}
