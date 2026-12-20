import { State } from './State.js';
import { CONFIG } from '../data/config.js';
import { Button } from '../ui/Button.js';
import { TextFit } from '../ui/TextFit.js';
import { OnlineText } from '../systems/online/OnlineText.js';

export class AccountManageState extends State {
  constructor(game) {
    super(game);
    const ui = CONFIG.online.ui;
    const x = (CONFIG.canvas.width - ui.panelWidth) / 2;
    this.x = x;
    this.backButton = new Button({ ...ui.backButton, label: '' });
    const top = ui.manage.buttonsY;
    this.logoutButton = new Button({ x, y: top, width: ui.panelWidth, height: ui.buttonHeight, label: '', fontSize: ui.buttonFontSize });
    this.deleteButton = new Button({ x, y: top + ui.buttonHeight + ui.buttonGap, width: ui.panelWidth, height: ui.buttonHeight, label: '', fontSize: ui.buttonFontSize, style: ui.dangerStyle });
    this.field = { id: 'confirm', label: 'deleteConfirmLabel', x, y: ui.fieldStartY, width: ui.panelWidth, height: ui.fieldHeight };
    this.messageY = ui.fieldStartY + ui.fieldHeight + ui.messageGap;
    const confirmY = this.messageY + ui.messageHeight + ui.messageGap;
    this.confirmButton = new Button({ x, y: confirmY, width: ui.panelWidth, height: ui.buttonHeight, label: '', fontSize: ui.buttonFontSize, style: ui.dangerStyle });
    this.cancelButton = new Button({ x, y: confirmY + ui.buttonHeight + ui.buttonGap, width: ui.panelWidth, height: ui.linkHeight, label: '', fontSize: ui.linkFontSize, style: ui.linkStyle });
    this.continueButton = new Button({ x, y: top, width: ui.panelWidth, height: ui.buttonHeight, label: '', fontSize: ui.buttonFontSize });
    this.mode = 'overview';
    this.message = null;
    this.busy = false;
  }

  enter() {
    this.busy = false;
    this.setMode('overview');
  }

  exit() {
    this.game.textInputs.hide();
  }

  get simple() {
    return this.game.online.simple;
  }

  get confirmWord() {
    return this.game.online.username ?? CONFIG.online.deleteConfirmWord;
  }

  setMode(mode) {
    this.mode = mode;
    this.message = null;
    if (mode !== 'confirm') {
      this.game.textInputs.hide();
      return;
    }
    this.game.textInputs.show([{
      ...this.field,
      label: OnlineText.pick('deleteConfirmLabel', this.simple, { confirmWord: this.confirmWord }),
      autocomplete: 'off',
      autocapitalize: false,
      focus: true,
    }], { onSubmit: () => this.confirmDelete(), onCancel: () => this.back() });
  }

  buttons() {
    if (this.mode === 'overview') return [this.backButton, this.logoutButton, this.deleteButton];
    if (this.mode === 'confirm') return [this.backButton, this.confirmButton, this.cancelButton];
    return [this.continueButton];
  }

  back() {
    if (this.busy) return;
    if (this.mode === 'confirm') this.setMode('overview');
    else this.game.changeState('Menu');
  }

  update() {
    const { input, online } = this.game;
    const buttons = this.buttons();
    buttons.forEach((button) => { button.enabled = !this.busy; });
    this.logoutButton.enabled = !this.busy && online.canUseAccount;
    this.deleteButton.enabled = !this.busy && online.canUseAccount;
    this.game.setPointer(buttons.some((button) => button.isHovered(input.mouse)));
    if (this.busy) return;
    if (this.mode !== 'deleted' && !online.signedIn) {
      this.game.changeState('Menu');
      return;
    }
    if (this.mode === 'deleted') {
      if (this.continueButton.isClicked(input) || input.wasPressed('Enter') || input.wasPressed('Escape')) this.game.changeState('Menu');
      return;
    }
    if (this.backButton.isClicked(input) || input.wasPressed('Escape')) this.back();
    else if (this.mode === 'overview' && this.logoutButton.isClicked(input)) this.logout();
    else if (this.mode === 'overview' && this.deleteButton.isClicked(input)) this.setMode('confirm');
    else if (this.mode === 'confirm' && this.confirmButton.isClicked(input)) this.confirmDelete();
    else if (this.mode === 'confirm' && this.cancelButton.isClicked(input)) this.setMode('overview');
  }

