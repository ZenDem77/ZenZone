import { CONFIG } from '../data/config.js';
import { PracticeOptions } from '../tutorial/PracticeOptions.js';
import { PracticeRoom } from '../tutorial/PracticeRoom.js';
import { TimingOverlay } from '../tutorial/TimingOverlay.js';
import { CombatState } from './CombatState.js';

export class PracticeState extends CombatState {
  constructor(game) {
    super(game, CONFIG.tutorial.arena);
    this.tracksPlaytime = false;
    this.showsTopButtons = false;
    this.showsCompanion = false;
    this.allowsCharacterScreen = false;
    this.allowsJournal = false;
    this.placeTopButtons();
    this.room = new PracticeRoom();
    this.options = new PracticeOptions();
    this.realTime = 0;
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

  get comesClose() {
    return false;
  }

  loseFocus() {}

  saveProgress() {}

  startDying() {
    this.player.heal(this.player.maxHp);
    this.projectiles = [];
  }

  sceneSteps() {
    return [];
  }

  updatePracticeHp(clock) {
    if (this.player.hp < this.lastHp) this.lastDamageClock = clock;
    if (this.player.hp < this.player.maxHp && clock - this.lastDamageClock >= CONFIG.tutorial.hpRefillDelay) this.player.heal(this.player.maxHp);
    this.lastHp = this.player.hp;
  }

  updateRealtime(realDt) {
    super.updateRealtime(realDt);
    this.realTime += realDt;
  }

  renderRunInfo() {}

  renderTimingOverlay(ctx) {
    ctx.save();
    this.camera.apply(ctx);
    TimingOverlay.render(ctx, this.enemies);
    ctx.restore();
  }
}
