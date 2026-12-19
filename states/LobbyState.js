import { State } from './State.js';
import { CONFIG } from '../data/config.js';
import { COOP_BOSSES, COOP_BOSS_ORDER } from '../data/bosses.js';
import { getClass } from '../data/classes.js';
import { Button } from '../ui/Button.js';
import { TextFit } from '../ui/TextFit.js';
import { PlayerList } from '../ui/online/PlayerList.js';
import { PvpSelect } from '../ui/online/PvpSelect.js';
import { AccountIndicator } from '../ui/online/AccountIndicator.js';
import { OnlineText } from '../systems/online/OnlineText.js';

export class LobbyState extends State {
  constructor(game) {
    super(game);
    const settings = CONFIG.online.ui.lobby;
    const setup = settings.setup;
    this.settings = settings;
    this.leaveButton = new Button({ ...settings.leaveButton, label: '', style: CONFIG.online.ui.dangerStyle });
    this.readyButton = new Button({ ...setup.readyButton, label: '', fontSize: setup.buttonSize });
    this.startButton = new Button({ ...setup.startButton, label: '', fontSize: setup.buttonSize });
    this.prevBoss = new Button({ x: settings.listX, y: setup.bossY, width: setup.arrowWidth, height: setup.bossHeight, label: '<', fontSize: setup.buttonSize });
    this.nextBoss = new Button({ x: settings.listX + settings.listWidth - setup.arrowWidth, y: setup.bossY, width: setup.arrowWidth, height: setup.bossHeight, label: '>', fontSize: setup.buttonSize });
    const slotWidth = (settings.listWidth - setup.slotGap * (CONFIG.save.slotCount - 1)) / CONFIG.save.slotCount;
    this.slotButtons = Array.from({ length: CONFIG.save.slotCount }, (_, index) => new Button({
      x: settings.listX + index * (slotWidth + setup.slotGap),
      y: setup.slotY,
      width: slotWidth,
      height: setup.slotHeight,
      label: '',
      fontSize: setup.slotSize,
    }));
    this.playerList = new PlayerList();
    this.pvpSelect = new PvpSelect();
    this.accountIndicator = new AccountIndicator();
    this.busy = false;
  }

  enter() {
    this.busy = false;
    this.game.leaveSolo();
    if (!this.game.online.characters) this.game.online.loadCharacters();
  }

  get social() {
    return this.game.online.social;
  }

  get lobby() {
    return this.social.lobby;
  }

  get isBoss() {
    return this.lobby?.kind === 'boss';
  }

  get running() {
    return Boolean(this.lobby?.match);
  }

  get showsList() {
    return this.isBoss && this.social.isHost && !this.running;
  }

  get self() {
    return this.lobby?.members.find((member) => member.userId === this.social.selfId) ?? null;
  }

  update() {
    const { input, online } = this.game;
    if (!online.signedIn || !this.lobby) {
      this.game.changeState('Menu');
      return;
    }
    if (this.joinMatch()) return;
    if (this.showsList) {
      const picked = this.playerList.update(input, this.social, { allowChallenge: false });
      if (picked?.action === 'invite') this.social.invite(picked.userId);
    }
    if (this.isBoss && !this.running && !this.busy) this.updateSetup(input);
    if (this.isPvp) this.updatePvp(input);
    if (!this.busy && !this.running && (this.leaveButton.isClicked(input) || input.wasPressed('Escape'))) this.act(() => this.social.leaveLobby());
    this.game.setPointer(this.hovering(input.mouse));
  }

  joinMatch() {
    const match = this.lobby.match;
    if (!match?.roomId || !match.active.includes(this.social.selfId) || this.game.match || this.game.leftMatchRoom === match.roomId) return false;
    this.game.startMatch(this.lobby.kind, match.roomId);
    return true;
  }

  get isPvp() {
    return this.lobby?.kind === 'pvp';
  }

  pvpData() {
    return {
      lobby: this.lobby,
      selfId: this.social.selfId,
      characters: this.game.online.characters,
      open: !this.running && !this.busy,
      simple: this.game.online.simple,
      startsIn: this.social.startsIn(),
    };
  }

  updatePvp(input) {
    const action = this.pvpSelect.update(input, this.pvpData());
    if (!action) return;
    const requests = {
      mode: () => this.social.ask('setMode', { mode: action.mode }),
      slot: () => this.social.ask('pickSlot', { slot: action.slot }),
      fighter: () => this.social.ask('pickFighter', { classId: action.classId, level: action.level }),
      ready: () => this.social.ask('setReady', { ready: action.ready }),
    };
    this.act(requests[action.type]);
  }