  async logout() {
    this.busy = true;
    this.message = { key: 'loggingOut', type: 'muted' };
    await this.game.online.signOut();
    this.busy = false;
    if (this.game.currentState === this) this.game.changeState('Menu');
  }

  async confirmDelete() {
    if (this.busy) return;
    if (this.game.textInputs.value('confirm').trim() !== this.confirmWord) {
      this.message = { key: 'deleteMismatch', type: 'error' };
      return;
    }
    this.busy = true;
    this.message = { key: 'working', type: 'muted' };
    this.game.textInputs.setDisabled(true);
    const result = await this.game.online.deleteAccount();
    this.busy = false;
    this.game.textInputs.setDisabled(false);
    if (this.game.currentState !== this) return;
    if (!result.ok) {
      this.message = { key: OnlineText.has(result.error) ? result.error : 'unknown', type: 'error' };
      return;
    }
    this.setMode('deleted');
  }

  render(ctx) {
    const { mouse } = this.game.input;
    const ui = CONFIG.online.ui;
    const simple = this.simple;
    const online = this.game.online;
    const titles = { overview: 'manageTitle', confirm: 'deleteTitle', deleted: 'deletedTitle' };
    this.drawCenteredText(ctx, OnlineText.pick(titles[this.mode], simple), ui.titleY, ui.titleSize);
    ctx.textAlign = 'center';

    if (this.mode === 'overview') {
      ctx.fillStyle = CONFIG.theme.text;
      ctx.textBaseline = 'middle';
      const name = online.username ?? OnlineText.pick('noUsername', simple);
      TextFit.fillLine(ctx, OnlineText.pick('manageUsername', simple, { username: name }), CONFIG.canvas.width / 2, ui.manage.infoY, ui.subtitleMaxWidth, ui.manage.infoSize, { bold: true });
      ctx.fillStyle = CONFIG.theme.textMuted;
      TextFit.fillLine(ctx, OnlineText.pick('manageEmail', simple, { email: online.user?.email ?? '' }), CONFIG.canvas.width / 2, ui.manage.infoY + ui.manage.infoSpacing, ui.subtitleMaxWidth, ui.manage.infoSize);
      this.logoutButton.label = OnlineText.pick('logoutButton', simple);
      this.deleteButton.label = OnlineText.pick('deleteAccountButton', simple);
    } else if (this.mode === 'confirm') {
      ctx.fillStyle = CONFIG.theme.textMuted;
      ctx.textBaseline = 'top';
      TextFit.fillBlock(ctx, OnlineText.pick('deleteWarning', simple), CONFIG.canvas.width / 2, ui.subtitleY - ui.subtitleSize / 2, ui.subtitleMaxWidth, ui.subtitleHeight, ui.subtitleSize);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillStyle = CONFIG.theme.text;
      ctx.font = TextFit.font(ui.labelSize, { bold: true });
      ctx.fillText(OnlineText.pick('deleteConfirmLabel', simple, { confirmWord: this.confirmWord }), this.field.x, this.field.y - ui.labelOffset + ui.labelSize / 2);
      this.confirmButton.label = OnlineText.pick('deleteForeverButton', simple);
      this.cancelButton.label = OnlineText.pick('cancelButton', simple);
    } else {
      ctx.fillStyle = CONFIG.theme.textMuted;
      ctx.textBaseline = 'top';
      TextFit.fillBlock(ctx, OnlineText.pick('deletedText', simple), CONFIG.canvas.width / 2, ui.subtitleY - ui.subtitleSize / 2, ui.subtitleMaxWidth, ui.subtitleHeight, ui.subtitleSize);
      this.continueButton.label = OnlineText.pick('continueButton', simple);
    }

    if (this.message) {
      const y = this.mode === 'confirm' ? this.messageY : this.deleteButton.y + ui.buttonHeight + ui.messageGap;
      ctx.fillStyle = ui.colors[this.message.type] ?? ui.colors.muted;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      TextFit.fillBlock(ctx, OnlineText.pick(this.message.key, simple, { confirmWord: this.confirmWord }), CONFIG.canvas.width / 2, y, ui.panelWidth, ui.messageHeight, ui.messageSize, { bold: true });
    }
    this.backButton.label = OnlineText.pick('backButton', simple);
    this.buttons().forEach((button) => button.render(ctx, mouse));
  }
}
