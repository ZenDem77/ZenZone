import { State } from './State.js';
import { CONFIG } from '../data/config.js';
import { Button } from '../ui/Button.js';
import { TextFit } from '../ui/TextFit.js';
import { AuthService } from '../systems/online/AuthService.js';
import { OnlineText } from '../systems/online/OnlineText.js';

export class AccountState extends State {
  static modes = {
    login: {
      title: 'loginTitle',
      subtitle: 'loginSubtitle',
      fields: [
        { id: 'email', label: 'emailLabel', type: 'email', autocomplete: 'username', inputMode: 'email' },
        { id: 'password', label: 'passwordLabel', type: 'password', autocomplete: 'current-password' },
      ],
      primary: 'loginButton',
      google: true,
      links: [{ label: 'forgotLink', mode: 'forgot' }, { label: 'toSignupLink', mode: 'signup' }],
    },
    signup: {
      title: 'signupTitle',
      subtitle: 'signupSubtitle',
      fields: [
        { id: 'email', label: 'emailLabel', type: 'email', autocomplete: 'username', inputMode: 'email' },
        { id: 'password', label: 'passwordLabel', type: 'password', autocomplete: 'new-password' },
        { id: 'confirm', label: 'confirmPasswordLabel', type: 'password', autocomplete: 'new-password' },
      ],
      primary: 'signupButton',
      google: true,
      links: [{ label: 'toLoginLink', mode: 'login' }],
    },
    forgot: {
      title: 'forgotTitle',
      subtitle: 'forgotSubtitle',
      fields: [{ id: 'email', label: 'emailLabel', type: 'email', autocomplete: 'username', inputMode: 'email' }],
      primary: 'sendResetButton',
      google: false,
      links: [{ label: 'toLoginLink', mode: 'login' }],
    },
    reset: {
      title: 'resetTitle',
      subtitle: 'resetSubtitle',
      fields: [
        { id: 'password', label: 'newPasswordLabel', type: 'password', autocomplete: 'new-password' },
        { id: 'confirm', label: 'confirmPasswordLabel', type: 'password', autocomplete: 'new-password' },
      ],
      primary: 'setPasswordButton',
      google: false,
      links: [],
    },
  };

  constructor(game) {
    super(game);
    const { backButton } = CONFIG.online.ui;
    this.backButton = new Button({ ...backButton, label: '' });
    this.mode = 'login';
    this.message = null;
    this.busy = false;
    this.done = false;
    this.email = '';
    this.layout = { fields: [], primary: null, google: null, links: [], messageY: 0 };
  }

  enter(params = {}) {
    this.message = params.message ?? null;
    this.busy = false;
    this.done = false;
    this.setMode(params.mode ?? 'login');
  }

  exit() {
    this.rememberEmail();
    this.game.textInputs.hide();
  }

  get simple() {
    return this.game.online.simple;
  }

  get config() {
    return AccountState.modes[this.mode];
  }

  setMode(mode) {
    this.rememberEmail();
    this.mode = mode;
    this.done = false;
    this.buildLayout();
    this.showInputs();
  }

  rememberEmail() {
    if (this.game.textInputs.fields.has('email')) this.email = this.game.textInputs.value('email').trim();
  }

  buildLayout() {
    const ui = CONFIG.online.ui;
    const x = (CONFIG.canvas.width - ui.panelWidth) / 2;
    const fields = this.done ? [] : this.config.fields;
    this.layout.fields = fields.map((field, index) => ({ ...field, x, y: ui.fieldStartY + index * ui.fieldSpacing, width: ui.panelWidth, height: ui.fieldHeight }));
    const fieldsBottom = fields.length > 0 ? ui.fieldStartY + (fields.length - 1) * ui.fieldSpacing + ui.fieldHeight : ui.fieldStartY;
    this.layout.messageY = fieldsBottom + ui.messageGap;
    let y = this.layout.messageY + ui.messageHeight + ui.messageGap;
    this.layout.primary = new Button({ x, y, width: ui.panelWidth, height: ui.buttonHeight, label: '', fontSize: ui.buttonFontSize });
    y += ui.buttonHeight + ui.buttonGap;
    this.layout.google = null;
    if (this.config.google && !this.done) {
      this.layout.google = new Button({ x, y, width: ui.panelWidth, height: ui.buttonHeight, label: '', fontSize: ui.buttonFontSize, style: ui.googleStyle });
      y += ui.buttonHeight + ui.buttonGap;
    }
    const links = this.done ? [] : this.config.links;
    this.layout.links = links.map((link, index) => ({
      ...link,
      button: new Button({ x, y: y + index * ui.linkHeight, width: ui.panelWidth, height: ui.linkHeight, label: '', fontSize: ui.linkFontSize, style: ui.linkStyle }),
    }));
  }

