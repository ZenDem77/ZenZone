import { CombatState } from './CombatState.js';
import { CONFIG } from '../data/config.js';
import { PRACTICE_TABS } from '../data/characterTabs.js';
import { getClass } from '../data/classes.js';
import { TUTORIAL_LESSONS, TUTORIAL_UI, TUTORIAL_KEY_CODES, TUTORIAL_EXHIBITS } from '../data/tutorial.js';
import { PracticeRoom } from '../tutorial/PracticeRoom.js';
import { PracticeOptions } from '../tutorial/PracticeOptions.js';
import { InstructionPanel } from '../tutorial/InstructionPanel.js';
import { GoodJobBanner } from '../tutorial/GoodJobBanner.js';
import { HintArrow } from '../tutorial/HintArrow.js';
import { TaskTracker } from '../tutorial/TaskTracker.js';
import { TimingOverlay } from '../tutorial/TimingOverlay.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { Speech } from '../tutorial/Speech.js';
import { GlossaryCard } from '../tutorial/GlossaryCard.js';
import { MapPreview } from '../tutorial/MapPreview.js';
import { BossPreview } from '../tutorial/BossPreview.js';
import { CheckpointTrack } from '../tutorial/CheckpointTrack.js';
import { ClassSystem } from '../systems/ClassSystem.js';
import { CharacterScreen } from '../ui/character/CharacterScreen.js';
import { PathText } from '../ui/character/PathText.js';
import { UiSounds } from '../ui/UiSounds.js';

export class TutorialState extends CombatState {
  constructor(game) {
    super(game, CONFIG.tutorial.arena);
    this.tracksPlaytime = false;
    this.showsHelpButton = false;
    this.showsCompanion = false;
    this.allowsCharacterScreen = false;
    this.characterScreen = new CharacterScreen(PRACTICE_TABS);
    this.room = new PracticeRoom();
    this.options = new PracticeOptions();
    this.panel = new InstructionPanel();
    this.banner = new GoodJobBanner();
    this.glossaryCard = new GlossaryCard();
    this.mapPreview = new MapPreview();
    this.bossPreview = new BossPreview(this);
    this.armed = true;
    this.params = {};
    this.lesson = null;
    this.stepIndex = 0;
    this.tracker = new TaskTracker(null, 0);
    this.idleTime = 0;
    this.realTime = 0;
    this.phase = 'step';
    this.lastCompletionClock = -Infinity;
    this.lastDamageClock = -Infinity;
    this.lastHp = 0;
  }

  get progress() {
    return this.game.tutorialProgress;
  }

  get simple() {
    return this.progress.simpleMode;
  }

  get gameSpeed() {
    return this.options.speed;
  }

  get step() {
    return this.lesson?.steps[this.stepIndex] ?? null;
  }

  get classDef() {
    return getClass(this.params.classId) ?? getClass('melee');
  }

  get textValues() {
    const task = this.step?.task;
    const count = task?.goal ? CONFIG.tutorial.goals[task.goal] : this.tracker.total;
    return TutorialText.values(this.classDef, { count, ...this.skillValues });
  }

  get branch() {
    return this.classDef.paths[this.step?.branch] ?? null;
  }

  get skillValues() {
    const { branch } = this;
    if (!branch) return {};
    const { name, skill } = branch.next;
    const [final] = branch.finals;
    return {
      skillName: skill.name,
      skillPath: name,
      skillText: PathText.describe(skill, this.classDef, this.simple),
      skillCooldown: skill.cooldown,
      practiceCooldown: CONFIG.tutorial.skillCooldown,
      ultimateName: final.ultimate.name,
      finalName: final.name,
      ultimateText: PathText.describe(final.ultimate, this.classDef, this.simple),
    };
  }

  lendSkill() {
    const { branch, player } = this;
    const stage = this.step?.stage ?? CONFIG.classUpgrades.levels.length;
    if (!branch || (player.path[0] === branch.id && player.path.length === stage)) return;
    player.setPath(ClassSystem.fullPath(branch, stage), 0);
    player.ultimate?.resume({ charge: 1, readyAt: -Infinity });
    player.pathSkill.settings = { ...player.pathSkill.settings, cooldown: CONFIG.tutorial.skillCooldown };
  }

  enter(params = {}) {
    this.params = { returnTo: 'hub', ...params };
    this.startLesson(this.params.lessonId);
  }

  exit() {
    Speech.stop();
  }

  startLesson(lessonId) {
    this.lesson = TUTORIAL_LESSONS.find((entry) => entry.id === lessonId && entry.steps.length > 0) ?? TUTORIAL_LESSONS[0];
    this.lastCompletionClock = -Infinity;
    this.lastDamageClock = -Infinity;
    this.buildRoom();
    this.startStep(0);
  }