  updateSetup(input) {
    const { lobby } = this;
    if (this.social.isHost && COOP_BOSS_ORDER.length > 1) {
      const index = Math.max(0, COOP_BOSS_ORDER.indexOf(lobby.bossId));
      const step = this.prevBoss.isClicked(input) ? -1 : this.nextBoss.isClicked(input) ? 1 : 0;
      if (step) {
        const bossId = COOP_BOSS_ORDER[(index + step + COOP_BOSS_ORDER.length) % COOP_BOSS_ORDER.length];
        this.act(() => this.social.ask('setBoss', { bossId }));
        return;
      }
    }
    const slot = this.slotButtons.findIndex((button) => button.isClicked(input));
    if (slot >= 0 && this.character(slot + 1)) {
      this.act(() => this.social.ask('pickSlot', { slot: slot + 1 }));
      return;
    }
    if (this.readyButton.isClicked(input)) {
      this.act(() => this.social.ask('setReady', { ready: !this.self?.ready }));
      return;
    }
    if (this.social.isHost && this.startButton.isClicked(input)) this.act(() => this.social.ask('startRun'));
  }

  async act(task) {
    this.busy = true;
    try {
      await task();
    } finally {
      this.busy = false;
    }
  }

  hovering(mouse) {
    if (this.isPvp) {
      const data = this.pvpData();
      return this.leaveButton.isHovered(mouse) || this.pvpSelect.isHovered(mouse, data.lobby, data.selfId, data.open);
    }
    const setup = this.isBoss && !this.running;
    const buttons = [this.leaveButton, ...(setup ? [this.readyButton, ...this.slotButtons] : [])];
    if (setup && this.social.isHost) buttons.push(this.startButton, this.prevBoss, this.nextBoss);
    return buttons.some((button) => button.isHovered(mouse)) || (this.showsList && this.playerList.isHovered(mouse, { allowChallenge: false }));
  }

  character(slot) {
    return this.game.online.characters?.find((entry) => entry.slot === slot) ?? null;
  }

  static className(classId) {
    return getClass(classId)?.name ?? classId;
  }

  bossOf(lobby) {
    return COOP_BOSSES[lobby.bossId] ?? COOP_BOSSES[COOP_BOSS_ORDER[0]];
  }

  render(ctx) {
    const { lobby } = this;
    if (!lobby) return;
    const { mouse } = this.game.input;
    const { online } = this.game;
    const { simple } = online;
    const settings = this.settings;
    const { theme } = CONFIG;
    const titleKey = lobby.kind === 'pvp' ? 'lobbyPvpTitle' : 'lobbyBossTitle';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = theme.text;
    TextFit.fillLine(ctx, OnlineText.pick(titleKey, simple), settings.listX, settings.titleY, settings.listWidth, settings.titleSize, { bold: true });
    if (this.isPvp) {
      this.renderPvp(ctx, mouse, simple);
      return;
    }
    ctx.fillStyle = theme.textMuted;
    const count = OnlineText.pick('lobbyCount', simple, { count: lobby.members.length, capacity: lobby.capacity });
    TextFit.fillLine(ctx, count, settings.listX, settings.subtitleY, settings.listWidth, settings.subtitleSize);

    const rows = [
      ...lobby.members.map((member) => ({ name: member.username, tags: this.tags(member, lobby, simple), invited: false, ready: member.ready })),
      ...lobby.invited.map((entry) => ({ name: entry.username, tags: [OnlineText.pick('lobbyInvited', simple)], invited: true, ready: false })),
    ];
    rows.forEach((row, index) => this.renderRow(ctx, row, settings.listY + index * settings.rowHeight));

    if (this.isBoss) this.renderSetup(ctx, lobby, mouse, simple);
    this.renderInfo(ctx, lobby, simple);

    this.leaveButton.label = OnlineText.pick('leaveLobbyButton', simple);
    this.leaveButton.enabled = !this.busy && !this.running;
    this.leaveButton.render(ctx, mouse);
    if (this.showsList) this.playerList.render(ctx, mouse, online, { allowChallenge: false });
    else this.accountIndicator.render(ctx, mouse, online, simple);
  }

