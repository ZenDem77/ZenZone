import { CombatState } from './CombatState.js';
import { CONFIG } from '../data/config.js';
import { LOADING_TEXT } from '../data/loading.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { Boss } from '../entities/Boss.js';
import { ProgressBar } from '../ui/ProgressBar.js';
import { OutlinedText } from '../ui/OutlinedText.js';
import { WorldMeter } from '../ui/WorldMeter.js';
import { ZenNote } from '../ui/ZenNote.js';
import { WorldPortal } from '../effects/WorldPortal.js';
import { BossIntro } from '../cinematics/BossIntro.js';
import { BossOutro } from '../cinematics/BossOutro.js';
import { Backstage } from '../cinematics/worldEnd/Backstage.js';
import { WorldEnd } from '../cinematics/worldEnd/WorldEnd.js';
import { EndingDirector } from '../cinematics/ending/EndingDirector.js';
import { EndingStage } from '../cinematics/ending/EndingStage.js';
import { SpokenLine } from '../cinematics/SpokenLine.js';
import { BOSS_PHASE } from '../data/dungeonBosses.js';
import { ZEN_LINES, ZEN_SPEECH } from '../data/zenLines.js';
import { Companion } from '../entities/Companion.js';
import { BondSystem } from '../systems/BondSystem.js';
import { BossFocusSystem } from '../systems/BossFocusSystem.js';
import { ClassSystem } from '../systems/ClassSystem.js';
import { SnapshotSystem } from '../systems/SnapshotSystem.js';

export class BossRoomState extends CombatState {
  constructor(game) {
    super(game, CONFIG.bossRoom);
    this.blocksLeveling = true;
    this.room = CONFIG.bossRoom;
    const bar = CONFIG.bossRoom.bossHpBar;
    this.bossBar = new ProgressBar(CONFIG.canvas.width / 2, bar.y, bar.width, bar.height, CONFIG.theme.bossBar);
    this.intro = new BossIntro(this);
    this.outro = new BossOutro(this);
    this.focus = new BossFocusSystem();
    this.backstage = new Backstage();
    this.meter = new WorldMeter();
    this.floor = null;
    this.barFillStart = Infinity;
    this.boss = null;
    this.crystalGained = false;
    this.ending = null;
    this.plea = null;
    this.pleaded = false;
    this.locked = true;
    this.autosaves = true;
    this.showsGuide = true;
  }

  enter(params) {
    const { snapshot } = params;
    this.player = params.player;
    this.player.resetMotion();
    this.player.x = this.room.playerSpawn.x;
    this.player.y = this.room.playerSpawn.y;
    if (snapshot) SnapshotSystem.restorePlayer(this.player, snapshot.player, this.game.clock);
    this.boss = new Boss(this.room.bossSpawn.x, this.room.bossSpawn.y, this.game.run.difficulty);
    if (snapshot) SnapshotSystem.restoreBoss(this.boss, snapshot.boss);
    this.boss.peaceful = this.game.run.story.ended;
    this.boss.expression.snap(this.player);
    this.ending = null;
    this.plea = null;
    this.pleaded = this.boss.hp <= this.boss.maxHp * BOSS_PHASE.at;
    this.enemies = [this.boss];
    this.floor = null;
    this.meter.reset();
    this.locked = true;
    this.outro.reset();
    this.barFillStart = Infinity;
    this.focus.reset();
    this.resetCombat();
    this.autosaveTimer = 0;
    this.intro.start(this.boss, snapshot ? null : BossIntro.linesFor(this.game.run));
    if (snapshot) this.intro.finish(true);
  }

  loadSteps() {
    const { ultimate } = this.boss;
    if (!ultimate) return this.buildSteps();
    const repair = ultimate.used ? [() => { this.floor = this.backstage.floor(this); }] : [];
    return [...this.buildSteps(), ...this.backstage.steps(this), ...repair];
  }

  get worldEndReady() {
    return this.backstage.ready;
  }

  get worldEnd() {
    return this.ultimateScene instanceof WorldEnd ? this.ultimateScene : null;
  }

  startWorldEnd(ultimate) {
    this.holdFight();
    this.ultimateScene = this.backstage.open(this, ultimate);
  }

  cancelWorldEnd() {
    const { worldEnd } = this;
    if (!worldEnd || worldEnd.landed) return;
    worldEnd.halt();
    this.boss.ultimate.abandon(this);
    this.endUltimate();
  }

  pause() {
    this.worldEnd?.halt();
    super.pause();
  }

  loadInfo() {
    const { run, tutorialProgress } = this.game;
    const { simpleMode } = tutorialProgress;
    return { title: CONFIG.bossRoom.title, subtitle: TutorialText.pick(LOADING_TEXT.boss, simpleMode), theme: 'arena', place: 'boss', difficulty: run.difficulty, simple: simpleMode, minTime: CONFIG.loading.shortTime };
  }

