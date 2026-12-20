import { CONFIG } from '../../data/config.js';
import { Button } from '../Button.js';
import { TextFit } from '../TextFit.js';
import { OnlineText } from '../../systems/online/OnlineText.js';

export class AccountIndicator {
  constructor() {
    const settings = CONFIG.online.ui.indicator;
    this.button = new Button({
      x: settings.right - settings.buttonWidth,
      y: settings.y,
      width: settings.buttonWidth,
      height: settings.buttonHeight,
      label: '',
      fontSize: settings.buttonFontSize,
    });
  }

  update(input, online) {
    this.button.enabled = online.canUseAccount;
    return this.button.isClicked(input) ? (online.signedIn ? 'account' : 'login') : null;
  }

  isHovered(mouse) {
    return this.button.isHovered(mouse);
  }

  render(ctx, mouse, online, simple) {
    const settings = CONFIG.online.ui.indicator;
    const { theme } = CONFIG;
    this.button.label = OnlineText.pick(online.signedIn ? 'accountIndicatorButton' : 'loginIndicatorButton', simple);
    this.button.render(ctx, mouse);

    const right = this.button.x - settings.buttonGap;
    const centerY = this.button.y + settings.buttonHeight / 2;
    const name = online.signedIn ? online.username ?? OnlineText.pick('noUsername', simple) : OnlineText.pick('notLoggedIn', simple);
    const status = online.statusKey;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = theme.text;
    ctx.font = TextFit.font(settings.nameSize, { bold: true });
    ctx.fillText(name, right, centerY - settings.statusGap / 2);

    ctx.font = TextFit.font(settings.statusSize);
    ctx.fillStyle = theme.textMuted;
    const statusText = OnlineText.pick(status, simple);
    ctx.fillText(statusText, right, centerY + settings.statusGap / 2);
    const dotX = right - ctx.measureText(statusText).width - settings.dotGap;
    ctx.fillStyle = settings.colors[online.statusColor] ?? settings.colors.local;
    ctx.beginPath();
    ctx.arc(dotX, centerY + settings.statusGap / 2, settings.dotRadius, 0, Math.PI * 2);
    ctx.fill();
  }
}
