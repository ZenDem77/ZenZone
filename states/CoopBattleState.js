import { BossRoomState } from './BossRoomState.js';
import { CONFIG } from '../data/config.js';
import { COOP_BOSSES, COOP_BOSS_ORDER } from '../data/bosses.js';
import { TimeSystem } from '../systems/TimeSystem.js';
import { HitStopSystem } from '../systems/HitStopSystem.js';
import { TeammatePresenter } from '../systems/presenters/TeammatePresenter.js';
import { Button } from '../ui/Button.js';
import { TextFit } from '../ui/TextFit.js';
import { OnlineText } from '../systems/online/OnlineText.js';

export class CoopBattleState extends BossRoomState {
  constructor(game) {
    super(game);
    this.showsHelpButton = false;
    this.allowsCharacterScreen = false;
    this.ui = CONFIG.coop.ui;
    this.presentTime = new TimeSystem();
    this.presentStops = new HitStopSystem(this.presentTime);
    this.teammates = new TeammatePresenter(this);
    this.definition = COOP_BOSSES[COOP_BOSS_ORDER[0]];
    const { width } = CONFIG.canvas;
    const { buttonSize, downedButtons, spectateButtons, resultButton } = this.ui;
    const danger = CONFIG.online.ui.dangerStyle;
    const pairX = (index, size) => width / 2 + (index === 0 ? -size.gap / 2 - size.width : size.gap / 2);
    this.leaveButton = new Button({ ...this.ui.leaveButton, label: '', style: danger, fontSize: buttonSize });
    this.spectateButton = new Button({ x: pairX(0, downedButtons), y: downedButtons.y, width: downedButtons.width, height: downedButtons.height, label: '', fontSize: buttonSize });
    this.downedLeaveButton = new Button({ x: pairX(1, downedButtons), y: downedButtons.y, width: downedButtons.width, height: downedButtons.height, label: '', style: danger, fontSize: buttonSize });
    const bar = this.ui.spectateBar;
    const barLeft = (width - bar.width) / 2;
    this.nextButton = new Button({ x: barLeft + bar.width - spectateButtons.width * 2 - 18, y: spectateButtons.y, width: spectateButtons.width, height: spectateButtons.height, label: '', fontSize: buttonSize });
    this.watchLeaveButton = new Button({ x: barLeft + bar.width - spectateButtons.width - 8, y: spectateButtons.y, width: spectateButtons.width, height: spectateButtons.height, label: '', style: danger, fontSize: buttonSize });
    this.resultButton = new Button({ x: (width - resultButton.width) / 2, y: resultButton.y, width: resultButton.width, height: resultButton.height, label: '', fontSize: buttonSize });
    this.spectating = false;
    this.watchIndex = 0;
    this.confirmUntil = 0;
    this.realTime = 0;
  }

  enter() {
    this.session = this.game.match;
    this.session.prediction.world.use(this.world);
    this.definition = COOP_BOSSES[this.session.bossId] ?? COOP_BOSSES[COOP_BOSS_ORDER[0]];
    this.intro.settings = CoopBattleState.introSettings(this.definition, this.game.online.simple);
    this.spectating = false;
    this.watchIndex = 0;
    this.confirmUntil = 0;
    this.presentTime.clear();
    this.applyRemote();
    this.barFillStart = Infinity;
    this.focus.reset();
    this.resetCombat();
    this.sound('bossLock');
    this.intro.start(this.boss);
    if (this.session.snapshot.intro === null) this.intro.finish(true);
  }

  static introSettings(definition, simple) {
    const base = CONFIG.bossIntro;
    return {
      ...base,
      skip: { ...base.skip, showFrom: Infinity },
      nameCard: { ...base.nameCard, title: definition.name.toUpperCase(), subtitle: OnlineText.pick('coopIntroSubtitle', simple) },
    };
  }

  get downed() {
    return !this.player?.alive;
  }

  get result() {
    return this.session?.result ?? null;
  }

  applyRemote() {
    const lists = this.session?.lists;
    if (!lists?.player) return;
    const { world } = this;
    world.player = lists.player;
    world.players = lists.players;
    world.enemies = lists.enemies;
    world.projectiles = lists.projectiles;
    world.drops.drops = [];
    world.slow = lists.slow;
    this.applyRemoteWorld(this.session.snapshot.world, lists);
    this.syncIntro(this.session.snapshot.intro);
  }

  syncIntro(remaining) {
    if (!this.intro.playing || this.intro.skipAge !== null) return;
    const duration = this.intro.settings.duration;
    const serverTime = remaining === null ? duration : duration - remaining;
    if (serverTime - this.intro.time > CONFIG.coop.introSyncTolerance) this.intro.time = Math.min(serverTime, duration);
  }

