import { CONFIG } from './data/config.js';
import { InputSystem } from './systems/InputSystem.js';
import { TimeSystem } from './systems/TimeSystem.js';
import { MenuState } from './states/MenuState.js';
import { ClassSelectState } from './states/ClassSelectState.js';
import { MapState } from './states/MapState.js';
import { BossRoomState } from './states/BossRoomState.js';
import { EndState } from './states/EndState.js';
import { SlotSelectState } from './states/SlotSelectState.js';
import { TutorialState } from './states/TutorialState.js';
import { TutorialHubState } from './states/TutorialHubState.js';
import { TutorialProgress } from './tutorial/TutorialProgress.js';
import { Run } from './world/Run.js';
import { DeviceStorage } from './systems/DeviceStorage.js';
import { StatSystem } from './systems/StatSystem.js';
import { AudioSystem } from './systems/AudioSystem.js';
import { AccountState } from './states/AccountState.js';
import { UsernameState } from './states/UsernameState.js';
import { AccountManageState } from './states/AccountManageState.js';
import { TabHandoffState } from './states/TabHandoffState.js';
import { ServerNoticeState } from './states/ServerNoticeState.js';
import { LobbyState } from './states/LobbyState.js';
import { RequestPrompt } from './ui/online/RequestPrompt.js';
import { NoticeBanner } from './ui/NoticeBanner.js';
import { OnlineSession } from './systems/online/OnlineSession.js';
import { TextInputOverlay } from './ui/online/TextInputOverlay.js';
import { ViewRegistry } from './views/ViewRegistry.js';
import { SoloSession } from './systems/online/SoloSession.js';
import { CoopSession } from './systems/online/CoopSession.js';
import { CoopBattleState } from './states/CoopBattleState.js';
import { PvpSession } from './systems/online/PvpSession.js';
import { PvpBattleState } from './states/PvpBattleState.js';

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.canvas.width = CONFIG.canvas.width;
    this.canvas.height = CONFIG.canvas.height;

    this.step = 1 / CONFIG.loop.updatesPerSecond;
    this.clock = 0;
    this.accumulator = 0;
    this.lastFrameTime = 0;
    this.running = false;

    this.updatesThisSecond = 0;
    this.measuredUps = 0;
    this.upsWindowStart = 0;

    this.input = new InputSystem(canvas, () => this.clock);
    this.time = new TimeSystem();
    this.views = new ViewRegistry();
    this.run = null;
    this.solo = null;
    this.match = null;
    this.matchJoining = false;
    this.leftMatchRoom = null;
    if (CONFIG.statDebug) StatSystem.printDebug();
    this.audio = new AudioSystem(DeviceStorage.loadSettings());
    this.tutorialProgress = new TutorialProgress();
    this.suspended = null;
    this.textInputs = new TextInputOverlay(canvas);
    this.online = new OnlineSession(this);
    this.states = {
      Menu: new MenuState(this),
      ClassSelect: new ClassSelectState(this),
      SlotSelect: new SlotSelectState(this),
      Map: new MapState(this),
      BossRoom: new BossRoomState(this),
      End: new EndState(this),
      Tutorial: new TutorialState(this),
      TutorialHub: new TutorialHubState(this),
      Account: new AccountState(this),
      Username: new UsernameState(this),
      AccountManage: new AccountManageState(this),
      TabHandoff: new TabHandoffState(this),
      ServerNotice: new ServerNoticeState(this),
      Lobby: new LobbyState(this),
      CoopBattle: new CoopBattleState(this),
      PvpBattle: new PvpBattleState(this),
    };
    this.requestPrompt = new RequestPrompt();
    this.socialBanner = new NoticeBanner(CONFIG.online.ui.socialBanner);
    this.currentState = null;
    this.currentStateName = '';

    this.resize();
    window.addEventListener('resize', () => this.resize());
    window.addEventListener('pointerdown', () => this.audio.unlock());
    window.addEventListener('keydown', () => this.audio.unlock());
  }

  start() {
    this.changeState('Menu');
    this.running = true;
    this.lastFrameTime = performance.now() / 1000;
    this.upsWindowStart = this.lastFrameTime;
    requestAnimationFrame((time) => this.frame(time));
    this.online.init();
  }

  changeState(name, params = {}) {
    const next = this.states[name];
    if (!next) throw new Error(`Unknown state: ${name}`);
    this.currentState?.exit();
    this.time.clear();
    this.setPointer(false);
    this.currentState = next;
    this.currentStateName = name;
    this.currentState.enter(params);
    this.input.suppressHeld();
  }

  async startRun(classId, slot) {
    const reply = await this.online.createCharacter(slot, classId);
    if (!reply.ok) return reply;
    return this.continueRun(slot);
  }

  async continueRun(slot) {
    try {
      await this.startSolo(slot);
      return { ok: true };
    } catch {
      return { ok: false, error: 'serverUnavailable' };
    }
  }

  startTutorial() {
    this.changeState('TutorialHub', { returnTo: 'menu' });
  }

  startLessonFromRun(params) {
    this.suspended = { state: this.currentState, name: this.currentStateName };
    this.changeState('Tutorial', { ...params, returnTo: 'run' });
  }

  resumeSuspendedRun() {
    const { suspended } = this;
    if (!suspended) {
      this.changeState('Menu');
      return;
    }
    this.suspended = null;
    this.currentState?.exit();
    this.time.clear();
    this.setPointer(false);
    this.currentState = suspended.state;
    this.currentStateName = suspended.name;
    this.currentState.reopenHub?.();
    this.input.suppressHeld();
  }

  async startSolo(slot) {
    const session = await SoloSession.join(this.online.server, slot);
    this.solo = session;
    this.run = new Run(session.player.classDef.id, slot);
    this.syncRun(session.snapshot.run);
    this.bindSolo(session);
    this.enterSoloArea(session.snapshot);
  }

  bindSolo(session) {
    this.solo = session;
    session.on('area', (snapshot) => this.enterSoloArea(snapshot));
    session.on('events', (events) => this.currentState.presentRemote?.(events));
    session.on('closed', (code) => this.onSoloClosed(session, code));
  }

  syncRun(run) {
    this.run.difficulty = run.difficulty;
    this.run.playtime = run.playtime;
    this.run.bossesDefeated = [...run.bossesDefeated];
  }

  syncSolo() {
    const clock = this.solo.advance();
    if (!this.solo) return;
    if (clock !== null) this.clock = clock;
    if (this.solo.snapshot) this.syncRun(this.solo.snapshot.run);
    this.currentState.applyRemote?.();
  }

  enterSoloArea(snapshot) {
    if (snapshot.area === 'map') this.changeState('Map', { remote: true });
    else if (snapshot.area === 'bossRoom') this.changeState('BossRoom', { remote: true });
    else if (snapshot.area === 'end') this.changeState('End', { result: snapshot.end.result, remote: true });
  }

  onSoloClosed(session, code) {
    if (this.solo !== session) return;
    if (SoloSession.dropCode(code)) {
      this.rejoinSolo(session);
      return;
    }
    this.endSolo();
  }

  async rejoinSolo(session) {
    session.rejoining = true;
    const deadline = SoloSession.now() + CONFIG.net.persistence.disconnectHold;
    while (this.solo === session && SoloSession.now() < deadline) {
      try {
        const next = await SoloSession.join(this.online.server, session.slot);
        if (this.solo !== session) {
          next.leave();
          return;
        }
        next.prediction.world.use(session.prediction.world.source);
        this.bindSolo(next);
        this.enterSoloArea(next.snapshot);
        return;
      } catch {
        await new Promise((resolve) => setTimeout(resolve, CONFIG.net.soloRejoinInterval * 1000));
      }
    }
    if (this.solo === session) this.endSolo();
  }

  endSolo() {
    this.solo = null;
    this.run = null;
    this.suspended = null;
    this.changeState('Menu');
  }

  async startMatch(kind, roomId) {
    if (this.match || this.matchJoining) return;
    const { Session, state } = Game.matchKinds[kind];
    this.matchJoining = true;
    try {
      const session = await Session.join(this.online.server, roomId);
      this.match = session;
      session.on('events', (events) => this.currentState.presentRemote?.(events));
      session.on('closed', (code) => this.onMatchClosed(session, code));
      this.changeState(state);
    } catch {
      this.online.social.notify(kind === 'pvp' ? 'pvpJoinFailed' : 'coopJoinFailed');
    } finally {
      this.matchJoining = false;
    }
  }

  static get matchKinds() {
    return { boss: { Session: CoopSession, state: 'CoopBattle' }, pvp: { Session: PvpSession, state: 'PvpBattle' } };
  }

  syncMatch() {
    if (this.currentState.displayFrozen?.()) return;
    const clock = this.match.advance();
    if (clock !== null) this.clock = clock;
    this.currentState.applyRemote?.();
  }

  onMatchClosed(session, code) {
    if (this.match !== session) return;
    if (SoloSession.dropCode(code)) return;
    this.endMatch();
  }

  endMatch() {
    this.match = null;
    this.changeState(this.online.social.lobby ? 'Lobby' : 'Menu');
  }

  leaveMatch() {
    const session = this.match;
    if (session) this.leftMatchRoom = session.roomId;
    this.match = null;
    session?.leave();
  }

  leaveSolo() {
    const session = this.solo;
    this.solo = null;
    session?.leave();
  }

  reviveRun() {
    this.solo?.choose('revive');
  }

  exitRun() {
    this.leaveSolo();
    this.run = null;
    this.suspended = null;
    this.changeState('Menu');
  }

  onSignedOut() {
    const inRun = Boolean(this.solo) || Boolean(this.match) || ['Map', 'BossRoom', 'End', 'CoopBattle', 'PvpBattle', 'Lobby'].includes(this.currentStateName);
    this.leaveSolo();
    this.leaveMatch();
    this.run = null;
    this.suspended = null;
    if (inRun) this.changeState('Menu');
    else this.currentState?.onSavesChanged?.();
  }

  frame(timeMs) {
    if (!this.running) return;
    const now = timeMs / 1000;
    const frameTime = Math.min(now - this.lastFrameTime, CONFIG.loop.maxFrameTime);
    this.lastFrameTime = now;
    this.accumulator += frameTime;

    while (this.accumulator >= this.step) {
      this.update();
      this.accumulator -= this.step;
    }

    this.trackUps(now);
    this.render();
    requestAnimationFrame((time) => this.frame(time));
  }

  update() {
    this.updateSocial();
    const stateBefore = this.currentState;
    const pausedBefore = Boolean(stateBefore.paused);
    this.runUpdate();
    if (this.requestPrompt.isHovered(this.input.mouse, this.online)) this.setPointer(true);
    if (this.currentState !== stateBefore || (pausedBefore && !this.currentState.paused)) this.input.suppressHeld();
  }

  runUpdate() {
    if (this.solo) this.syncSolo();
    if (this.match) this.syncMatch();
    if (this.currentState.paused) {
      this.currentState.updatePaused();
      this.input.endTick();
      this.updatesThisSecond++;
      return;
    }
    if (this.currentState.cinematic) {
      this.currentState.updateCinematic(this.step);
      this.currentState.updateRealtime(this.step);
      this.input.endTick();
      this.updatesThisSecond++;
      return;
    }
    const remote = this.currentState.remote === true;
    const gameStep = remote ? this.step : this.step * this.time.scale() * (this.currentState.gameSpeed ?? 1);
    this.time.advance(this.step);
    if (gameStep > 0) {
      this.currentState.update(gameStep);
      this.input.endTick();
      if (!remote) this.clock += gameStep;
    }
    this.currentState.updateRealtime(this.step);
    this.updatesThisSecond++;
  }

  updateSocial() {
    const notice = this.online.social.takeNotice();
    if (notice) this.socialBanner.show(notice);
    this.socialBanner.update(this.step);
    const picked = this.requestPrompt.update(this.input, this.online);
    if (picked) this.answerRequest(picked);
  }

  async answerRequest({ action, request }) {
    const accept = action === 'accept';
    this.requestPrompt.busy = true;
    const reply = await this.online.social.respond(request, accept);
    this.requestPrompt.busy = false;
    if (!accept || !reply.ok) return;
    this.leaveSolo();
    this.run = null;
    this.suspended = null;
    this.changeState('Lobby');
  }

  render() {
    const { ctx } = this;
    ctx.fillStyle = CONFIG.theme.background;
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    this.currentState.render(ctx);
    this.requestPrompt.render(ctx, this.input.mouse, this.online, Boolean(this.solo));
    this.socialBanner.render(ctx);
    if (CONFIG.debug.showStats) this.renderDebug(ctx);
  }

  trackUps(now) {
    if (now - this.upsWindowStart < 1) return;
    this.measuredUps = this.updatesThisSecond / (now - this.upsWindowStart);
    this.updatesThisSecond = 0;
    this.upsWindowStart = now;
  }

  renderDebug(ctx) {
    ctx.fillStyle = CONFIG.theme.textMuted;
    ctx.font = `14px ${CONFIG.theme.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(`State: ${this.currentStateName}`, CONFIG.canvas.width / 2, 10);
  }

  setPointer(active) {
    this.canvas.style.cursor = active ? 'pointer' : 'default';
  }

  resize() {
    const scale = Math.min(window.innerWidth / CONFIG.canvas.width, window.innerHeight / CONFIG.canvas.height);
    this.canvas.style.width = `${Math.floor(CONFIG.canvas.width * scale)}px`;
    this.canvas.style.height = `${Math.floor(CONFIG.canvas.height * scale)}px`;
    this.textInputs?.layout();
  }
}