  snapshot() {
    const map = this.game.states.Map;
    if (!this.boss.alive) return map.snapshot(this.player, true);
    return {
      area: 'bossRoom',
      player: SnapshotSystem.capturePlayer(this.player, this.game.clock, this.intro.playing ? this.intro.playerHome : this.player),
      map: map.snapshotWorld(),
      boss: SnapshotSystem.captureBoss(this.boss),
    };
  }

  get gameSpeed() {
    return this.focus.timeScale;
  }

  focusScale() {
    return this.focus.timeScale;
  }

  clearTimeEffects() {
    super.clearTimeEffects();
    this.focus.reset();
  }

  get staged() {
    return this.intro.playing || this.outro.playing || this.ending !== null;
  }

  get soundscape() {
    return this.ending ? null : super.soundscape;
  }

  exit() {
    this.ending?.dispose();
    this.ending = null;
  }

  get cinematic() {
    return this.staged || super.cinematic;
  }

  updateCinematic(realDt) {
    if (!this.staged) {
      if (this.worldEnd && this.game.input.wasPressed('Escape')) this.pause();
      else super.updateCinematic(realDt);
      return;
    }
    if (this.ending) {
      if (this.game.input.wasPressed(CONFIG.bossIntro.skip.key)) this.ending.skip();
      return;
    }
    if (this.outro.playing) {
      if (this.game.input.wasPressed(CONFIG.bossIntro.skip.key)) this.outro.skip();
      return;
    }
    if (this.wantsCharacterScreen(this.game.input)) this.characterQueued = true;
    if (this.game.input.wasPressed(CONFIG.bossIntro.skip.key)) this.intro.skip();
  }

  updateRealtime(realDt) {
    if (this.ending) {
      this.updateEnding(realDt);
      return;
    }
    if (this.boss.ultimate) this.backstage.tend(this);
    this.intro.update(realDt);
    this.focus.updateRealtime(realDt, this.game.time, this.camera, this.room);
    super.updateRealtime(realDt);
    this.floor?.update(realDt);
    this.meter.update(realDt, this.boss.ultimate);
    this.outro.update(realDt);
  }

  updateEnding(realDt) {
    this.ending.update(realDt);
    if (!this.ending.finished) return;
    this.game.changeState('End', { result: 'win', player: this.player, fadesIn: true, crystalGained: this.crystalGained, trueEnding: true });
  }

  startEnding() {
    const { run, tutorialProgress } = this.game;
    run.story.ended = true;
    const keepsake = BondSystem.keep(run, 'zen');
    this.game.saveRun();
    this.clearTimeEffects();
    this.ending = new EndingDirector(new EndingStage({
      classId: run.classId,
      path: this.player.path,
      run,
      simple: tutorialProgress.simpleMode,
      crystal: this.crystalGained,
      keepsake,
      sound: (name) => this.sound(name),
      startSound: (name) => this.startSound(name),
      stopSound: (name) => this.stopSound(name),
    }));
  }

  get endsTruly() {
    const { run } = this.game;
    return run.difficulty >= run.maxDifficulty && !run.story.ended && BondSystem.trueEndingReady(run);
  }

  updateDyingRealtime(realDt) {
    if (this.boss.alive) this.boss.mourn(this.player, realDt);
    super.updateDyingRealtime(realDt);
  }

  updatePlea(dt) {
    const { boss, player } = this;
    if (!this.pleaded && boss.alive && player.alive && boss.grieving && !boss.ultimate?.casting && !this.ultimateScene && boss.state !== 'windup') {
      this.pleaded = true;
      this.plea = new SpokenLine(ZEN_LINES.plea, { simple: this.game.tutorialProgress.simpleMode, onWord: () => this.sound('zenWord') });
    }
    this.plea?.update(dt);
    if (this.plea?.finished) this.plea = null;
  }

  renderPlea(ctx) {
    if (!this.plea || !this.boss.alive) return;
    const { size, offset, top } = ZEN_SPEECH.near;
    const { x, y, radius } = this.boss;
    const above = y - radius - offset;
    this.plea.render(ctx, x, above > top ? above : y + radius + offset, size);
  }

  renderGuest(ctx) {
    if (!Companion.isHere(this) || (!Companion.isShown(this) && !this.companion.puppet)) return;
    ctx.save();
    ctx.globalAlpha = this.gateScene.presence();
    this.companion.render(ctx, this);
    ctx.restore();
  }

  startBattle() {
    const { clock } = this.game;
    this.boss.dormantUntil = clock + CONFIG.boss.bossStartGraceTime;
    this.boss.hitFlashUntil = clock + CONFIG.boss.startFlashDuration;
    this.barFillStart = clock;
  }

