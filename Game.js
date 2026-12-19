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
import { SaveSystem } from './systems/SaveSystem.js';
import { StatSystem } from './systems/StatSystem.js';
import { AudioSystem } from './systems/AudioSystem.js';
import { AccountState } from './states/AccountState.js';
import { UsernameState } from './states/UsernameState.js';
import { SaveConflictState } from './states/SaveConflictState.js';
import { AccountManageState } from './states/AccountManageState.js';
import { TabHandoffState } from './states/TabHandoffState.js';
import { OnlineSession } from './systems/online/OnlineSession.js';
import { TextInputOverlay } from './ui/online/TextInputOverlay.js';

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
    this.run = null;
    SaveSystem.migrateLegacySave();
    if (CONFIG.statDebug) StatSystem.printDebug();
    this.audio = new AudioSystem(SaveSystem.loadSettings());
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
      SaveConflict: new SaveConflictState(this),
      AccountManage: new AccountManageState(this),
      TabHandoff: new TabHandoffState(this),
    };
    this.currentState = null;
    this.currentStateName = '';

    this.resize();
    window.addEventListener('resize', () => this.resize());
    window.addEventListener('pagehide', () => this.saveRun());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.saveRun();
    });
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

  startRun(classId, slot) {
    this.run = new Run(classId, slot);
    this.changeState('Map', { classId });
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

  continueRun(slot, { revive = false } = {}) {
    const data = SaveSystem.load(slot);
    if (!data) return false;
    this.run = new Run(data.classId, slot);
    this.run.difficulty = data.difficulty;
    this.run.playtime = data.playtime;
    this.run.bossesDefeated = [...(data.bossesDefeated ?? [])];
    const snapshot = revive ? null : data.snapshot ?? null;
    this.changeState('Map', { classId: data.classId, saveData: data, atEntrance: !revive && this.run.bossDefeated, snapshot });
    return true;
  }

  saveRun() {
    const state = this.suspended?.state ?? this.currentState;
    return SaveSystem.save(this.run, state?.snapshot?.() ?? null);
  }

  recordDeath() {
    if (!this.run?.player) return;
    SaveSystem.saveRevive(this.run);
    this.run.player = null;
  }

  reviveRun() {
    if (!this.continueRun(this.run.slot, { revive: true })) this.exitRun(false);
  }

  exitRun(save) {
    if (save) this.saveRun();
    this.run = null;
    this.changeState('Menu');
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
    const stateBefore = this.currentState;
    const pausedBefore = Boolean(stateBefore.paused);
    this.runUpdate();
    if (this.currentState !== stateBefore || (pausedBefore && !this.currentState.paused)) this.input.suppressHeld();
  }

  runUpdate() {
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
    const gameStep = this.step * this.time.scale() * (this.currentState.gameSpeed ?? 1);
    this.time.advance(this.step);
    if (gameStep > 0) {
      this.currentState.update(gameStep);
      this.input.endTick();
      this.clock += gameStep;
    }
    this.currentState.updateRealtime(this.step);
    this.updatesThisSecond++;
  }

  render() {
    const { ctx } = this;
    ctx.fillStyle = CONFIG.theme.background;
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    this.currentState.render(ctx);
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
