import { CONFIG } from '../../data/config.js';
import { Button } from '../Button.js';
import { TextFit } from '../TextFit.js';
import { OnlineText } from '../../systems/online/OnlineText.js';

export class RequestPrompt {
  constructor() {
    const settings = CONFIG.online.ui.prompt;
    this.settings = settings;
    this.x = (CONFIG.canvas.width - settings.width) / 2;
    const buttonsWidth = settings.buttonWidth * 2 + settings.buttonGap;
    const buttonX = (CONFIG.canvas.width - buttonsWidth) / 2;
    const buttonY = settings.y + settings.height - settings.padding - settings.buttonHeight;
    const common = { y: buttonY, width: settings.buttonWidth, height: settings.buttonHeight, label: '', fontSize: settings.buttonFontSize };
    this.acceptButton = new Button({ ...common, x: buttonX });
    this.declineButton = new Button({ ...common, x: buttonX + settings.buttonWidth + settings.buttonGap, style: CONFIG.online.ui.dangerStyle });
    this.busy = false;
  }

  current(online) {
    return online.signedIn ? online.social.incoming[0] ?? null : null;
  }

  contains(point) {
    const { y, width, height } = this.settings;
    return point.x >= this.x && point.x <= this.x + width && point.y >= y && point.y <= y + height;
  }

  update(input, online) {
    online.social.expire();
    const request = this.current(online);
    if (!request || this.busy) return null;
    const over = this.contains(input.mouse);
    let action = null;
    if (this.acceptButton.isClicked(input)) action = 'accept';
    else if (this.declineButton.isClicked(input)) action = 'decline';
    if (over) input.consume('Mouse0');
    return action ? { action, request } : null;
  }

  isHovered(mouse, online) {
    return this.current(online) !== null && (this.acceptButton.isHovered(mouse) || this.declineButton.isHovered(mouse));
  }

  covers(mouse, online) {
    return this.current(online) !== null && this.contains(mouse);
  }

  render(ctx, mouse, online, inSolo) {
    const request = this.current(online);
    if (!request) return;
    const { settings } = this;
    const { simple, social } = online;
    const { y, width, height, padding } = settings;
    ctx.save();
    ctx.globalAlpha = settings.backgroundOpacity;
    ctx.fillStyle = settings.background;
    ctx.beginPath();
    ctx.roundRect(this.x, y, width, height, 14);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = settings.outline;
    ctx.lineWidth = 3;
    ctx.stroke();
    const centerX = this.x + width / 2;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = settings.text;
    const key = request.kind === 'pvp' ? 'incomingPvp' : 'incomingBoss';
    TextFit.fillLine(ctx, OnlineText.pick(key, simple, { name: request.from.username }), centerX, y + padding + settings.textSize / 2, width - padding * 2, settings.textSize, { bold: true });
    ctx.fillStyle = settings.muted;
    const seconds = social.secondsLeft(request.expiresAt);
    const parts = [OnlineText.pick('incomingExpires', simple, { seconds })];
    if (inSolo) parts.push(OnlineText.pick('incomingSoloWarning', simple));
    TextFit.fillLine(ctx, parts.join(' · '), centerX, y + padding + settings.textSize + settings.timerSize, width - padding * 2, settings.timerSize);
    this.acceptButton.label = OnlineText.pick('acceptButton', simple);
    this.declineButton.label = OnlineText.pick('declineButton', simple);
    this.acceptButton.enabled = !this.busy;
    this.declineButton.enabled = !this.busy;
    this.acceptButton.render(ctx, mouse);
    this.declineButton.render(ctx, mouse);
    ctx.restore();
  }
}
