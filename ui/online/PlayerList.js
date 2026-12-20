import { CONFIG } from '../../data/config.js';
import { Button } from '../Button.js';
import { TextFit } from '../TextFit.js';
import { OnlineText } from '../../systems/online/OnlineText.js';

const PRESENCE = { offline: 'presenceOffline', online: 'presenceOnline', solo: 'presenceSolo', lobby: 'presenceLobby', match: 'presenceMatch' };

export class PlayerList {
  constructor() {
    this.settings = CONFIG.online.ui.players;
    this.scroll = 0;
    this.rows = [];
  }

  contains(point) {
    const { x, y, width, height } = this.settings;
    return point.x >= x && point.x <= x + width && point.y >= y && point.y <= y + height;
  }

  get bodyTop() {
    return this.settings.y + this.settings.headerHeight;
  }

  get bodyHeight() {
    return this.settings.height - this.settings.headerHeight;
  }

  layout(social) {
    const { x, width, rowHeight, padding, buttonWidth, buttonHeight, buttonGap, buttonFontSize, challengeStyle } = this.settings;
    const players = social.others;
    const maxScroll = Math.max(0, players.length * rowHeight - this.bodyHeight);
    this.scroll = Math.min(Math.max(0, this.scroll), maxScroll);
    const right = x + width - padding;
    this.rows = players.map((player, index) => {
      const top = this.bodyTop + index * rowHeight - this.scroll;
      const buttonY = top + (rowHeight - buttonHeight) / 2;
      const invite = new Button({ x: right - buttonWidth * 2 - buttonGap, y: buttonY, width: buttonWidth, height: buttonHeight, label: '', fontSize: buttonFontSize, enabled: social.canInvite(player) });
      const challenge = new Button({ x: right - buttonWidth, y: buttonY, width: buttonWidth, height: buttonHeight, label: '', fontSize: buttonFontSize, style: challengeStyle, enabled: social.canChallenge(player) });
      return { player, top, invite, challenge, pending: social.pending(player.userId) };
    });
  }

  visible(row) {
    return row.top + this.settings.rowHeight > this.bodyTop && row.top < this.bodyTop + this.bodyHeight;
  }

  update(input, social, { allowChallenge = true } = {}) {
    if (this.contains(input.mouse)) this.scroll += input.takeWheel() * this.settings.scrollStep;
    this.layout(social);
    const insideBody = input.mouse.y >= this.bodyTop && input.mouse.y <= this.bodyTop + this.bodyHeight;
    if (!insideBody) return null;
    for (const row of this.rows.filter((entry) => this.visible(entry) && !entry.pending)) {
      if (row.invite.isClicked(input)) return { action: 'invite', userId: row.player.userId };
      if (allowChallenge && row.challenge.isClicked(input)) return { action: 'challenge', userId: row.player.userId };
    }
    return null;
  }

  isHovered(mouse, { allowChallenge = true } = {}) {
    return this.rows.some((row) => this.visible(row) && !row.pending && (row.invite.isHovered(mouse) || (allowChallenge && row.challenge.isHovered(mouse))));
  }

  render(ctx, mouse, online, { allowChallenge = true } = {}) {
    const { social, simple } = online;
    const settings = this.settings;
    const { x, y, width, height, headerHeight, padding, titleSize, rowHeight } = settings;
    const { theme } = CONFIG;
    this.layout(social);
    ctx.save();
    ctx.fillStyle = theme.panel;
    ctx.strokeStyle = theme.outline;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = theme.text;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = TextFit.font(titleSize, { bold: true });
    ctx.fillText(OnlineText.pick('playersTitle', simple), x + padding, y + headerHeight / 2 + 2);
    ctx.strokeStyle = settings.divider;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + padding, y + headerHeight);
    ctx.lineTo(x + width - padding, y + headerHeight);
    ctx.stroke();

    if (this.rows.length === 0) {
      ctx.fillStyle = theme.textMuted;
      ctx.font = TextFit.font(settings.statusSize);
      ctx.textAlign = 'center';
      const key = online.server.connected ? 'playersEmpty' : 'playersOffline';
      TextFit.fillLine(ctx, OnlineText.pick(key, simple), x + width / 2, this.bodyTop + rowHeight / 2, width - padding * 2, settings.statusSize);
      ctx.restore();
      return;
    }
    ctx.beginPath();
    ctx.rect(x, this.bodyTop, width, this.bodyHeight - 4);
    ctx.clip();
    this.rows.filter((row) => this.visible(row)).forEach((row) => this.renderRow(ctx, mouse, row, online, allowChallenge));
    ctx.restore();
  }

  renderRow(ctx, mouse, row, online, allowChallenge) {
    const settings = this.settings;
    const { x, width, padding, rowHeight, nameSize, statusSize, dotRadius, dotGap, buttonWidth, buttonGap } = settings;
    const { theme } = CONFIG;
    const { player, top } = row;
    const { simple, social } = online;
    const textWidth = width - padding * 3 - buttonWidth * 2 - buttonGap;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = player.status === 'offline' ? theme.textMuted : theme.text;
    TextFit.fillLine(ctx, player.username, x + padding, top + rowHeight * 0.34, textWidth, nameSize, { bold: true });
    ctx.fillStyle = settings.statusColors[player.status] ?? settings.statusColors.offline;
    ctx.beginPath();
    ctx.arc(x + padding + dotRadius, top + rowHeight * 0.7, dotRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = theme.textMuted;
    const status = OnlineText.pick(PRESENCE[player.status] ?? 'presenceOffline', simple);
    const record = OnlineText.pick('pvpRecord', simple, { wins: player.wins, losses: player.losses });
    TextFit.fillLine(ctx, `${status} · ${record}`, x + padding + dotRadius * 2 + dotGap, top + rowHeight * 0.7, textWidth - dotRadius * 2 - dotGap, statusSize);

    if (row.pending) {
      const seconds = social.secondsLeft(row.pending.expiresAt);
      const text = seconds === null ? OnlineText.pick('requestPending', simple) : OnlineText.pick('requestSent', simple, { seconds });
      ctx.textAlign = 'right';
      ctx.fillStyle = theme.textMuted;
      TextFit.fillLine(ctx, text, x + width - padding, top + rowHeight / 2, buttonWidth * 2 + buttonGap, statusSize, { bold: true });
    } else {
      row.invite.label = OnlineText.pick('inviteButton', simple);
      row.challenge.label = OnlineText.pick('challengeButton', simple);
      row.invite.render(ctx, mouse);
      if (allowChallenge) row.challenge.render(ctx, mouse);
    }
    ctx.strokeStyle = settings.divider;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + padding, top + rowHeight);
    ctx.lineTo(x + width - padding, top + rowHeight);
    ctx.stroke();
  }
}