  allies() {
    return (this.world.players ?? []).filter((player) => player !== this.player);
  }

  livingAllies() {
    return this.allies().filter((player) => player.alive);
  }

  displayFrozen() {
    return this.presentTime.scale() <= 0;
  }

  presentRemote(events) {
    events.forEach(({ type, data }) => {
      if (TeammatePresenter.isPersonal(type, data) && data.player !== this.player) {
        this.teammates.handle(type, data);
        return;
      }
      this.presenter.handle(type, data);
      this.onWorldEvent(type, data);
      if (data?.player === this.player) this.presentStops.handle(type, data);
    });
  }

  onWorldEvent(type, data) {
    super.onWorldEvent(type, data);
    if (type !== 'playerDowned' || data.player === this.player) return;
    const name = this.session.memberOf(data.player)?.username;
    if (name) this.notice.show(OnlineText.pick('coopPlayerDowned', this.game.online.simple, { name }));
  }

  updateCinematic() {}

  update(dt) {
    const { input } = this.game;
    this.effects.updateGame(dt);
    this.deathEffects.updateGame(dt);
    if (this.updateControls(input)) return;
    this.skillCluster.notePresses(input, this.player);
    const frame = input.frame(this.camera.screenToWorld(input.mouse), this.pointerOverUi);
    if (!this.downed && !this.result) this.session.sendInput(frame, this.game.clock);
    this.enemies.forEach((enemy) => this.views.of(enemy).track(this.map));
    this.reachIndicator.update(dt, this.player, this.playerClock);
    this.camera.follow(this.cameraTarget(), this.map, CONFIG.mapVisuals.cameraEdgeMargin);
  }

  updateControls(input) {
    const buttons = this.activeButtons();
    this.pointerOverUi = buttons.some((button) => button.contains(input.mouse));
    if (this.pointerOverUi && input.wasPressed('Mouse0')) input.suppressHeld();
    this.game.setPointer(buttons.some((button) => button.isHovered(input.mouse)));
    if (this.result) {
      if (this.resultButton.isClicked(input)) return this.toLobby();
      return false;
    }
    if (this.downed && !this.spectating) {
      if (this.spectateButton.isClicked(input)) this.spectating = true;
      if (this.downedLeaveButton.isClicked(input)) return this.toLobby();
      return false;
    }
    if (this.downed) {
      if (this.nextButton.isClicked(input)) this.watchIndex++;
      if (this.watchLeaveButton.isClicked(input) || input.wasPressed('Escape')) return this.toLobby();
      return false;
    }
    if (this.leaveButton.isClicked(input)) {
      if (this.realTime < this.confirmUntil) return this.toLobby();
      this.confirmUntil = this.realTime + this.ui.confirmTime;
    }
    return false;
  }

  activeButtons() {
    if (this.intro.playing) return [];
    if (this.result) return [this.resultButton];
    if (this.downed && !this.spectating) return [this.spectateButton, this.downedLeaveButton];
    if (this.downed) return this.livingAllies().length > 1 ? [this.nextButton, this.watchLeaveButton] : [this.watchLeaveButton];
    return [this.leaveButton];
  }

  toLobby() {
    this.game.leaveMatch();
    this.game.changeState(this.game.online.social.lobby ? 'Lobby' : 'Menu');
    return true;
  }

  watched() {
    const living = this.livingAllies();
    if (!living.length) return null;
    return living[this.watchIndex % living.length];
  }

  cameraTarget() {
    if (!this.downed || !this.spectating) return this.player;
    return this.watched() ?? this.player;
  }

  updateRealtime(realDt) {
    this.realTime += realDt;
    this.presentTime.advance(realDt);
    this.allies().forEach((ally) => this.views.of(ally).updateRealtime(realDt, this.game.clock, this));
    super.updateRealtime(realDt);
  }

  focusScale() {
    return 1;
  }

  renderAllies(ctx, clock) {
    const { ui } = this;
    this.allies().forEach((ally) => {
      ctx.save();
      if (!ally.alive) ctx.globalAlpha = ui.downedAlpha;
      this.views.render(ctx, ally, clock);
      ctx.restore();
    });
    [this.player, ...this.allies()].forEach((player) => this.renderName(ctx, player));
    this.renderTargetMarker(ctx);
  }