  barFill(clock) {
    return Math.min(1, Math.max(0, (clock - this.barFillStart) / CONFIG.boss.bossStartGraceTime));
  }

  renderOutro(ctx) {
    const clock = this.game.clock + this.outro.time;
    ctx.save();
    this.camera.apply(ctx);
    this.map.render(ctx, this.camera, this.gateScene.presence() < 1 ? [] : [this.player]);
    this.renderArea(ctx);
    this.renderTraveler(ctx, clock);
    this.outro.renderWorld(ctx);
    this.renderGuest(ctx);
    this.effects.renderWorld(ctx);
    this.damageNumbers.render(ctx);
    ctx.restore();
    ctx.save();
    ctx.globalAlpha = this.outro.hudAlpha();
    if (ctx.globalAlpha > 0) this.renderHudLayer(ctx, clock);
    ctx.restore();
    this.outro.renderScreen(ctx);
  }

  render(ctx) {
    if (this.ending) {
      this.ending.render(ctx);
      return;
    }
    if (this.outro.playing) {
      this.renderOutro(ctx);
      return;
    }
    if (!this.intro.playing) {
      super.render(ctx);
      return;
    }
    const clock = this.game.clock + this.intro.time;
    ctx.save();
    this.camera.apply(ctx);
    this.map.render(ctx, this.camera, this.gateScene.presence() < 1 ? [] : [this.player]);
    this.renderArea(ctx);
    this.renderTraveler(ctx, clock);
    this.intro.renderWorld(ctx);
    this.renderGuest(ctx);
    this.effects.renderWorld(ctx);
    ctx.restore();
    ctx.save();
    ctx.globalAlpha = this.intro.hudAlpha();
    this.renderHudLayer(ctx, clock);
    ctx.restore();
    this.intro.renderScreen(ctx);
  }

  renderUnderPause(ctx) {
    if (this.intro.fadingIn) this.intro.renderScreen(ctx);
  }

  canShowGuide() {
    return false;
  }

  canOpenCharacterScreen() {
    return !this.intro.playing && !this.intro.fadingIn;
  }

  onEnemyDefeated(enemy) {
    super.onEnemyDefeated(enemy);
    if (enemy !== this.boss) return;
    this.game.run.markBossDefeated();
    this.strengthenBond('zen', this.game.run.difficulty);
    this.crystalGained = ClassSystem.claimCrystals(this.game.run, this.player) > 0;
    const { endsTruly } = this;
    this.game.saveRun();
    this.projectiles = [];
    if (!this.player.alive) return;
    if (this.ultimateScene) this.endUltimate();
    this.stopStunLoop();
    this.stopSound('charge');
    this.player.resetMotion();
    this.game.setPointer(false);
    if (endsTruly) this.startEnding();
    else this.outro.start(enemy, this.crystalGained);
  }

  openGate() {
    this.locked = false;
    this.sound('portalOpen');
  }

  onOutroFinished() {
    this.game.changeState('End', { result: 'win', player: this.player, fadesIn: true, crystalGained: this.crystalGained });
  }

  updateArea(dt, clock) {
    if (this.staged) return;
    this.updatePlea(dt);
    this.focus.update(this, clock);
  }

  get gateScene() {
    return this.outro.playing ? this.outro : this.intro;
  }

  renderArea(ctx) {
    const { gateScene, room } = this;
    const { lockLabel } = CONFIG.bossRoom;
    const spot = WorldPortal.spot(room);
    const time = this.staged ? gateScene.time : this.game.clock;
    this.floor?.render(ctx);
    WorldPortal.render(ctx, spot, gateScene.gateOpening(), time, gateScene.gateTheme);
    if (this.locked) WorldPortal.renderSeal(ctx, spot, time, gateScene.sealOpacity());
    this.renderPlea(ctx);
    if (!this.locked || this.staged) return;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    OutlinedText.render(ctx, 'LOCKED', spot.x, room.height - lockLabel.bottom, lockLabel.size);
  }

  renderLabels(ctx) {
    this.boss.renderLabels(ctx, this);
    ZenNote.render(ctx, this.boss, this.game.tutorialProgress.simpleMode);
  }

  renderTraveler(ctx, clock) {
    WorldPortal.renderTraveler(ctx, this.player, this.gateScene.presence(), clock, this.gateScene.gateTheme);
  }

  renderScreenTint(ctx) {
    this.focus.renderScreen(ctx);
  }

  renderOverlay(ctx, clock) {
    if (!this.boss.alive) return;
    const bar = CONFIG.bossRoom.bossHpBar;
    this.bossBar.render(ctx, Math.min(this.boss.hp / this.boss.maxHp, this.barFill(clock)), '');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    OutlinedText.render(ctx, bar.label, CONFIG.canvas.width / 2, bar.y - bar.labelGap, bar.labelSize);
    this.meter.render(ctx);
  }
}