  buildRoom() {
    const { clock } = this.game;
    this.room.build(this.lesson.room, clock);
    this.applyPonds();
    this.mapPreview.reset();
    this.bossPreview.reset(CONFIG.tutorial.rooms[this.lesson.room]);
    const classDef = this.classDef;
    this.player = new classDef.entity(classDef, this.room.spawn.x, this.room.spawn.y);
    this.enemies = this.room.enemies;
    this.lastHp = this.player.hp;
    this.allowsCharacterScreen = this.room.allowsCharacterScreen;
    this.lessonStart = { level: this.player.level, pickups: this.player.counters.pickups };
    this.drops.clear();
    this.resetCombat();
  }

  applyPonds() {
    if (!this.room.ponds.length && !this.water.ponds.length) return;
    this.map.ponds = this.water.setPonds(this.room.ponds);
    this.map.renderer = null;
  }

  startStep(index) {
    this.stepIndex = index;
    this.glossaryCard.close();
    this.applyScene(this.step);
    this.lendSkill();
    this.tracker = new TaskTracker(this.step.task ?? null, this.lastCompletionClock);
    this.room.setAttack(this.step.dummyAttack);
    this.armed = !this.needsReady;
    this.phase = 'step';
    this.idleTime = 0;
    this.banner.hide();
    this.panel.restart();
    Speech.say(TutorialText.pick(this.step.text, true, this.textValues), this.simple);
  }

  applyScene(step) {
    if (step.scene === 'bossRoom' && !this.bossPreview.inside) this.bossPreview.enterRoom(this.player);
    if (step.showBoss) this.bossPreview.showBoss();
  }

  get portal() {
    return this.bossPreview.entrance;
  }

  get cinematic() {
    return this.bossPreview.playing || super.cinematic;
  }

  updateCinematic(realDt) {
    super.updateCinematic(realDt);
    if (this.game.input.wasPressed(CONFIG.bossIntro.skip.key)) this.bossPreview.skip();
  }

  advance() {
    if (this.stepIndex + 1 < this.lesson.steps.length) {
      this.startStep(this.stepIndex + 1);
      return;
    }
    this.progress.markFinished(this.lesson.id);
    this.phase = 'lessonDone';
    this.banner.show(TutorialText.pick(TUTORIAL_UI.lessonComplete, this.simple));
    this.sound('lessonComplete');
    this.lessonDoneAt = this.realTime;
  }

  finishLesson() {
    this.leave();
  }

  leave() {
    Speech.stop();
    const { returnTo, classId, hubParams } = this.params;
    if (returnTo === 'run') this.game.resumeSuspendedRun();
    else this.game.changeState('TutorialHub', hubParams ?? { returnTo: 'menu', classId });
  }

  loseFocus() {}

  pause() {
    if (this.glossaryCard.open) {
      this.glossaryCard.close();
      return;
    }
    UiSounds.emit('uiBack');
    this.leave();
  }

  saveProgress() {}

  rewardKill(enemy) {
    this.drops.spawnFor(enemy, this.player.difficulty);
  }

  handleHudInput(input) {
    const { mouse } = input;
    const overText = this.panel.termAt(mouse) !== null || this.glossaryCard.contains(mouse);
    const overMap = Boolean(this.step?.mapPreview) && this.mapPreview.contains(mouse);
    this.pointerOverUi = this.options.isHovering(mouse) || this.panel.controls.isHovering(mouse) || overText || overMap;
    this.game.setPointer(this.pointerOverUi);
    const clickedUi = this.pointerOverUi && input.wasPressed('Mouse0');
    this.handleUiInput(input);
    if (clickedUi) input.suppressHeld();
  }

  handleTextClick(input) {
    if (!input.wasPressed('Mouse0')) return;
    const term = this.panel.termAt(input.mouse);
    if (term) this.glossaryCard.show(term);
    else this.glossaryCard.click(input.mouse);
    if (this.step?.mapPreview && this.armed) this.clickMapPreview(input.mouse);
  }

  clickMapPreview(point) {
    const before = this.mapPreview.foundCount;
    const found = this.mapPreview.click(point);
    if (found && this.mapPreview.foundCount === before) UiSounds.emit('uiTick');
  }

  handleUiInput(input) {
    const option = this.options.handleInput(input);
    if (option === 'reset') this.restartStepWithRoom(this.stepIndex);
    if (option === 'simple') this.toggleSimple();
    const control = this.panel.controls.handleInput(input);
    if (control === 'back') this.restartStepWithRoom(Math.max(0, this.stepIndex - 1));
    if (control === 'skip' && this.phase === 'step') this.advance();
    if (control === 'next' || input.wasPressed(CONFIG.tutorial.practice.readyKey)) this.pressNext();
    if (control === 'replay') this.startLesson(this.lesson.id);
    this.handleTextClick(input);
    this.trackKeyPresses(input);
  }

