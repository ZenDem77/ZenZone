import { CombatState } from './CombatState.js';
import { CONFIG } from '../data/config.js';
import { PvpWorld } from '../world/PvpWorld.js';
import { TimeSystem } from '../systems/TimeSystem.js';
import { HitStopSystem } from '../systems/HitStopSystem.js';
import { TeammatePresenter } from '../systems/presenters/TeammatePresenter.js';
import { ProgressBar } from '../ui/ProgressBar.js';
import { Button } from '../ui/Button.js';
import { TextFit } from '../ui/TextFit.js';
import { StatSystem } from '../systems/StatSystem.js';
import { OnlineText } from '../systems/online/OnlineText.js';

export class PvpBattleState extends CombatState {
  constructor(game) {
    super(game, CONFIG.bossRoom);
    this.showsHelpButton = false;
    this.allowsCharacterScreen = false;
    this.blocksLeveling = true;
    this.ui = CONFIG.pvp.ui;
    this.coopUi = CONFIG.coop.ui;
    this.presentTime = new TimeSystem();
    this.presentStops = new HitStopSystem(this.presentTime);
    this.opponents = new TeammatePresenter(this);
    const { width } = CONFIG.canvas;
    const { bar } = this.ui;
    this.opponentBar = new ProgressBar(width / 2, bar.y, bar.width, bar.height, CONFIG.theme.bossBar);
    const danger = CONFIG.online.ui.dangerStyle;
    this.leaveButton = new Button({ ...this.coopUi.leaveButton, label: '', style: danger, fontSize: this.coopUi.buttonSize });
    const { resultButton } = this.coopUi;
    this.resultButton = new Button({ x: (width - resultButton.width) / 2, y: resultButton.y, width: resultButton.width, height: resultButton.height, label: '', fontSize: this.coopUi.buttonSize });
    this.banner = null;
    this.confirmUntil = 0;
    this.realTime = 0;
  }

  createWorld() {
    return new PvpWorld(this.game.time, CombatState.newSeed());
  }

  enter() {
    this.session = this.game.match;
    this.session.prediction.world.use(this.world);
    this.banner = null;
    this.confirmUntil = 0;
    this.presentTime.clear();
    this.applyRemote();
    this.resetCombat();
    const pvp = this.session.pvp;
    if (pvp?.phase === 'countdown') this.showBanner(OnlineText.pick('pvpRound', this.simple, { number: pvp.round }), null, Infinity);
  }

  get simple() {
    return this.game.online.simple;
  }

  get selfId() {
    return this.game.online.social.selfId;
  }

  get opponentId() {
    return this.session?.members.find((member) => member.userId !== this.selfId)?.userId ?? null;
  }

  nameOf(userId) {
    return this.session?.member(userId)?.username ?? '';
  }

  get result() {
    return this.session?.result ?? null;
  }

  get phase() {
    return this.session?.pvp?.phase ?? 'countdown';
  }

  applyRemote() {
    const lists = this.session?.lists;
    if (!lists?.player) return;
    const { world } = this;
    world.player = lists.player;
    world.players = lists.players;
    world.enemies = [];
    world.projectiles = lists.projectiles;
    world.drops.drops = [];
    world.slow = lists.slow;
  }

  allies() {
    return (this.world.players ?? []).filter((player) => player !== this.player);
  }

  get opponent() {
    return this.allies()[0] ?? null;
  }

  displayFrozen() {
    return this.presentTime.scale() <= 0;
  }

  presentRemote(events) {
    events.forEach(({ type, data }) => {
      if (TeammatePresenter.isPersonal(type, data) && data.player !== this.player) {
        this.opponents.handle(type, data);
        return;
      }
      this.presenter.handle(type, data);
      this.onWorldEvent(type, data);
      if (data?.player === this.player) this.presentStops.handle(type, data);
    });
  }

  onWorldEvent(type, data) {
    const { simple } = this;
    const { banner } = this.ui;
    if (type === 'pvpRound') this.showBanner(OnlineText.pick('pvpRound', simple, { number: data.number }), null, Infinity);
    if (type === 'pvpFight') {
      this.showBanner(OnlineText.pick('pvpFight', simple), null, banner.fightTime);
      this.sound('bossLock');
    }
    if (type === 'pvpRoundOver') this.showBanner(...this.roundOverText(data), banner.overTime);
    if (type === 'pvpEnded') this.sound(data.winnerId === this.selfId ? 'victory' : 'defeat');
  }

  roundOverText({ winnerId, reason }) {
    const { simple } = this;
    const name = this.nameOf(winnerId);
    if (reason === 'forfeit') return [OnlineText.pick('pvpForfeitRound', simple, { name: this.nameOf(winnerId === this.selfId ? this.opponentId : this.selfId) }), null];
    const main = winnerId ? OnlineText.pick('pvpRoundWon', simple, { name }) : OnlineText.pick('pvpRoundDraw', simple);
    return [main, reason === 'time' ? OnlineText.pick('pvpTimeUp', simple) : null];
  }

