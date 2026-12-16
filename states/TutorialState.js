import { CombatState } from './CombatState.js';
import { CONFIG } from '../data/config.js';
import { getClass } from '../data/classes.js';
import { TUTORIAL_TRAINERS } from '../data/enemies.js';
import { TUTORIAL_LESSONS, TUTORIAL_COMPLETE } from '../data/tutorial.js';
import { Enemy } from '../entities/Enemy.js';
import { TutorialCard } from '../ui/TutorialCard.js';

export class TutorialState extends CombatState {
  constructor(game) {
    super(game, CONFIG.tutorial.arena);
    this.showsReachIndicator = false;
    this.settings = CONFIG.tutorial;
    this.card = new TutorialCard();
    this.lessonIndex = 0;
    this.trainer = null;
  }

  get lesson() {
    return TUTORIAL_LESSONS[this.lessonIndex] ?? null;
  }

  enter() {
    this.startLesson(0);
  }

  startLesson(index) {
    this.lessonIndex = index;
    const { lesson } = this;
    if (!lesson) {
      this.openCard('complete');
      return;
    }
    const { playerSpawn, trainerSpawn, trainerLevel } = this.settings;
    const classDef = getClass(lesson.classId);
    this.game.run.classId = lesson.classId;
    this.player = new classDef.entity(classDef, playerSpawn.x, playerSpawn.y);
    this.game.run.player = this.player;
    this.trainer = lesson.trainer
      ? new Enemy(lesson.trainer, TUTORIAL_TRAINERS[lesson.trainer], trainerLevel, trainerSpawn.x, trainerSpawn.y)
      : null;
    this.enemies = this.trainer ? [this.trainer] : [];
    this.progress = 0;
    this.clearedAt = null;
    this.lastPosition = { x: this.player.x, y: this.player.y };
    this.lastDashAt = this.player.lastDashAt;
    this.lastTrainerHp = this.trainer?.hp ?? 0;
    this.resetCombat();
    this.openCard('intro');
  }

  openCard(mode) {
    this.cardMode = mode;
    this.paused = true;
    if (mode === 'complete') this.card.setLabels('Back to Menu', 'Replay');
    else this.card.setLabels(mode === 'intro' ? 'Start' : 'Resume', 'Exit Tutorial');
  }

  pause() {
    this.openCard('pause');
  }

  updatePaused() {
    const { input } = this.game;
    const action = this.card.handleInput(input);
    this.game.setPointer(this.card.isHovering(input.mouse));
    if (this.cardMode === 'complete') {
      if (action === 'primary') this.game.exitRun(false);
      if (action === 'secondary') this.startLesson(0);
      return;
    }
    if (action === 'primary' || input.wasPressed('Escape')) this.paused = false;
    if (action === 'secondary') this.game.exitRun(false);
  }

  updateArea(dt, clock) {
    this.trackProgress();
    if (this.clearedAt === null && this.progress >= this.lesson.target) this.clearLesson(clock);
    if (this.clearedAt !== null && clock >= this.clearedAt + this.settings.nextLessonDelay - CONFIG.loop.timeEpsilon) {
      this.startLesson(this.lessonIndex + 1);
    }
  }

  trackProgress() {
    const { player, lesson } = this;
    if (this.clearedAt !== null) return;
    if (lesson.goal === 'distance') {
      this.progress += Math.hypot(player.x - this.lastPosition.x, player.y - this.lastPosition.y);
    }
    if (lesson.goal === 'dashes' && player.lastDashAt !== this.lastDashAt) this.progress++;
    if (lesson.goal === 'hits' && this.trainer && this.trainer.hp < this.lastTrainerHp) this.progress++;
    this.lastPosition = { x: player.x, y: player.y };
    this.lastDashAt = player.lastDashAt;
    this.lastTrainerHp = this.trainer?.hp ?? 0;
  }

  clearLesson(clock) {
    this.clearedAt = clock;
    this.enemies = [];
    this.projectiles = [];
    this.player.showFeedback('Lesson complete!', CONFIG.theme.doorOpen, clock);
    this.sound('levelUp');
  }

  playDashFeedback(player, attackType) {
    super.playDashFeedback(player, attackType);
    if (attackType !== 'normal' && this.lesson?.goal === 'perfectDodges' && this.clearedAt === null) this.progress++;
  }

  playDefenseFeedback(player, withSlowMo) {
    super.playDefenseFeedback(player, withSlowMo);
    if (this.lesson?.goal === 'defends' && this.clearedAt === null) this.progress++;
  }

  onPlayerDefeated() {
    this.player.heal(this.player.maxHp);
    this.projectiles = [];
    this.player.showFeedback('Try again', CONFIG.theme.text, this.game.clock);
  }

  onEnemyDefeated() {}

  renderRunInfo() {}

  renderOverlay(ctx) {
    const { lesson } = this;
    if (!lesson) return;
    const { theme } = CONFIG;
    const { banner } = this.settings;
    const x = (CONFIG.canvas.width - banner.width) / 2;
    ctx.save();
    ctx.fillStyle = theme.panel;
    ctx.strokeStyle = theme.outline;
    ctx.lineWidth = 3;
    ctx.fillRect(x, banner.y, banner.width, banner.height);
    ctx.strokeRect(x, banner.y, banner.width, banner.height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = theme.textMuted;
    ctx.font = `bold 14px ${theme.font}`;
    ctx.fillText(`Lesson ${this.lessonIndex + 1} / ${TUTORIAL_LESSONS.length} · ${lesson.title}`, CONFIG.canvas.width / 2, banner.y + 18);
    ctx.fillStyle = theme.text;
    ctx.font = `bold 18px ${theme.font}`;
    ctx.fillText(lesson.instruction, CONFIG.canvas.width / 2, banner.y + 42);
    ctx.font = `bold 15px ${theme.font}`;
    ctx.fillText(this.progressLabel(), CONFIG.canvas.width / 2, banner.y + 66);
    ctx.restore();
  }

  progressLabel() {
    const { lesson } = this;
    const value = Math.min(Math.floor(this.progress), lesson.target);
    return lesson.goal === 'distance' ? `${value} / ${lesson.target} px` : `${value} / ${lesson.target}`;
  }

  renderPaused(ctx) {
    const { mouse } = this.game.input;
    if (this.cardMode === 'complete') {
      this.card.render(ctx, { heading: 'Well done', title: TUTORIAL_COMPLETE.title, lines: TUTORIAL_COMPLETE.info }, mouse);
      return;
    }
    const heading = this.cardMode === 'pause' ? 'Paused' : `Lesson ${this.lessonIndex + 1} of ${TUTORIAL_LESSONS.length}`;
    this.card.render(ctx, { heading, title: this.lesson.title, lines: this.lesson.info }, mouse);
  }
}