  renderName(ctx, player) {
    if (!player || player === this.player) return;
    const member = this.session.memberOf(player);
    if (!member) return;
    const { ui } = this;
    ctx.save();
    ctx.globalAlpha = player.alive ? 1 : ui.downedAlpha;
    ctx.font = `bold ${ui.nameSize}px ${CONFIG.theme.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.lineWidth = 3;
    ctx.strokeStyle = ui.nameOutline;
    ctx.fillStyle = ui.nameColor;
    const y = player.y - player.radius - ui.nameGap;
    ctx.strokeText(member.username, player.x, y);
    ctx.fillText(member.username, player.x, y);
    ctx.restore();
  }

  renderTargetMarker(ctx) {
    const target = this.session.target;
    if (!target?.alive || !this.boss?.alive || this.intro.playing) return;
    const { marker } = this.ui;
    const bob = Math.sin(this.realTime * marker.bobSpeed) * marker.bob;
    const tipY = target.y - target.radius - marker.gap + bob;
    ctx.save();
    ctx.fillStyle = marker.color;
    ctx.strokeStyle = marker.outline;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(target.x, tipY);
    ctx.lineTo(target.x - marker.size, tipY - marker.size * 1.4);
    ctx.lineTo(target.x + marker.size, tipY - marker.size * 1.4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  bossLabel() {
    return this.definition.name.toUpperCase();
  }

  renderRunInfo(ctx) {
    const { theme } = CONFIG;
    const text = OnlineText.pick('coopPlayers', this.game.online.simple, { boss: this.definition.name, count: (this.world.players ?? []).length });
    ctx.fillStyle = theme.text;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    TextFit.fillLine(ctx, text, 16, 16, 360, 15, { bold: true });
  }

  renderUnderPause(ctx) {
    super.renderUnderPause(ctx);
    if (this.intro.playing) return;
    const { mouse } = this.game.input;
    const { simple } = this.game.online;
    if (this.result) this.renderResult(ctx, mouse, simple);
    else if (this.downed && !this.spectating) this.renderDowned(ctx, mouse, simple);
    else if (this.downed) this.renderSpectate(ctx, mouse, simple);
    else {
      this.leaveButton.label = OnlineText.pick(this.realTime < this.confirmUntil ? 'coopLeaveConfirm' : 'coopLeave', simple);
      this.leaveButton.render(ctx, mouse);
    }
  }

  renderPanel(ctx, y, width, height, fill) {
    const x = (CONFIG.canvas.width - width) / 2;
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, 14);
    ctx.fill();
    return x;
  }

  renderDowned(ctx, mouse, simple) {
    const panel = this.ui.downedPanel;
    this.renderPanel(ctx, panel.y, panel.width, panel.height, panel.fill);
    this.renderTitle(ctx, OnlineText.pick('coopDownedTitle', simple), OnlineText.pick('coopDownedText', simple), panel, CONFIG.theme.textInverse);
    this.spectateButton.label = OnlineText.pick('coopSpectate', simple);
    this.spectateButton.enabled = this.livingAllies().length > 0;
    this.downedLeaveButton.label = OnlineText.pick('coopToLobby', simple);
    this.spectateButton.render(ctx, mouse);
    this.downedLeaveButton.render(ctx, mouse);
  }

  renderSpectate(ctx, mouse, simple) {
    const bar = this.ui.spectateBar;
    const x = this.renderPanel(ctx, bar.y, bar.width, bar.height, this.ui.downedPanel.fill);
    const watched = this.watched();
    const name = watched ? this.session.memberOf(watched)?.username ?? '' : '';
    ctx.fillStyle = CONFIG.theme.textInverse;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    TextFit.fillLine(ctx, OnlineText.pick('coopWatching', simple, { name }), x + 16, bar.y + bar.height / 2, bar.width * 0.4, bar.textSize, { bold: true });
    this.nextButton.label = OnlineText.pick('coopNextPlayer', simple);
    this.watchLeaveButton.label = OnlineText.pick('coopToLobby', simple);
    if (this.livingAllies().length > 1) this.nextButton.render(ctx, mouse);
    this.watchLeaveButton.render(ctx, mouse);
  }

  renderResult(ctx, mouse, simple) {
    const settings = this.ui.result;
    const win = this.result === 'win';
    this.renderPanel(ctx, settings.y, settings.width, settings.height, settings.fill);
    const text = OnlineText.pick(win ? 'coopWinText' : 'coopFailText', simple, { boss: this.definition.name });
    this.renderTitle(ctx, OnlineText.pick(win ? 'coopWinTitle' : 'coopFailTitle', simple), text, settings, win ? settings.win : settings.fail);
    this.resultButton.label = OnlineText.pick('coopToLobby', simple);
    this.resultButton.render(ctx, mouse);
  }

  renderTitle(ctx, title, text, panel, color) {
    const center = CONFIG.canvas.width / 2;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    TextFit.fillLine(ctx, title, center, panel.y + 48, panel.width - 40, panel.titleSize, { bold: true });
    ctx.fillStyle = CONFIG.theme.textInverse;
    TextFit.fillBlock(ctx, text, center, panel.y + 86, panel.width - 48, 50, panel.textSize);
  }
}