  showInputs() {
    const simple = this.simple;
    const fields = this.layout.fields.map((field) => ({
      ...field,
      label: OnlineText.pick(field.label, simple),
      value: field.id === 'email' ? this.email : '',
      maxLength: field.id === 'email' ? CONFIG.online.email.maxLength : undefined,
      focus: field.id === 'email' ? !this.email : field.id === 'password',
    }));
    if (fields.length === 0) {
      this.game.textInputs.hide();
      return;
    }
    this.game.textInputs.show(fields, { onSubmit: () => this.submit(), onCancel: () => this.back() });
  }

  back() {
    if (this.busy) return;
    if (this.mode === 'forgot' || (this.mode === 'signup' && !this.done)) {
      this.message = null;
      this.setMode('login');
      return;
    }
    this.game.changeState('Menu');
  }

  update() {
    const { input } = this.game;
    const buttons = this.buttons();
    buttons.forEach((button) => { button.enabled = !this.busy; });
    this.game.setPointer(buttons.some((button) => button.isHovered(input.mouse)));
    if (this.busy) return;
    if (this.backButton.isClicked(input) || input.wasPressed('Escape')) {
      this.back();
      return;
    }
    if (this.layout.primary.isClicked(input)) this.submit();
    else if (this.layout.google?.isClicked(input)) this.google();
    else {
      const link = this.layout.links.find(({ button }) => button.isClicked(input));
      if (link) {
        this.message = null;
        this.setMode(link.mode);
      }
    }
  }

  buttons() {
    return [this.backButton, this.layout.primary, this.layout.google, ...this.layout.links.map(({ button }) => button)].filter(Boolean);
  }

  async submit() {
    if (this.busy) return;
    if (this.done) {
      this.game.changeState('Menu');
      return;
    }
    const inputs = this.game.textInputs;
    const email = inputs.value('email').trim();
    const password = inputs.value('password');
    const confirm = inputs.value('confirm');
    if ((this.mode === 'signup' || this.mode === 'reset') && password !== confirm) {
      this.showMessage('passwordMismatch', 'error');
      return;
    }
    const action = {
      login: () => this.game.online.signInWithEmail(email, password),
      signup: () => AuthService.signUp(email, password),
      forgot: () => AuthService.sendPasswordReset(email),
      reset: () => AuthService.updatePassword(password),
    }[this.mode];
    const result = await this.runBusy(action);
    if (this.game.currentState !== this || !result) return;
    if (!result.ok) {
      this.showMessage(result.error, 'error');
      return;
    }
    if (this.mode === 'login') this.game.changeState('Menu');
    else if (this.mode === 'signup') {
      this.email = email;
      this.setMode('login');
      this.showMessage('checkEmail', 'info');
    } else if (this.mode === 'forgot') this.showMessage('resetSent', 'info');
    else {
      this.done = true;
      this.buildLayout();
      this.showInputs();
      this.showMessage('passwordUpdated', 'info');
    }
  }

  async google() {
    const result = await this.runBusy(() => AuthService.signInWithGoogle());
    if (this.game.currentState === this && result && !result.ok) this.showMessage(result.error, 'error');
  }

  async runBusy(action) {
    this.busy = true;
    this.message = { key: 'working', type: 'muted' };
    this.game.textInputs.setDisabled(true);
    try {
      return await action();
    } finally {
      this.busy = false;
      if (this.message?.key === 'working') this.message = null;
      this.game.textInputs.setDisabled(false);
    }
  }

  showMessage(key, type) {
    this.message = { key: OnlineText.has(key) ? key : 'unknown', type };
  }

  render(ctx) {
    const { mouse } = this.game.input;
    const ui = CONFIG.online.ui;
    const simple = this.simple;
    const config = this.config;
    this.drawCenteredText(ctx, OnlineText.pick(config.title, simple), ui.titleY, ui.titleSize);
    ctx.fillStyle = CONFIG.theme.textMuted;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    TextFit.fillLine(ctx, OnlineText.pick(config.subtitle, simple), CONFIG.canvas.width / 2, ui.subtitleY, ui.subtitleMaxWidth, ui.subtitleSize);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = CONFIG.theme.text;
    this.layout.fields.forEach((field) => {
      ctx.font = TextFit.font(ui.labelSize, { bold: true });
      ctx.fillText(OnlineText.pick(field.label, simple), field.x, field.y - ui.labelOffset + ui.labelSize / 2);
    });

    if (this.message) {
      ctx.fillStyle = ui.colors[this.message.type] ?? ui.colors.muted;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      TextFit.fillBlock(ctx, OnlineText.pick(this.message.key, simple), CONFIG.canvas.width / 2, this.layout.messageY, ui.panelWidth, ui.messageHeight, ui.messageSize, { bold: true });
    }

    this.backButton.label = OnlineText.pick('backButton', simple);
    this.layout.primary.label = OnlineText.pick(this.done ? 'continueButton' : config.primary, simple);
    if (this.layout.google) this.layout.google.label = OnlineText.pick('googleButton', simple);
    this.layout.links.forEach(({ label, button }) => { button.label = OnlineText.pick(label, simple); });
    this.buttons().forEach((button) => button.render(ctx, mouse));
  }
}