  showBanner(text, sub, duration) {
    this.banner = { text, sub, until: this.realTime + duration };
  }

  updateCinematic() {}

  update(dt) {
    const { input } = this.game;
    this.effects.updateGame(dt);
    this.deathEffects.updateGame(dt);
    if (this.updateControls(input)) return;
    this.skillCluster.notePresses(input, this.player);
    const frame = input.frame(this.camera.screenToWorld(input.mouse), this.pointerOverUi);
    if (this.player?.alive && !this.result && this.phase === 'fight') this.session.sendInput(frame, this.game.clock);
    this.reachIndicator.update(dt, this.player, this.playerClock);
    this.camera.follow(this.player, this.map, CONFIG.mapVisuals.cameraEdgeMargin);
  }

  updateControls(input) {
    const buttons = this.result ? [this.resultButton] : [this.leaveButton];
    this.pointerOverUi = buttons.some((button) => button.contains(input.mouse));
    if (this.pointerOverUi && input.wasPressed('Mouse0')) input.suppressHeld();
    this.game.setPointer(buttons.some((button) => button.isHovered(input.mouse)));
    if (this.result) return this.resultButton.isClicked(input) ? this.toLobby() : false;
    if (!this.leaveButton.isClicked(input)) return false;
    if (this.realTime < this.confirmUntil) return this.toLobby();
    this.confirmUntil = this.realTime + this.coopUi.confirmTime;
    return false;
  }

  toLobby() {
    this.game.leaveMatch();
    this.game.changeState(this.game.online.social.lobby ? 'Lobby' : 'Menu');
    return true;
  }

  updateRealtime(realDt) {
    this.realTime += realDt;
    this.presentTime.advance(realDt);
    this.allies().forEach((ally) => this.views.of(ally).updateRealtime(realDt, this.game.clock, this));
    const opponent = this.opponent;
    if (opponent) this.opponentBar.update(realDt);
    if (this.banner && this.realTime >= this.banner.until) this.banner = null;
    if (this.banner?.until === Infinity && this.phase !== 'countdown') this.banner = null;
    super.updateRealtime(realDt);
  }

  renderArea(ctx) {
    const { width, height, doorWidth, doorThickness } = CONFIG.bossRoom;
    const { theme } = CONFIG;
    ctx.fillStyle = theme.doorLocked;
    ctx.strokeStyle = theme.outline;
    ctx.lineWidth = 4;
    const x = (width - doorWidth) / 2;
    ctx.fillRect(x, height - doorThickness, doorWidth, doorThickness);
    ctx.strokeRect(x, height - doorThickness, doorWidth, doorThickness);
  }

  renderAllies(ctx, clock) {
    const opponent = this.opponent;
    if (opponent) {
      this.renderTelegraph(ctx, opponent, clock, true);
      this.views.render(ctx, opponent, clock);
      this.renderName(ctx, opponent);
    }
    if (this.player) this.renderTelegraph(ctx, this.player, this.playerClock, false);
  }