  toggleSimple() {
    this.progress.setSimpleMode(!this.simple);
    Speech.say(TutorialText.pick(this.step.text, true, this.textValues), this.simple);
  }

  restartStepWithRoom(index) {
    this.buildRoom();
    this.startStep(index);
  }

  get needsReady() {
    return Boolean(this.step?.dummyAttack || this.step?.ready);
  }

  get waitingForReady() {
    return this.phase === 'step' && !this.armed;
  }

  get waitingForNext() {
    return this.phase === 'step' && this.armed && Boolean(this.step.waitForNext) && this.tracker.done;
  }

  canNext() {
    return this.phase === 'step' && (!this.armed || !this.step.task || this.tracker.done);
  }

  pressNext() {
    if (!UiSounds.result(this.canNext(), 'uiPress')) return;
    if (this.waitingForReady) {
      this.armed = true;
      this.idleTime = 0;
      this.room.arm(this.game.clock);
      if (this.step.playsIntro) this.bossPreview.startIntro();
      return;
    }
    if (this.waitingForNext) {
      this.completeStep(this.game.clock);
      return;
    }
    this.advance();
  }

  trackKeyPresses(input) {
    const active = input.pressed.length > 0 || input.keysDown.size > 0 || input.mouse.buttons.size > 0;
    for (const label of this.step?.keys ?? []) {
      if ((TUTORIAL_KEY_CODES[label] ?? []).some((code) => input.wasPressed(code))) this.panel.pressKey(label);
    }
    if (active) this.idleTime = 0;
  }

  updateArea(dt, clock) {
    const before = this.tracker.count;
    if (this.phase === 'step' && this.armed) this.tracker.update(this, this.game.input, clock);
    if (this.tracker.count !== before) this.idleTime = 0;
    if (this.tracker.count > before && !this.tracker.done) this.sound('taskTick');
    this.room.update(dt, clock, this, this.options, this.game.input, this.armed);
    this.updatePracticeHp(clock);
    if (this.phase === 'step' && this.tracker.done && !this.step.waitForNext) this.completeStep(clock);
  }

  completeStep(clock) {
    this.phase = 'celebrating';
    this.lastCompletionClock = clock;
    this.banner.show(TutorialText.pick(TUTORIAL_UI.goodJob, this.simple));
    this.sound('tutorialChime');
  }

  updatePracticeHp(clock) {
    if (this.player.hp < this.lastHp) this.lastDamageClock = clock;
    if (this.player.hp < this.player.maxHp && clock - this.lastDamageClock >= CONFIG.tutorial.hpRefillDelay) this.player.heal(this.player.maxHp);
    this.lastHp = this.player.hp;
  }

  warnWalkedThrough() {
    this.player.showFeedback(TutorialText.pick(TUTORIAL_UI.dashThrough, this.simple), CONFIG.theme.danger, this.game.clock);
  }

  startDying() {
    this.player.heal(this.player.maxHp);
    this.projectiles = [];
  }

  sceneSteps() {
    return [];
  }

  updateRealtime(realDt) {
    this.bossPreview.update(realDt);
    super.updateRealtime(realDt);
    this.realTime += realDt;
    this.idleTime += realDt;
    this.panel.update(realDt);
    this.banner.update(realDt);
    if (this.phase === 'celebrating' && !this.banner.active) this.advance();
    if (this.phase === 'lessonDone' && this.realTime - this.lessonDoneAt >= CONFIG.tutorial.lessonEndDelay) this.finishLesson();
  }

  renderArea(ctx, clock) {
    this.room.renderGround(ctx, this.realTime);
    this.room.renderExhibits(ctx, this.player, this.realTime);
    this.bossPreview.renderArea(ctx, clock);
  }

  render(ctx) {
    if (!this.bossPreview.playing) {
      super.render(ctx);
      if (this.bossPreview.intro.fadingIn) this.bossPreview.renderScreen(ctx);
      return;
    }
    const clock = this.game.clock + this.bossPreview.intro.time;
    ctx.save();
    this.camera.apply(ctx);
    this.map.render(ctx, this.camera, this.bossPreview.intro.presence() < 1 ? [] : [this.player]);
    this.renderArea(ctx, clock);
    this.bossPreview.renderTraveler(ctx, clock);
    this.bossPreview.renderWorld(ctx);
    this.effects.renderWorld(ctx);
    ctx.restore();
    this.bossPreview.renderScreen(ctx);
  }