  renderSetup(ctx, lobby, mouse, simple) {
    const settings = this.settings;
    const setup = settings.setup;
    const { theme } = CONFIG;
    const host = this.social.isHost;
    const open = !this.running && !this.busy;
    const boss = this.bossOf(lobby);
    const arrows = host && COOP_BOSS_ORDER.length > 1;
    const inset = arrows ? setup.arrowWidth + 8 : 0;
    ctx.fillStyle = theme.panel;
    ctx.strokeStyle = theme.outline;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(settings.listX + inset, setup.bossY, settings.listWidth - inset * 2, setup.bossHeight, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = theme.text;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const label = OnlineText.pick('lobbyBoss', simple, { name: boss.name, level: boss.level });
    TextFit.fillLine(ctx, label, settings.listX + settings.listWidth / 2, setup.bossY + setup.bossHeight / 2, settings.listWidth - inset * 2 - 20, setup.bossSize, { bold: true });
    if (arrows) {
      this.prevBoss.enabled = open;
      this.nextBoss.enabled = open;
      this.prevBoss.render(ctx, mouse);
      this.nextBoss.render(ctx, mouse);
    }

    const picked = this.self?.pick?.slot ?? null;
    const loading = !this.game.online.characters;
    this.slotButtons.forEach((button, index) => {
      const slot = index + 1;
      const entry = this.character(slot);
      button.label = loading
        ? OnlineText.pick('lobbySlotsLoading', simple)
        : entry
          ? OnlineText.pick('lobbySlot', simple, { slot, className: LobbyState.className(entry.classId), level: entry.level })
          : OnlineText.pick('lobbySlotEmpty', simple, { slot });
      button.enabled = open && Boolean(entry);
      button.render(ctx, mouse);
      if (picked !== slot) return;
      ctx.strokeStyle = setup.pickedOutline;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(button.x - 4, button.y - 4, button.width + 8, button.height + 8, 10);
      ctx.stroke();
    });

    this.readyButton.label = OnlineText.pick(this.self?.ready ? 'unreadyButton' : 'readyButton', simple);
    this.readyButton.enabled = open && picked !== null;
    this.readyButton.render(ctx, mouse);
    if (!host) return;
    this.startButton.label = OnlineText.pick('startRunButton', simple);
    this.startButton.enabled = open && lobby.members.every((member) => member.ready);
    this.startButton.render(ctx, mouse);
  }

  renderPvp(ctx, mouse, simple) {
    const settings = this.settings;
    const data = this.pvpData();
    const { lobby } = data;
    this.pvpSelect.render(ctx, mouse, data);
    const host = lobby.hostId === data.selfId;
    let info;
    if (lobby.match) info = OnlineText.pick('pvpRunGoing', simple);
    else {
      const modeHint = OnlineText.pick(lobby.mode === 'save' ? 'pvpSaveHint' : 'pvpStandardHint', simple);
      info = host ? modeHint : `${OnlineText.pick('pvpModeHint', simple)} ${modeHint}`;
    }
    const ready = settings.pvp.readyButton;
    const x = ready.x + ready.width + 20;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = CONFIG.theme.textMuted;
    TextFit.fillBlock(ctx, info, x, ready.y + 4, CONFIG.canvas.width - x - 80, ready.height, settings.infoSize);
    this.leaveButton.label = OnlineText.pick('leaveLobbyButton', simple);
    this.leaveButton.enabled = !this.busy && !this.running;
    this.leaveButton.render(ctx, mouse);
  }

  renderInfo(ctx, lobby, simple) {
    const settings = this.settings;
    const infoY = this.isBoss ? settings.setup.infoY : settings.infoY;
    let info;
    if (lobby.match && !lobby.match.roomId) info = OnlineText.pick('lobbyStarting', simple);
    else if (lobby.match) info = OnlineText.pick('lobbyRunGoing', simple);
    else info = this.showsList ? `${OnlineText.pick('lobbyHostHint', simple)} ${OnlineText.pick('lobbyWaiting', simple)}` : OnlineText.pick('lobbyWaiting', simple);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = CONFIG.theme.textMuted;
    TextFit.fillBlock(ctx, info, settings.listX, infoY, settings.listWidth, settings.leaveButton.y - infoY - 10, settings.infoSize);
  }

  tags(member, lobby, simple) {
    const tags = [];
    if (member.userId === lobby.hostId) tags.push(OnlineText.pick('lobbyHost', simple));
    if (member.userId === this.social.selfId) tags.push(OnlineText.pick('lobbyYou', simple));
    if (lobby.kind !== 'boss') return tags;
    tags.push(member.pick ? OnlineText.pick('lobbyPick', simple, { className: LobbyState.className(member.pick.classId), level: member.pick.level }) : OnlineText.pick('lobbyNoPick', simple));
    tags.push(OnlineText.pick(member.ready ? 'lobbyReady' : 'lobbyNotReady', simple));
    return tags;
  }

  renderRow(ctx, row, top) {
    const settings = this.settings;
    const { theme } = CONFIG;
    ctx.fillStyle = row.invited ? theme.panelHover : theme.panel;
    ctx.strokeStyle = row.ready ? settings.setup.readyColor : theme.outline;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(settings.listX, top, settings.listWidth, settings.rowHeight - 8, 10);
    ctx.fill();
    ctx.stroke();
    const centerY = top + (settings.rowHeight - 8) / 2;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = row.invited ? theme.textMuted : theme.text;
    TextFit.fillLine(ctx, row.name, settings.listX + 16, centerY, settings.listWidth * 0.38, settings.nameSize, { bold: true });
    ctx.textAlign = 'right';
    ctx.fillStyle = theme.textMuted;
    TextFit.fillLine(ctx, row.tags.join(' · '), settings.listX + settings.listWidth - 16, centerY, settings.listWidth * 0.58, settings.tagSize, { bold: true });
  }
}