  renderTelegraph(ctx, player, clock, showCharge) {
    const settings = this.ui.telegraph;
    const gold = CONFIG.theme.telegraph.gold;
    const ring = player.radius + settings.ringGap;
    ctx.save();
    ctx.strokeStyle = gold;
    ctx.globalAlpha = settings.opacity;
    if (player.commit) {
      const { releasedAt, strikeAt } = player.commit;
      const progress = Math.min(1, Math.max(0, (clock - releasedAt) / Math.max(1e-6, strikeAt - releasedAt)));
      const angle = player.commit.aimAngle ?? player.aimAngle;
      const heavy = player.classDef.heavy;
      ctx.lineWidth = settings.lineWidth;
      ctx.beginPath();
      ctx.arc(player.x, player.y, ring + (1 - progress) * ring, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash(settings.dash);
      ctx.lineWidth = settings.aimWidth;
      ctx.beginPath();
      ctx.moveTo(player.x + Math.cos(angle) * ring, player.y + Math.sin(angle) * ring);
      ctx.lineTo(player.x + Math.cos(angle) * (ring + heavy.range), player.y + Math.sin(angle) * (ring + heavy.range));
      ctx.stroke();
    } else if (showCharge && player.heavy?.charging) {
      ctx.lineWidth = settings.chargeWidth;
      ctx.beginPath();
      ctx.arc(player.x, player.y, ring, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * player.heavy.fraction(clock));
      ctx.stroke();
    }
    ctx.restore();
  }

  renderName(ctx, player) {
    const ui = this.coopUi;
    const name = this.nameOf(this.opponentId);
    if (!name) return;
    ctx.save();
    ctx.font = `bold ${ui.nameSize}px ${CONFIG.theme.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.lineWidth = 3;
    ctx.strokeStyle = ui.nameOutline;
    ctx.fillStyle = ui.nameColor;
    const y = player.y - player.radius - ui.nameGap;
    ctx.strokeText(name, player.x, y);
    ctx.fillText(name, player.x, y);
    ctx.restore();
  }

  renderRunInfo() {}

  renderOverlay(ctx, clock) {
    const opponent = this.opponent;
    const { theme } = CONFIG;
    const { bar, pips, timer } = this.ui;
    const center = CONFIG.canvas.width / 2;
    if (opponent) {
      this.opponentBar.render(ctx, opponent.hp / opponent.maxHp, StatSystem.hpText(opponent));
      ctx.fillStyle = theme.text;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      const label = `${this.nameOf(this.opponentId)} · ${OnlineText.pick('pvpLevel', this.simple, { level: opponent.level })}`;
      TextFit.fillLine(ctx, label, center, bar.y - bar.labelGap, bar.width, bar.labelSize, { bold: true });
    }
    const pvp = this.session?.pvp;
    if (!pvp) return;
    this.renderPips(ctx, center - pips.gap * 2.5, this.session.winsOf(this.selfId));
    this.renderPips(ctx, center + pips.gap * 1.5, this.session.winsOf(this.opponentId));
    if (pvp.phase === 'fight') {
      const left = Math.max(0, Math.ceil(pvp.timeUpAt - clock));
      ctx.fillStyle = left <= timer.warnAt ? timer.warnColor : theme.text;
      ctx.font = `bold ${timer.size}px ${theme.font}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(left), center, timer.y);
    }
  }

  renderPips(ctx, startX, wins) {
    const { pips } = this.ui;
    for (let index = 0; index < CONFIG.pvp.roundsToWin; index++) {
      ctx.beginPath();
      ctx.arc(startX + index * pips.gap, pips.y, pips.radius, 0, Math.PI * 2);
      ctx.fillStyle = index < wins ? pips.filled : pips.empty;
      ctx.fill();
      ctx.strokeStyle = pips.outline;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  renderUnderPause(ctx) {
    const { mouse } = this.game.input;
    if (this.result) {
      this.renderResult(ctx, mouse);
      return;
    }
    this.renderBanner(ctx);
    this.leaveButton.label = OnlineText.pick(this.realTime < this.confirmUntil ? 'pvpLeaveConfirm' : 'pvpLeave', this.simple);
    this.leaveButton.render(ctx, mouse);
  }

  renderBanner(ctx) {
    if (!this.banner) return;
    const settings = this.ui.banner;
    const { theme } = CONFIG;
    const center = CONFIG.canvas.width / 2;
    const countdown = this.phase === 'countdown' ? Math.max(1, Math.ceil((this.session.pvp?.fightAt ?? 0) - this.game.clock)) : null;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 6;
    ctx.strokeStyle = settings.outline;
    ctx.fillStyle = settings.color;
    ctx.font = `bold ${settings.size}px ${theme.font}`;
    ctx.strokeText(this.banner.text, center, settings.y);
    ctx.fillText(this.banner.text, center, settings.y);
    const sub = this.banner.sub ?? (countdown !== null && this.banner.until === Infinity ? String(countdown) : null);
    if (sub) {
      ctx.font = `bold ${settings.subSize * (countdown !== null && !this.banner.sub ? 2 : 1)}px ${theme.font}`;
      ctx.strokeText(sub, center, settings.y + settings.size);
      ctx.fillText(sub, center, settings.y + settings.size);
    }
    ctx.restore();
  }

  renderResult(ctx, mouse) {
    const { winnerId, reason } = this.result;
    const settings = this.coopUi.result;
    const { simple } = this;
    const won = winnerId === this.selfId;
    const draw = winnerId === null;
    const x = (CONFIG.canvas.width - settings.width) / 2;
    ctx.fillStyle = settings.fill;
    ctx.beginPath();
    ctx.roundRect(x, settings.y, settings.width, settings.height, 14);
    ctx.fill();
    const center = CONFIG.canvas.width / 2;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = won ? settings.win : draw ? CONFIG.theme.textInverse : settings.fail;
    const title = OnlineText.pick(won ? 'pvpWinTitle' : draw ? 'pvpDrawTitle' : 'pvpLossTitle', simple);
    TextFit.fillLine(ctx, title, center, settings.y + 48, settings.width - 40, settings.titleSize, { bold: true });
    ctx.fillStyle = CONFIG.theme.textInverse;
    const mine = this.result.wins.find((entry) => entry.userId === this.selfId)?.wins ?? 0;
    const theirs = this.result.wins.find((entry) => entry.userId !== this.selfId)?.wins ?? 0;
    let text = OnlineText.pick('pvpScore', simple, { mine, theirs });
    if (reason === 'forfeit') text = OnlineText.pick(won ? 'pvpWinForfeit' : 'pvpLossForfeit', simple, { name: this.nameOf(this.opponentId) });
    if (!draw) text = `${text} ${OnlineText.pick('pvpRecorded', simple)}`;
    TextFit.fillBlock(ctx, text, center, settings.y + 96, settings.width - 48, 50, settings.textSize);
    this.resultButton.label = OnlineText.pick('pvpToLobby', simple);
    this.resultButton.render(ctx, mouse);
  }
}