  renderExhibitCard(ctx) {
    const exhibit = this.room.nearestExhibit(this.player);
    const card = exhibit ? TUTORIAL_EXHIBITS[exhibit.tierId] : null;
    if (!card) return;
    const values = this.textValues;
    exhibit.renderCard(ctx, TutorialText.pick(card.title, this.simple, values), TutorialText.pick(card.text, this.simple, values), TutorialText.size(this.simple), this.panel.bottom);
  }

  renderRunInfo() {}

  renderOverlay(ctx) {
    if (!this.lesson) return;
    const { mouse } = this.game.input;
    if (this.options.timing) this.renderTimingOverlay(ctx);
    this.options.render(ctx, mouse, this.simple);
    const simple = this.simple;
    const values = this.textValues;
    this.panel.controls.setLabels(simple, this.waitingForReady ? TUTORIAL_UI.ready : TUTORIAL_UI.next);
    this.panel.render(ctx, {
      header: `${TutorialText.pick(TUTORIAL_UI.lessonOf, simple, this.lesson)} · ${TutorialText.pick(this.lesson.title, simple)} · ${TutorialText.pick(TUTORIAL_UI.stepOf, simple, { step: this.stepIndex + 1, steps: this.lesson.steps.length })}`,
      escLabel: TutorialText.pick(TUTORIAL_UI.escToLeave, simple),
      title: TutorialText.pick(this.step.title, simple, values),
      text: TutorialText.pickRich(this.step.text, simple, values),
      textSize: TutorialText.size(simple),
      keys: this.step.keys ?? [],
      pending: this.phase === 'step' && !this.tracker.done,
      progress: this.progressLine(simple),
      canNext: this.canNext(),
      canBack: this.stepIndex > 0,
    }, mouse);
    this.renderStepVisual(ctx, simple);
    const showingCard = this.glossaryCard.open || this.room.nearestExhibit(this.player) !== null;
    if (this.glossaryCard.open) this.glossaryCard.render(ctx, { simple, values, top: this.panel.bottom });
    else if (showingCard) this.renderExhibitCard(ctx);
    if (this.phase === 'step' && this.armed && !this.waitingForNext && !showingCard && this.idleTime >= CONFIG.tutorial.idleHint.delay) this.renderHint(ctx);
    this.banner.render(ctx);
  }

  renderStepVisual(ctx, simple) {
    const top = this.panel.bottom + CONFIG.tutorial.glossaryCard.gap;
    if (this.step.mapPreview) {
      this.mapPreview.place(top);
      this.mapPreview.render(ctx, this.game.input.mouse, this.realTime, { showCorners: true });
    }
    if (this.step.track) {
      const name = CONFIG.difficulty.levels[this.step.track - 1].name;
      CheckpointTrack.render(ctx, this.step.track, top, TutorialText.pick(TUTORIAL_UI.trackLabel, simple, { name }));
    }
  }

  progressLine(simple) {
    if (this.waitingForReady) return TutorialText.pick(TUTORIAL_UI.readyHint, simple);
    if (this.waitingForNext) return TutorialText.pick(TUTORIAL_UI.doneNext, simple);
    return this.tracker.progressText(this.room);
  }

  renderTimingOverlay(ctx) {
    ctx.save();
    this.camera.apply(ctx);
    TimingOverlay.render(ctx, this.enemies);
    ctx.restore();
  }

  renderHint(ctx) {
    const target = this.tracker.target(this);
    if (!target) return;
    let point = null;
    if (target.screen) point = target.screen;
    if (target.world) point = this.camera.worldToScreen({ x: target.world.x, y: target.world.y - (target.world.radius ?? 0) });
    if (target.icon) {
      const layout = CONFIG.skillCluster.icons[target.icon];
      point = { x: CONFIG.canvas.width + layout.offsetX, y: CONFIG.canvas.height + layout.offsetY - layout.size / 2 - (layout.hintLift ?? 0) };
    }
    const pointsUp = Boolean(target.keys);
    if (pointsUp && this.panel.keyCenters.length) point = { x: this.panel.keyCenters[0].x, y: this.panel.keyCenters[0].y + CONFIG.tutorial.keyCap.size };
    if (!point) return;
    HintArrow.render(ctx, point.x, point.y, this.realTime, pointsUp);
    const hint = TutorialText.pick(this.step.hint, this.simple, this.textValues);
    if (!hint) return;
    const { theme } = CONFIG;
    ctx.save();
    ctx.font = `bold ${TutorialText.size(this.simple) - 2}px ${theme.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.lineWidth = 4;
    ctx.strokeStyle = theme.outline;
    ctx.fillStyle = '#ffffff';
    const y = Math.min(CONFIG.canvas.height - 40, this.panel.bottom + CONFIG.tutorial.idleHint.textOffset);
    ctx.strokeText(hint, CONFIG.canvas.width / 2, y);
    ctx.fillText(hint, CONFIG.canvas.width / 2, y);
    ctx.restore();
  }
}
