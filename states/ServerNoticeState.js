import { State } from './State.js';
import { CONFIG } from '../data/config.js';
import { Button } from '../ui/Button.js';
import { TextFit } from '../ui/TextFit.js';
import { OnlineText } from '../systems/online/OnlineText.js';

const NOTICES = {
  elsewhere: { title: 'elsewhereTitle', text: 'elsewhereText', button: 'elsewhereButton' },
  outdated: { title: 'outdatedTitle', text: 'outdatedText', button: 'outdatedButton' },
  unavailable: { title: 'serverDownTitle', text: 'serverDownText', button: 'serverDownButton' },
};

export class ServerNoticeState extends State {
  constructor(game) {
    super(game);
    const ui = CONFIG.online.ui;
    this.kind = 'elsewhere';
    this.button = new Button({
      x: (CONFIG.canvas.width - ui.panelWidth) / 2,
      y: ui.manage.buttonsY,
      width: ui.panelWidth,
      height: ui.linkHeight,
      label: '',
      fontSize: ui.linkFontSize,
      style: ui.linkStyle,
    });
  }

  enter(params) {
    this.kind = NOTICES[params.kind] ? params.kind : 'elsewhere';
  }

  update() {
    const { input, online } = this.game;
    if (this.kind === 'unavailable' && (online.server.connected || !online.signedIn)) {
      this.game.changeState('Menu');
      return;
    }
    this.game.setPointer(this.button.isHovered(input.mouse));
    if (!this.button.isClicked(input)) return;
    if (this.kind === 'outdated') {
      window.location.reload();
      return;
    }
    online.reconnectServer();
    if (this.kind !== 'unavailable') this.game.changeState('Menu');
  }

  retryValues() {
    const { server } = this.game.online;
    const seconds = server.retryIn;
    return { seconds: seconds === null ? 0 : Math.ceil(seconds) };
  }

  render(ctx) {
    const ui = CONFIG.online.ui;
    const simple = this.game.online.simple;
    const notice = NOTICES[this.kind];
    this.drawCenteredText(ctx, OnlineText.pick(notice.title, simple), ui.titleY, ui.titleSize);
    ctx.fillStyle = CONFIG.theme.textMuted;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    TextFit.fillBlock(ctx, OnlineText.pick(notice.text, simple, this.retryValues()), CONFIG.canvas.width / 2, ui.subtitleY - ui.subtitleSize / 2, ui.subtitleMaxWidth, ui.subtitleHeight, ui.subtitleSize);
    this.button.label = OnlineText.pick(notice.button, simple);
    this.button.render(ctx, this.game.input.mouse);
  }
}
