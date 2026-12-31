import { CombatState } from './CombatState.js';
import { PlayView } from '../systems/PlayView.js';
import { WorldTrip } from '../systems/WorldTrip.js';
import { CONFIG } from '../data/config.js';
import { LOADING_TEXT } from '../data/loading.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { Boss } from '../entities/Boss.js';
import { ProgressBar } from '../ui/ProgressBar.js';
import { BossPanel } from '../ui/BossPanel.js';
import { OutlinedText } from '../ui/OutlinedText.js';
import { WorldMeter } from '../ui/WorldMeter.js';
import { ZenNote } from '../ui/ZenNote.js';
import { WorldPortal } from '../effects/WorldPortal.js';
import { BossIntro } from '../cinematics/BossIntro.js';
import { BossOutro } from '../cinematics/BossOutro.js';
import { Backstage } from '../cinematics/worldEnd/Backstage.js';
import { WorldEnd } from '../cinematics/worldEnd/WorldEnd.js';
import { EndingDirector } from '../cinematics/ending/EndingDirector.js';
import { MorningSet } from '../cinematics/morning/MorningSet.js';
import { EndingStage } from '../cinematics/ending/EndingStage.js';
import { SpokenLine } from '../cinematics/SpokenLine.js';
import { REMATCH_SCENES } from '../data/ending.js';
import { ZEN_LINES, ZEN_SPEECH } from '../data/zenLines.js';
import { Companion } from '../entities/Companion.js';
import { BondSystem } from '../systems/BondSystem.js';
import { BossFocusSystem } from '../systems/BossFocusSystem.js';
import { ClassSystem } from '../systems/ClassSystem.js';
import { MercyWait } from '../cinematics/MercyWait.js';
import { STORY_BLOSSOM } from '../data/items.js';
import { StoryProgress } from '../systems/StoryProgress.js';
import { SkyBreakScene } from '../cinematics/SkyBreakScene.js';
import { OpenSky } from '../render/zen/OpenSky.js';
import { CarryOut } from '../cinematics/CarryOut.js';
import { MERCY, ROOM_FLOWERS } from '../data/storyScenes.js';
import { FlowerRenderer } from '../render/FlowerRenderer.js';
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
    this.heavens = null;
    this.sky = null;
    this.barFillStart = Infinity;
    this.boss = null;
    this.crystalGained = false;
    this.ending = null;
    this.endingHeld = false;
    this.morning = new MorningSet();
    this.mercy = null;
    this.keepsakeGained = false;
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
    if (snapshot) {
      SnapshotSystem.restoreBoss(this.boss, snapshot.boss);
      this.map.resolveCircle(this.boss);
    }
    const last = StoryProgress.lastFight(this.game.run);
    this.boss.peaceful = this.game.run.story.ended && !last;
    this.boss.leastHp = last ? this.boss.maxHp * MERCY.floor : 0;
    this.mercy = null;
    this.player.unarmed = false;
    this.boss.expression.snap(this.player);
    this.ending = null;
    this.plea = null;
    this.pleaded = this.boss.phase === 2;
    this.sky = null;
    this.heavens = this.boss.styled ? new OpenSky(this.room) : null;
    if (this.skyWaits) this.openSky();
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
    const morning = this.leadsToMorning ? this.morning.steps(this.game, this.game.run) : [];
    return [...this.fightSteps(), ...morning, ...this.ultimateSteps()];
  }

  sceneSteps() {
    const { ultimate } = this.boss;
    const last = ultimate && !ultimate.used ? this.backstage.steps(this) : [];
    const morning = this.leadsToMorning ? this.morning.steps(this.game, this.game.run) : [];
    return [...last, ...morning, ...super.sceneSteps()];
  }

  get leadsToMorning() {
    const { run } = this.game;
    return this.boss.peaceful || StoryProgress.lastFight(run);
  }

  fightSteps() {
    const { ultimate } = this.boss;
    if (!ultimate) return this.buildSteps();
    const repair = ultimate.used ? [() => { this.floor = this.backstage.floor(this); }] : [];
    return [...this.buildSteps(), () => { this.heavens.picture.getContext('2d'); }, ...this.backstage.steps(this), ...repair];
  }

  get skyWaits() {
    const { boss, player, sky } = this;
    return !sky && this.heavens !== null && boss.phase === 2 && boss.alive && player.alive && !this.mercy;
  }

  get skyCanBreak() {
    const { boss, player } = this;
    return !boss.script && !boss.held && ['chasing', 'recovery'].includes(boss.state) && !player.captor && !player.forcedMove && !this.ultimateScene && !this.skillCast && !this.dying && !this.rescue;
  }

  openSky() {
    this.sky = this.heavens;
  }

  get worldEndReady() {
    return this.backstage.ready;
  }

  get worldEndPromised() {
    return this.backstage.promised;
  }

  hurryWorldEnd() {
    this.backstage.hurry();
  }

  get worldEnd() {
    return this.ultimateScene instanceof WorldEnd ? this.ultimateScene : null;
  }

  warnOfWorldEnd(time) {
    this.backstage.warn(this, time);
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
    this.backstage.hushWarning();
    this.worldEnd?.halt();
    if (this.ending) {
      this.endingHeld = true;
      this.ending.stage.hush();
    }
    super.pause();
  }

  loseFocus() {
    if (this.ending && !this.paused) this.pause();
    else super.loseFocus();
  }

  get holdsScore() {
    return this.paused && this.ending !== null;
  }

  get beds() {
    return this.paused ? {} : this.ending?.beds ?? {};
  }

  loadInfo() {
    const { run, tutorialProgress } = this.game;
    const { simpleMode } = tutorialProgress;
    return { title: CONFIG.bossRoom.title, subtitle: TutorialText.pick(LOADING_TEXT.boss, simpleMode), theme: 'arena', place: 'boss', difficulty: run.difficulty, simple: simpleMode, minTime: CONFIG.loading.shortTime };
  }

  snapshot() {
    const map = this.game.states.Map;
    if (!this.boss.alive || this.mercy?.laid) return map.snapshot(this.player, true);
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

  hudAlpha() {
    if (this.dying?.effect instanceof CarryOut) return this.dying.effect.hudAlpha;
    return this.mercy ? this.mercy.hudAlpha : super.hudAlpha();
  }

  get soundscape() {
    return this.ending || this.mercy ? null : super.soundscape;
  }

  exit() {
    super.exit();
    if (this.ending) {
      this.ending.dispose();
      this.morning.free();
      this.game.sharpen(1);
    }
    this.ending = null;
    this.endingHeld = false;
    if (!this.mercy) return;
    this.mercy = null;
    this.player.unarmed = false;
    this.companion.puppet = null;
    this.stopSound('endingWind');
  }

  stepAway() {
    this.game.sharpen(1);
    if (this.mercy) this.stopSound('endingWind');
  }

  comeBack() {
    if (this.mercy && !this.ending) this.startSound('endingWind');
  }

  update(dt) {
    if (!this.mercy) {
      super.update(dt);
      return;
    }
    const { input } = this.game;
    if (!this.mercy.laying && (input.wasPressed('Escape') || this.wantsPause(input))) {
      this.pause();
      return;
    }
    if (!this.mercy.laying) {
      this.queueBook(input);
      if (this.openQueuedBook()) return;
    }
    this.mercy.update(dt, input.play);
    if (!this.mercy.laying) this.camera.follow(this.cameraTarget(), this.map, CONFIG.mapVisuals.cameraEdgeMargin);
    if (this.mercy.finished) this.startEnding();
  }

  get framed() {
    return super.framed || Boolean(this.mercy?.laying);
  }

  cameraTarget() {
    const { look } = this.playView;
    const { viewPoint } = this.player;
    return { x: viewPoint.x + look.x, y: viewPoint.y + look.y };
  }

  get looksAhead() {
    return PlayView.on;
  }

  get cinematic() {
    return this.staged || super.cinematic;
  }

  get someoneSpeaks() {
    return super.someoneSpeaks || this.plea !== null || this.mercy !== null;
  }

  get touchAction() {
    return this.mercy !== null && this.mercy.promptAlpha > 0;
  }

  get touchMode() {
    return this.worldEnd && !this.paused ? 'parry' : super.touchMode;
  }

  get touchTaps() {
    return this.worldEnd && !this.paused ? [CONFIG.skillCluster.icons.defend.input] : [];
  }

  updateCinematic(realDt) {
    if (!this.staged) {
      if (this.worldEnd && this.game.input.wasPressed('Escape')) this.pause();
      else super.updateCinematic(realDt);
      return;
    }
    if (this.ending) {
      if (this.game.input.wasPressed('Escape')) this.pause();
      else if (this.game.input.wasPressed(CONFIG.bossIntro.skip.key)) this.ending.skip();
      return;
    }
    if (this.outro.playing) {
      if (this.game.input.wasPressed(CONFIG.bossIntro.skip.key)) this.outro.skip();
      return;
    }
    this.queueBook(this.game.input);
    if (this.game.input.wasPressed(CONFIG.bossIntro.skip.key)) this.intro.skip();
  }

  updateRealtime(realDt) {
    if (this.ending) {
      if (!this.paused) this.updateEnding(realDt);
      return;
    }
    if (this.boss.ultimate) this.backstage.tend(this);
    this.intro.update(realDt);
    this.focus.updateRealtime(realDt, this.game.time, this.camera, this.room);
    super.updateRealtime(realDt);
    this.floor?.update(realDt);
    this.sky?.update(realDt);
    this.meter.update(realDt, this.boss.ultimate);
    this.outro.update(realDt);
  }

  updateEnding(realDt) {
    this.game.sharpen(this.morning.sharpness);
    if (this.endingHeld) {
      this.endingHeld = false;
      this.ending.stage.wake();
    }
    this.ending.update(realDt);
    if (!this.ending.finished) return;
    this.game.run.story.morning = true;
    this.game.saveRun();
    this.game.changeState('End', { result: 'win', player: this.player, fadesIn: true, crystalGained: this.crystalGained, trueEnding: true });
  }

  startEnding({ armed = false, ...options } = {}) {
    const { run, tutorialProgress } = this.game;
    this.clearTimeEffects();
    this.ending = new EndingDirector(new EndingStage({
      classId: run.classId,
      path: this.player.path,
      run,
      simple: tutorialProgress.simpleMode,
      crystal: this.crystalGained,
      keepsake: this.keepsakeGained,
      canSkip: run.story.morning,
      armed,
      morning: this.morning,
      sound: (name) => this.sound(name),
      startSound: (name) => this.startSound(name),
      stopSound: (name) => this.stopSound(name),
    }), options);
  }

  claimVictory() {
    this.game.run.markBossDefeated();
    this.strengthenBond('zen', this.game.run.difficulty);
    this.crystalGained = ClassSystem.claimCrystals(this.game.run, this.player) > 0;
  }

  winGently() {
    const { run } = this.game;
    this.player.title?.count('kills');
    this.claimVictory();
    run.story.laidDown = true;
    run.story.ended = true;
    this.keepsakeGained = BondSystem.keep(run, 'zen');
    this.player.inventory.remove(STORY_BLOSSOM.id);
    this.game.saveRun();
  }

  get score() {
    return this.ending ? this.ending.score : super.score;
  }

  startDying() {
    this.backstage.hushWarning();
    const { boss } = this;
    if (!boss.alive) {
      super.startDying();
      return;
    }
    const { story, difficulty, maxDifficulty } = this.game.run;
    const again = story.carried > 0;
    story.carried++;
    if (difficulty >= maxDifficulty) story.tell('fallen');
    super.startDying();
    boss.settle();
    this.dying.effect = new CarryOut(this.dying.effect, this, again);
    this.dying.waited = CONFIG.deathEffects.player.endDelay;
  }

  updateDying(dt, clock) {
    const { effect } = this.dying;
    if (!(effect instanceof CarryOut)) super.updateDying(dt, clock);
    else if (this.game.input.wasPressed(CONFIG.bossIntro.skip.key)) effect.skip();
  }

  onPlayerDefeated() {
    this.dying = null;
    this.sound('defeat');
    this.game.changeState('End', { result: 'loss', fadesIn: true });
  }

  updatePlea(dt) {
    const { boss, player } = this;
    if (!this.pleaded && boss.alive && player.alive && boss.grieving && !boss.ultimate?.casting && !this.ultimateScene && boss.state !== 'windup' && !this.skyWaits) {
      this.pleaded = true;
      this.plea = new SpokenLine(ZEN_LINES.plea, { simple: this.game.tutorialProgress.simpleMode, onWord: () => this.sound('zenWord') });
    }
    this.plea?.update(dt);
    if (this.plea?.finished) this.plea = null;
  }

  renderPlea(ctx) {
    const speech = this.mercy ? this.mercy.speech : this.plea;
    if (!speech || !this.boss.alive) return;
    const { size, offset, top } = ZEN_SPEECH.near;
    const { x, y, radius } = this.boss;
    const above = y - radius - offset;
    speech.render(ctx, x, above > top ? above : y + radius + offset, size);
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
    this.playView.zoom = 1;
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
    this.player.renderFeedback(ctx, clock);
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
      if (this.paused) this.renderPaused(ctx);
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

  canOpenBooks() {
    return !this.intro.playing && !this.intro.fadingIn;
  }

  onEnemyDefeated(enemy) {
    super.onEnemyDefeated(enemy);
    if (enemy !== this.boss) return;
    this.claimVictory();
    this.game.saveRun();
    this.projectiles = [];
    if (!this.player.alive) return;
    if (this.ultimateScene) this.endUltimate();
    this.stopStunLoop();
    this.stopSound('charge');
    this.player.resetMotion();
    this.game.setPointer(false);
    this.outro.start(enemy, this.crystalGained, this.boss.peaceful || WorldTrip.waits(this.game.run));
  }

  openGate() {
    this.locked = false;
    this.sound('portalOpen');
  }

  onOutroFinished() {
    if (WorldTrip.waits(this.game.run)) {
      WorldTrip.begin(this.game, this.player, this.crystalGained);
      return;
    }
    if (this.outro.leadsOn) {
      this.startEnding({ scenes: REMATCH_SCENES, armed: true });
      return;
    }
    this.game.changeState('End', { result: 'win', player: this.player, fadesIn: true, crystalGained: this.crystalGained });
  }

  updateArea(dt, clock) {
    if (this.staged) return;
    if (this.boss.leastHp > 0 && MercyWait.begins(this)) {
      this.plea = null;
      this.mercy = new MercyWait(this);
      this.mercy.start();
      this.game.saveRun();
      return;
    }
    if (this.skyWaits && this.skyCanBreak) {
      this.playScene(new SkyBreakScene(this));
      return;
    }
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
    this.sky?.render(ctx);
    this.floor?.render(ctx);
    this.boss.skills.allFour?.renderFloor(ctx, room);
    FlowerRenderer.row(ctx, ROOM_FLOWERS.x, ROOM_FLOWERS.y, this.game.run.story.ended ? 5 : 4, ROOM_FLOWERS);
    WorldPortal.render(ctx, spot, gateScene.gateOpening(), time, gateScene.gateTheme);
    if (this.locked) WorldPortal.renderSeal(ctx, spot, time, gateScene.sealOpacity());
    this.mercy?.renderWorld(ctx);
    if (!this.locked || this.staged || this.mercy) return;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    OutlinedText.render(ctx, 'LOCKED', spot.x, room.height - this.lockLabelBottom, lockLabel.size);
  }

  get lockLabelBottom() {
    const { bottom } = CONFIG.bossRoom.lockLabel;
    return bottom > CONFIG.hud.healthBar.bottom ? bottom + this.stackBar.height : bottom;
  }

  get showsCanopy() {
    return !this.sky && super.showsCanopy;
  }

  renderLabels(ctx) {
    this.boss.renderLabels(ctx, this);
    ZenNote.render(ctx, this.boss, this.game.tutorialProgress.simpleMode);
    this.renderPlea(ctx);
  }

  renderTraveler(ctx, clock) {
    WorldPortal.renderTraveler(ctx, this.player, this.gateScene.presence(), clock, this.gateScene.gateTheme);
  }

  renderScreenTint(ctx) {
    this.focus.renderScreen(ctx);
    this.mercy?.renderScreen(ctx);
  }

  renderOverlay(ctx, clock) {
    if (!this.boss.alive) return;
    const bar = CONFIG.bossRoom.bossHpBar;
    this.bossBar.render(ctx, Math.min(this.boss.hp / this.boss.maxHp, this.barFill(clock)), '');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    OutlinedText.render(ctx, BossPanel.label(bar.label, this.boss), CONFIG.canvas.width / 2, bar.y - bar.labelGap, bar.labelSize);
    this.meter.render(ctx);
  }
}
