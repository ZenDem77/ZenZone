import { CONFIG } from './data/config.js';
import { Backdrop } from './ui/Backdrop.js';
import { InputSystem } from './systems/InputSystem.js';
import { Fullscreen } from './systems/Fullscreen.js';
import { TimeSystem } from './systems/TimeSystem.js';
import { MenuState } from './states/MenuState.js';
import { PatchNotesState } from './states/PatchNotesState.js';
import { ClassSelectState } from './states/ClassSelectState.js';
import { MapState } from './states/MapState.js';
import { PictureShelf } from './render/PictureShelf.js';
import { BossRoomState } from './states/BossRoomState.js';
import { DungeonState } from './states/DungeonState.js';
import { ArenaState } from './states/ArenaState.js';
import { EndingState } from './states/EndingState.js';
import { EndState } from './states/EndState.js';
import { CrossingState } from './states/CrossingState.js';
import { SlotSelectState } from './states/SlotSelectState.js';
import { SaveDetailState } from './states/SaveDetailState.js';
import { MemoryState } from './states/MemoryState.js';
import { NameState } from './states/NameState.js';
import { TutorialState } from './states/TutorialState.js';
import { TutorialHubState } from './states/TutorialHubState.js';
import { YardState } from './states/YardState.js';
import { TutorialProgress } from './tutorial/TutorialProgress.js';
import { Run } from './world/Run.js';
import { SaveSystem } from './systems/SaveSystem.js';
import { StatSystem } from './systems/StatSystem.js';
import { AudioSystem } from './systems/AudioSystem.js';
import { Comfort } from './systems/Comfort.js';
import { SceneMode } from './systems/SceneMode.js';
import { MusicSystem } from './systems/MusicSystem.js';
import { AmbienceSystem } from './systems/AmbienceSystem.js';
import { Smoothness } from './systems/Smoothness.js';
import { Device } from './systems/Device.js';
import { FrameMeter } from './systems/FrameMeter.js';
import { FrameRate } from './systems/FrameRate.js';
import { Glide } from './systems/Glide.js';
import { StepClock } from './systems/StepClock.js';
import { FrameReadout } from './ui/FrameReadout.js';
import { TouchTargets } from './systems/TouchTargets.js';
import { TouchZoom } from './systems/TouchZoom.js';
import { TouchMode } from './systems/TouchMode.js';
import { TouchHud } from './ui/TouchHud.js';
import { TurnPhone } from './ui/TurnPhone.js';
import { OtherTab } from './ui/OtherTab.js';
import { UpdateNotice } from './ui/UpdateNotice.js';
import { LoadingScreen } from './ui/LoadingScreen.js';
import { PortalDive } from './ui/PortalDive.js';
import { UiSounds } from './ui/UiSounds.js';
import { SceneRehearsals } from './cinematics/SceneRehearsals.js';
import { UltimateSet } from './cinematics/ultimates/solid/UltimateSet.js';
import { Canvas3D } from './cinematics/worldEnd/solid/gl/Canvas3D.js';
import { FirstRunGuide } from './guide/FirstRunGuide.js';
import { GuideRecord } from './guide/GuideRecord.js';

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.canvas.width = CONFIG.canvas.width;
    this.canvas.height = CONFIG.canvas.height;
    this.sharpness = 1;
    this.sharpnessAsked = 1;

    this.step = 1 / CONFIG.loop.updatesPerSecond;
    this.focused = true;
    this.saveFailed = false;
    this.leavesUnsaved = false;
    this.clock = 0;
    this.steps = new StepClock(this.step, CONFIG.loop.maxFrameTime);
    this.glide = new Glide();
    this.meter = new FrameMeter();
    this.readout = new FrameReadout(this.meter);
    this.worked = 0;
    this.lastFrameTime = 0;
    this.running = false;

    this.updatesThisSecond = 0;
    this.measuredUps = 0;
    this.upsWindowStart = 0;
    this.updatedSinceRender = false;

    this.input = new InputSystem(canvas, () => this.clock);
    this.input.touch.layout = () => this.touchLayout();
    this.touchHud = new TouchHud(this.input.touch);
    this.zoomSharpness = 1;
    this.touchZoom = new TouchZoom(canvas);
    this.input.touch.menu.zoom = this.touchZoom;
    this.turned = false;
    this.time = new TimeSystem();
    this.ultimates = new UltimateSet();
    this.rehearsals = new SceneRehearsals();
    this.run = null;
    SaveSystem.migrateLegacySave();
    if (CONFIG.statDebug) StatSystem.printDebug();
    const settings = SaveSystem.loadSettings();
    Comfort.apply(settings);
    SceneMode.apply(settings);
    Smoothness.apply(settings);
    FrameRate.apply(settings);
    FrameReadout.apply(settings);
    Fullscreen.apply(settings);
    this.audio = new AudioSystem(settings);
    this.music = new MusicSystem(this.audio);
    this.ambience = new AmbienceSystem(this.audio);
    this.tutorialProgress = new TutorialProgress();
    this.guide = new FirstRunGuide(this);
    this.suspended = null;
    this.loading = new LoadingScreen();
    this.dive = new PortalDive();
    this.otherTab = new OtherTab();
    this.updateNotice = new UpdateNotice();
    this.states = {
      Menu: new MenuState(this),
      PatchNotes: new PatchNotesState(this),
      ClassSelect: new ClassSelectState(this),
      SlotSelect: new SlotSelectState(this),
      SaveDetail: new SaveDetailState(this),
      NameJourney: new NameState(this),
      Map: new MapState(this),
      BossRoom: new BossRoomState(this),
      Dungeon: new DungeonState(this),
      Arena: new ArenaState(this),
      End: new EndState(this),
      Crossing: new CrossingState(this),
      Ending: new EndingState(this),
      Memory: new MemoryState(this),
      Tutorial: new TutorialState(this),
      TutorialHub: new TutorialHubState(this),
      Yard: new YardState(this),
    };
    this.currentState = null;
    this.currentStateName = '';

    this.resize();
    window.addEventListener('resize', () => this.resize());
    canvas.addEventListener('contextrestored', () => this.recoverPicture());
    Fullscreen.watch(() => this.currentState?.loseFocus());
    window.addEventListener('pagehide', () => this.saveRun());
    window.addEventListener('storage', () => this.checkTab());
    window.addEventListener('blur', () => { this.focused = false; });
    window.addEventListener('focus', () => { this.focused = true; });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.saveRun();
        this.audio.sleep();
      } else {
        if (!this.otherTab.active) this.audio.wake();
        this.lastFrameTime = performance.now() / 1000;
      }
    });
    window.addEventListener('pointerdown', () => this.audio.unlock());
    window.addEventListener('pointerup', () => {
      this.audio.unlock();
      Fullscreen.greet();
    });
    window.addEventListener('keydown', () => this.audio.unlock());
  }

  saveSettings() {
    SaveSystem.saveSettings({ ...this.audio.settings, ...Comfort.settings, ...SceneMode.settings, ...Smoothness.settings, ...FrameRate.settings, ...FrameReadout.settings, ...Fullscreen.settings });
  }

  start() {
    SceneMode.check(Canvas3D.probe);
    this.changeState('Menu');
    this.running = true;
    this.lastFrameTime = performance.now() / 1000;
    this.upsWindowStart = this.lastFrameTime;
    requestAnimationFrame((time) => this.frame(time));
  }

  changeState(name, params = {}) {
    const next = this.states[name];
    if (!next) throw new Error(`Unknown state: ${name}`);
    if (this.currentState && this.currentState === this.suspended?.state) this.currentState.stepAway();
    else this.currentState?.exit();
    this.time.clear();
    this.setPointer(false);
    this.touchZoom.reset();
    this.input.touch.keyboard.close();
    TouchTargets.clear();
    this.currentState = next;
    this.currentStateName = name;
    this.sharpen(1);
    this.zoomSharpness = 1;
    this.currentState.enter(params);
    this.input.suppressHeld();
    if (this.currentState === next) this.showLoading(next.loadSteps());
  }

  showLoading(steps, info = {}) {
    if (steps.length > 0) this.loading.begin({ ...this.currentState.loadInfo(), ...info }, steps);
  }

  startRun(classId, slot, name = '') {
    SaveSystem.claim(slot);
    this.run = new Run(classId, slot);
    this.run.name = name;
    this.run.guide = GuideRecord.fresh(this.tutorialProgress.guideStarted);
    this.guide.reset();
    this.guide.request('welcome');
    UiSounds.emit('runStart');
    this.changeState('Map', { classId });
  }

  startTutorial() {
    this.changeState('TutorialHub', { returnTo: 'menu' });
  }

  startLessonFromRun(params) {
    this.suspended = { state: this.currentState, name: this.currentStateName, clock: this.clock };
    this.changeState('Tutorial', { ...params, returnTo: 'run' });
  }

  resumeSuspendedRun() {
    const { suspended } = this;
    if (!suspended) {
      this.changeState('Menu');
      return;
    }
    this.returnToSuspended();
    this.currentState.reopenHub?.();
  }

  returnToSuspended() {
    const { suspended } = this;
    this.suspended = null;
    this.clock = suspended.clock;
    this.currentState?.exit();
    this.time.clear();
    this.setPointer(false);
    this.currentState = suspended.state;
    this.currentStateName = suspended.name;
    this.input.suppressHeld();
    this.currentState.comeBack();
  }

  openYard({ id, page }) {
    this.suspended = { state: this.currentState, name: this.currentStateName, clock: this.clock };
    this.changeState('Yard', { id, page, reader: this.run.player });
  }

  closeYard() {
    this.returnToSuspended();
  }

  openMemory(id, { run = this.run, onClose = null } = {}) {
    this.suspended = { state: this.currentState, name: this.currentStateName, clock: this.clock, onClose };
    this.changeState(id === 'ending' ? 'Ending' : 'Memory', { id, run });
  }

  closeMemory() {
    const { onClose } = this.suspended;
    this.returnToSuspended();
    onClose?.();
  }

  continueRun(slot, { revive = false } = {}) {
    const data = SaveSystem.load(slot);
    if (!data) return false;
    SaveSystem.claim(slot);
    this.run = Run.restore(data, slot);
    this.guide.reset();
    const snapshot = revive ? null : data.snapshot ?? null;
    this.changeState('Map', { classId: data.classId, saveData: data, atEntrance: !revive && this.run.bossDefeated, snapshot });
    return true;
  }

  checkTab() {
    if (this.otherTab.active || !this.run?.slot || SaveSystem.holds(this.run.slot)) return;
    this.otherTab.open();
    this.audio.sleep();
  }

  leaveOtherTab(choice) {
    const { slot } = this.run;
    this.otherTab.close();
    this.audio.wake();
    if (this.suspended) this.returnToSuspended();
    if (choice !== 'play' || !this.continueRun(slot)) this.exitRun(false);
  }

  updateOtherTab() {
    this.setPointer(this.otherTab.isHovering(this.input.mouse));
    const choice = this.otherTab.choose(this.input);
    this.input.endTick();
    this.updatesThisSecond++;
    if (choice) this.leaveOtherTab(choice);
    UiSounds.flush(this.audio);
  }

  updateUpdateNotice() {
    this.setPointer(this.updateNotice.isHovering(this.input.mouse));
    const choice = this.updateNotice.choose(this.input);
    this.input.endTick();
    this.updatesThisSecond++;
    if (choice) this.updateNotice.answer();
    UiSounds.flush(this.audio);
  }

  saveRun() {
    this.checkTab();
    if (this.otherTab.active) return false;
    const { clock } = this;
    const state = this.suspended?.state ?? this.currentState;
    this.clock = this.suspended?.clock ?? clock;
    this.stampRun();
    const saved = SaveSystem.save(this.run, state?.snapshot?.() ?? null);
    this.clock = clock;
    this.noteSave(saved);
    return saved;
  }

  saveScroll() {
    if (this.run.slot) SaveSystem.saveScroll(this.run.slot, this.run.scroll.serialize());
  }

  noteSave(saved) {
    const failed = !saved && Boolean(this.run?.slot);
    if (failed && !this.saveFailed) this.currentState.warnUnsaved?.();
    this.saveFailed = failed;
    if (!failed) this.leavesUnsaved = false;
  }

  now() {
    return Date.now();
  }

  stampRun() {
    if (this.run) this.run.savedAt = this.now();
  }

  enterWorld(action) {
    UiSounds.emit('portalDive');
    this.setPointer(false);
    this.dive.begin(action);
  }

  recordDeath() {
    if (!this.run?.player) return;
    this.stampRun();
    this.currentState.drops?.collectPermanent(this.run.player);
    SaveSystem.saveRevive(this.run);
    this.run.player = null;
  }

  reviveRun() {
    if (!UiSounds.result(this.continueRun(this.run.slot, { revive: true }), 'revive')) this.exitRun(false);
    else this.states.Map.companion.brain.greet();
  }

  exitRun(save) {
    if (save && !UiSounds.result(this.saveRun(), 'uiSuccess') && !this.leavesUnsaved) {
      this.leavesUnsaved = true;
      return false;
    }
    this.saveFailed = false;
    this.leavesUnsaved = false;
    this.run = null;
    this.guide.reset();
    this.changeState('Menu');
    return true;
  }

  frame(timeMs) {
    if (!this.running) return;
    requestAnimationFrame((time) => this.frame(time));
    const now = timeMs / 1000;
    const gap = now - this.lastFrameTime;
    this.lastFrameTime = now;
    FrameRate.see(gap);
    this.steps.add(gap);
    this.worked += this.timeOf(() => this.catchUp());
    this.trackUps(now);
    if (this.loading.covers) this.loading.work();
    this.draw(now);
  }

  get accumulator() {
    return this.steps.waiting;
  }

  set accumulator(value) {
    this.steps.waiting = value;
  }

  catchUp() {
    while (this.steps.take()) {
      if (this.blends) this.glide.remember(this.currentState);
      else this.glide.forget();
      this.update();
    }
  }

  get blends() {
    if (!FrameRate.blends || !this.focused || this.turned) return false;
    if (this.loading.active || this.dive.active || this.otherTab.active || this.updateNotice.active) return false;
    return this.currentState?.glides === true;
  }

  draw(now) {
    const { blends } = this;
    if (!this.updatedSinceRender && !blends) return;
    if (!FrameRate.ready(now, this.focused)) return;
    const gap = FrameRate.drew(now, this.focused);
    this.updatedSinceRender = this.updatedSinceRender && !this.loading.covers && !this.turned;
    const work = this.worked + this.timeOf(() => {
      if (blends) this.glide.show(this.currentState, this.steps.share, () => this.render());
      else this.render();
    });
    this.worked = 0;
    this.updatedSinceRender = false;
    this.meter.note(gap, work, FrameRate.reachable);
    if (FrameReadout.wanted) this.readout.render(this.ctx, gap);
    this.keepSmooth(gap, work);
  }

  touchLayout() {
    const state = this.currentState;
    if (this.otherTab.active) return { mode: 'menu', buttons: [], taps: [] };
    if (!state || this.loading.active || this.dive.active) return { mode: 'menu', buttons: [], taps: [] };
    return { mode: state.touchMode, buttons: state.touchButtons(), taps: state.touchTaps, lit: state.litKeys, still: Boolean(state.player?.rowMarks) };
  }

  followZoom() {
    if (!TouchMode.on && !this.touchZoom.active) return;
    const { keyboard } = this.input.touch;
    keyboard.follow(this.currentState.textEntry);
    if (this.touchZoom.active && this.touchLayout().mode !== 'menu') this.touchZoom.reset();
    const wanted = this.touchZoom.active ? this.touchZoom.sharpness : 1;
    if (wanted === this.zoomSharpness) return;
    this.zoomSharpness = wanted;
    this.sharpen(wanted);
  }

  followTurn() {
    const { upright } = TouchMode;
    if (upright === this.turned) return;
    this.turned = upright;
    if (upright) {
      this.input.touch.clear();
      this.currentState.loseFocus();
      this.audio.sleep();
    } else if (!this.otherTab.active) {
      this.audio.wake();
    }
  }

  update() {
    this.updatedSinceRender = true;
    this.touchHud.update(this.step);
    this.followTurn();
    this.followZoom();
    if (this.turned) {
      this.input.endTick();
      this.updatesThisSecond++;
      return;
    }
    if (this.loading.active) {
      this.loading.update(this.step);
      this.audio.syncBeds({});
      UiSounds.flush(this.audio);
      this.input.endTick();
      if (!this.loading.active) this.input.suppressHeld();
      this.updatesThisSecond++;
      return;
    }
    Backdrop.update(this.step, this.input.mouse);
    if (this.dive.active) {
      this.dive.update(this.step);
      UiSounds.flush(this.audio);
      this.input.endTick();
      this.updatesThisSecond++;
      return;
    }
    if (this.otherTab.active) {
      this.updateOtherTab();
      return;
    }
    this.updateNotice.banner.update(this.step);
    if (this.updateNotice.active) {
      this.updateUpdateNotice();
      return;
    }
    const stateBefore = this.currentState;
    const pausedBefore = Boolean(stateBefore.paused);
    this.runUpdate();
    this.ambience.update(this.step, this.currentState, this.clock);
    this.music.update(this.step, this.currentState);
    UiSounds.flush(this.audio);
    if (this.currentState !== stateBefore || (pausedBefore && !this.currentState.paused)) this.input.suppressHeld();
  }

  runUpdate() {
    if (!this.focused) this.currentState.loseFocus();
    if (this.currentState.paused) {
      this.currentState.updatePaused();
      this.input.endTick();
      this.updatesThisSecond++;
      return;
    }
    if (this.currentState.cinematic) {
      const { keepsInput } = this.currentState;
      this.currentState.updateCinematic(this.step);
      this.currentState.updateRealtime(this.step);
      if (!keepsInput) this.input.endTick();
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
    const { ctx, updatedSinceRender: updated } = this;
    if (this.turned) {
      TurnPhone.render(ctx, this.touchHud.time, this.tutorialProgress.simpleMode);
      return;
    }
    if (this.loading.covers) {
      this.loading.render(ctx);
      return;
    }
    if (this.dive.active) {
      this.dive.render(ctx, () => this.currentState.render(ctx));
      return;
    }
    this.updatedSinceRender = false;
    TouchTargets.clear();
    Backdrop.render(ctx, this.currentState.backdrop ?? 'menu');
    this.currentState.render(ctx);
    if (TouchMode.on) this.touchHud.render(ctx, { ...this.touchLayout(), opacity: this.currentState.hudAlpha?.() ?? 1 });
    if (!this.loading.active) this.updateNotice.banner.render(ctx);
    if (this.updateNotice.active && !this.loading.active) this.updateNotice.render(ctx, this.input.mouse, this.tutorialProgress.simpleMode);
    if (this.otherTab.active && !this.loading.active) this.otherTab.render(ctx, this.input.mouse, this.tutorialProgress.simpleMode);
    if (updated) UiSounds.settleHover();
    if (this.loading.active) this.loading.render(ctx);
    if (CONFIG.debug.showStats) this.renderDebug(ctx);
  }

  timeOf(action) {
    const from = performance.now();
    action();
    return (performance.now() - from) / 1000;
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

  get screenScale() {
    return ((Number.parseFloat(this.canvas.style.width) || CONFIG.canvas.width) / CONFIG.canvas.width) * (window.devicePixelRatio || 1);
  }

  sharpen(amount) {
    this.sharpnessAsked = amount;
    const sharpness = amount === 1 ? Smoothness.look.sharpness : amount;
    if (sharpness === this.sharpness) return;
    const { width, height } = CONFIG.canvas;
    this.sharpness = sharpness;
    this.canvas.width = Math.round(width * sharpness);
    this.canvas.height = Math.round(height * sharpness);
    this.ctx.scale(sharpness, sharpness);
  }

  keepSmooth(gap, work) {
    if (this.loading.active || this.turned || !this.focused || this.currentState.ultimateScene) {
      Smoothness.rest();
      FrameRate.rest();
      return;
    }
    const { level } = Smoothness;
    Smoothness.watch(gap, FrameRate.goal);
    if (Smoothness.level !== level) {
      FrameRate.rest();
      this.refreshSharpness();
      this.saveSettings();
      return;
    }
    if (!this.currentState.glides) FrameRate.rest();
    else if (FrameRate.judge(gap, work, { phone: Device.phone, effects: level, spent: Smoothness.spent })) {
      Smoothness.again();
      this.saveSettings();
    }
  }

  refreshSharpness() {
    this.sharpen(this.sharpnessAsked);
    this.updatedSinceRender = true;
  }

  recoverPicture() {
    PictureShelf.renew();
    this.ctx.setTransform(this.sharpness, 0, 0, this.sharpness, 0, 0);
  }

  resize() {
    const scale = Math.min(window.innerWidth / CONFIG.canvas.width, window.innerHeight / CONFIG.canvas.height);
    this.canvas.style.width = `${Math.floor(CONFIG.canvas.width * scale)}px`;
    this.canvas.style.height = `${Math.floor(CONFIG.canvas.height * scale)}px`;
  }
}
