import { State } from './State.js';
import { SKILL_READY_SOUNDS } from '../data/sounds.js';
import { bookOf } from '../data/scrollBooks.js';
import { Glide } from '../systems/Glide.js';
import { StillWorld } from '../render/StillWorld.js';
import { FootstepSystem } from '../systems/FootstepSystem.js';
import { TopLabel } from '../ui/TopLabel.js';
import { UiSounds } from '../ui/UiSounds.js';
import { CONFIG } from '../data/config.js';
import { StatSystem } from '../systems/StatSystem.js';
import { CueFocusSystem } from '../systems/CueFocusSystem.js';
import { OutlinedText } from '../ui/OutlinedText.js';
import { GameMap } from '../world/GameMap.js';
import { Camera } from '../world/Camera.js';
import { ProgressBar } from '../ui/ProgressBar.js';
import { ClassSystem } from '../systems/ClassSystem.js';
import { LevelSystem } from '../systems/LevelSystem.js';
import { EffectsSystem } from '../systems/EffectsSystem.js';
import { PauseMenu } from '../ui/PauseMenu.js';
import { SceneMode } from '../systems/SceneMode.js';
import { DamageSystem } from '../systems/DamageSystem.js';
import { CalloutText } from '../effects/CalloutText.js';
import { GoldImpactEffect } from '../effects/GoldImpactEffect.js';
import { DamageNumberSystem } from '../effects/DamageNumberSystem.js';
import { ReachIndicator } from '../ui/ReachIndicator.js';
import { VignetteEffect } from '../effects/VignetteEffect.js';
import { DeathEffectSystem } from '../systems/DeathEffectSystem.js';
import { WaterSystem } from '../systems/WaterSystem.js';
import { DropSystem } from '../systems/DropSystem.js';
import { InventoryDebugView } from '../ui/InventoryDebugView.js';
import { SkillCluster } from '../ui/SkillCluster.js';
import { TutorialHub } from '../tutorial/TutorialHub.js';
import { PathfindingSystem } from '../systems/PathfindingSystem.js';
import { CharacterScreen } from '../ui/character/CharacterScreen.js';
import { Journal } from '../ui/character/Journal.js';
import { TopButton } from '../ui/TopButton.js';
import { TOP_GLYPHS } from '../data/topGlyphs.js';
import { JournalNews } from '../systems/JournalNews.js';
import { LevelBadge } from '../ui/LevelBadge.js';
import { ShieldOutline } from '../ui/ShieldOutline.js';
import { SpilledBar } from '../ui/SpilledBar.js';
import { StackBar } from '../ui/stacks/StackBar.js';
import { SurgeRing } from '../ui/SurgeRing.js';
import { TitleCard } from '../ui/TitleCard.js';
import { StatusBar } from '../ui/StatusBar.js';
import { UltimateHint } from '../ui/UltimateHint.js';
import { Luck } from '../systems/Luck.js';
import { LuckLeaf } from '../render/LuckLeaf.js';
import { StatusSystem } from '../systems/StatusSystem.js';
import { NoticeBanner } from '../ui/NoticeBanner.js';
import { GuideTarget } from '../guide/GuideTarget.js';
import { PlayerSoulDeath } from '../effects/PlayerSoulDeath.js';
import { PoisonBubbles } from '../effects/PoisonBubbles.js';
import { PoisonPart } from '../ui/PoisonPart.js';
import { SkillCast } from '../cinematics/casts/SkillCast.js';
import { UltimateCinematic } from '../cinematics/ultimates/UltimateCinematic.js';
import { Companion } from '../entities/Companion.js';
import { MemoryScene } from '../cinematics/MemoryScene.js';
import { BannerScene } from '../cinematics/BannerScene.js';
import { DawnScene } from '../cinematics/DawnScene.js';
import { GrinScene } from '../cinematics/GrinScene.js';
import { TotemScene } from '../cinematics/TotemScene.js';
import { MEMORY, MEMORY_DELAY } from '../data/storyScenes.js';
import { COMPANION_TEXT } from '../data/companionText.js';
import { BOND } from '../data/companion.js';
import { BondSystem } from '../systems/BondSystem.js';
import { ItemUseSystem } from '../systems/ItemUseSystem.js';
import { PAUSE_TEXT } from '../data/menuText.js';
import { SCENE_TEXT } from '../data/sceneText.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { Song } from '../systems/Song.js';
import { ScreenFlashEffect } from '../effects/ScreenFlashEffect.js';
import { TOUCH } from '../data/touch.js';
import { RESIDENT_RULES } from '../data/settlements.js';
import { TouchTargets } from '../systems/TouchTargets.js';
import { TouchMode } from '../systems/TouchMode.js';
import { PauseButton } from '../ui/PauseButton.js';
import { ScrollGlow } from '../ui/ScrollGlow.js';
import { ScreenFit } from '../systems/ScreenFit.js';
import { PhoneSizes } from '../systems/PhoneSizes.js';
import { ClearSpot } from '../ui/ClearSpot.js';
import { PlayView } from '../systems/PlayView.js';
const RESCUE_SCENES = { totem: TotemScene, notDoneYet: GrinScene, secondDawn: DawnScene, lastOneStanding: BannerScene };

export class CombatState extends State {
  constructor(game, areaConfig) {
    super(game);
    this.loadArea(areaConfig);
    this.cueFocus = new CueFocusSystem();
    this.camera = new Camera(CONFIG.canvas.width, CONFIG.canvas.height);
    this.playView = new PlayView(this.camera);
    const { width, height } = CONFIG.canvas;
    const bar = CONFIG.hud.healthBar;
    this.healthBar = new ProgressBar(width / 2, height - bar.bottom - bar.height, bar.width, bar.height, CONFIG.theme.healthBar, bar.low);
    this.levelBadge = new LevelBadge();
    this.notice = new NoticeBanner(CONFIG.save.updateNotice);
    this.skillCluster = new SkillCluster();
    this.shieldOutline = new ShieldOutline(this.healthBar);
    this.spilledBar = new SpilledBar();
    this.stackBar = new StackBar(this.healthBar);
    this.titleCard = new TitleCard();
    this.statusBar = new StatusBar(this.healthBar.centerX - bar.width / 2, this.healthBar.y);
    this.ultimateHint = new UltimateHint();
    this.pointerOverUi = false;
    this.tracksPlaytime = true;
    this.autosaves = false;
    this.autosaveTimer = 0;
    this.showsTopButtons = true;
    this.pauseButton = new PauseButton();
    this.characterButton = new TopButton(TOP_GLYPHS.person);
    this.journalButton = new TopButton(TOP_GLYPHS.book);
    this.placeTopButtons();
    this.scrollGlow = new ScrollGlow();
    this.characterScreen = new CharacterScreen();
    this.journal = new Journal();
    this.queuedBook = null;
    this.allowsCharacterScreen = true;
    this.allowsJournal = true;
    this.showsGuide = false;
    this.observesGuide = false;
    this.pausedBeforeGuide = false;
    this.hub = new TutorialHub(game.tutorialProgress);
    this.hubOpen = false;
    this.paused = false;
    this.pauseMenu = new PauseMenu(game);
    this.stillWorld = new StillWorld();
    this.effects = new EffectsSystem();
    this.damageNumbers = new DamageNumberSystem(this.camera);
    this.deathEffects = new DeathEffectSystem();
    this.reachIndicator = new ReachIndicator();
    this.showsReachIndicator = true;
    this.player = null;
    this.enemies = [];
    this.projectiles = [];
    this.fadingProjectiles = [];
    this.dying = null;
    this.ultimateScene = null;
    this.footsteps = new FootstepSystem();
    this.drops = new DropSystem();
    this.skillCast = null;
    this.slow = { startedAt: -Infinity, until: -Infinity, factor: 1, focus: null };
    this.companion = new Companion();
    this.showsCompanion = true;
    this.storyScene = null;
    this.rescue = null;
    this.queuedItem = null;
    this.queuedMemory = null;
    this.bondNews = null;
    this.memoryWait = MEMORY_DELAY;
  }

  get someoneSpeaks() {
    return this.storyScene !== null;
  }

  get keepsInput() {
    return this.ultimateScene?.keepsInput ?? this.storyScene?.keepsInput ?? false;
  }

  get cinematic() {
    return this.storyScene !== null || this.ultimateScene !== null;
  }

  get score() {
    return this.storyScene?.score ?? null;
  }

  get hushed() {
    return this.storyScene?.hushed ?? false;
  }

  get storySong() {
    const notes = Song.notes(this.game.run);
    return notes.length ? Song.score('distant', notes) : null;
  }

  get itemPlace() {
    return 'none';
  }

  isFighting() {
    return this.enemies.some((enemy) => enemy.alive);
  }

  get canReplay() {
    return false;
  }

  tell() {}

  playScene(scene) {
    this.holdFight();
    this.stopStunLoop();
    this.storyScene = scene;
    scene.start();
  }

  updateStoryScene(realDt) {
    const scene = this.storyScene;
    if (this.game.input.wasPressed(CONFIG.bossIntro.skip.key)) scene.skip();
    scene.update(realDt);
    if (!scene.finished) return;
    this.storyScene = null;
    this.companion.puppet = null;
    this.camera.rest();
    this.camera.follow(this.cameraTarget(), this.map, CONFIG.mapVisuals.cameraEdgeMargin);
    if (!scene.keepsHands) this.game.input.suppressHeld();
    scene.finish();
  }

  playRescue() {
    if (!this.rescue || this.cinematic || this.dying) return;
    const { id, guard } = this.rescue;
    this.rescue = null;
    this.playScene(new RESCUE_SCENES[id](this, guard));
  }

  playMemories(dt) {
    const { companion, story, keepsakes } = this.game.run;
    const held = keepsakes.filter((id) => id !== 'zen').length;
    if (!companion.found || story.memories >= Math.min(held, MEMORY.sounds.length) || this.isFighting()) {
      this.memoryWait = MEMORY_DELAY;
      return;
    }
    this.memoryWait -= dt;
    if (this.memoryWait <= 0) this.playScene(new MemoryScene(this, story.memories));
  }

  strengthenBond(kind, key = null) {
    const { companion } = this.game.run;
    const before = companion.rank;
    if (companion.add(kind, key)) this.noteBond(before);
  }

  noteBond(before) {
    const { companion } = this.game.run;
    if (companion.found && companion.rank > before) this.bondNews = { wait: BOND.newsDelay };
  }

  updateBondNews(realDt) {
    if (this.cinematic || !this.showsCompanion) return;
    const { companion, titles } = this.game.run;
    if (!this.bondNews && companion.soulbound && !titles.has('twoWalkedOut')) this.noteBond(-1);
    if (!this.bondNews) return;
    this.bondNews.wait -= realDt;
    if (this.bondNews.wait > 0) return;
    this.bondNews = null;
    const { run, tutorialProgress } = this.game;
    const { rank, soulbound } = run.companion;
    const { simpleMode } = tutorialProgress;
    this.tell(COMPANION_TEXT.rankUp, { friend: BondSystem.nameOf(run, simpleMode), bond: TutorialText.pick(COMPANION_TEXT.ranks[BOND.ranks[rank].id], simpleMode) });
    this.companion.spin();
    this.sound(soulbound ? 'snowFinal' : 'bondUp');
    if (soulbound) this.awardTitle('twoWalkedOut');
  }

  updateCompanion(realDt) {
    if (!this.showsCompanion || !this.player || !Companion.isHere(this)) return;
    if (Companion.isShown(this) || this.companion.puppet) this.companion.update(realDt, this);
  }

  renderCompanion(ctx, under) {
    if (!this.showsCompanion || this.ultimateScene || !Companion.isHere(this)) return;
    if (!Companion.isShown(this) && !this.companion.puppet) return;
    if (this.companion.inCombat === under) this.companion.render(ctx, this);
  }

  startSkillCast(skill) {
    const { scene } = skill.settings;
    if (scene) {
      this.game.setPointer(false);
      this.ultimateScene = new scene.type(this, skill);
      return;
    }
    const { windup, zoom } = CONFIG.skillCast;
    this.skillCast = new SkillCast(skill);
    this.game.time.interrupt({ type: 'stop', duration: windup });
    this.camera.zoomPunch(zoom);
    this.sound('skillCast');
  }

  startSlip(slip) {
    this.game.setPointer(false);
    this.skillCast = null;
    this.clearTimeEffects();
    this.ultimateScene = new slip.settings.type(this, slip);
  }

  holdFight() {
    this.skillCast = null;
    this.clearTimeEffects();
    this.stopSound('charge');
    this.player.heavy.cancel();
    this.game.setPointer(false);
  }

  startUltimate(ultimate) {
    this.holdFight();
    this.player.guard(this.game.clock, CONFIG.ultimate.guardAfter);
    const Scene = ultimate.settings.scene?.type ?? UltimateCinematic;
    this.ultimateScene = new Scene(this, ultimate);
  }

  sceneSteps() {
    return this.ultimateSteps();
  }

  get scenesSwitched() {
    return this.sceneChanges !== SceneMode.changes;
  }

  refreshScenes() {
    if (!this.scenesSwitched || this.cinematic || this.dying) return false;
    return this.prepareScenes();
  }

  prepareScenes() {
    this.sceneChanges = SceneMode.changes;
    const steps = this.sceneSteps();
    this.game.showLoading(steps, { subtitle: TutorialText.pick(SCENE_TEXT.loading, this.game.tutorialProgress.simpleMode), minTime: CONFIG.loading.shortTime });
    return steps.length > 0;
  }

  tellSceneTrouble() {
    if (!SceneMode.news || this.cinematic || this.notice.text) return;
    this.notice.show(TutorialText.pick(SCENE_TEXT.notices[SceneMode.trouble], this.game.tutorialProgress.simpleMode));
    UiSounds.emit('uiWarn');
    SceneMode.tell();
    this.game.saveSettings();
  }

  ultimateSteps() {
    return [...this.game.ultimates.steps(this), ...this.game.rehearsals.steps(this)];
  }

  updateCinematic(realDt) {
    if (this.storyScene) {
      this.updateStoryScene(realDt);
      return;
    }
    const scene = this.ultimateScene;
    if (!scene) return;
    scene.update(realDt);
    if (scene.finished) this.endUltimate();
  }

  exit() {
    this.stillWorld.drop();
    this.ultimateScene?.leave?.();
    this.storyScene?.leave?.();
  }

  endUltimate() {
    this.ultimateScene?.leave?.();
    this.ultimateScene = null;
    this.game.sharpen(1);
    this.camera.rest();
    this.camera.follow(this.cameraTarget(), this.map, CONFIG.mapVisuals.cameraEdgeMargin);
  }

  createMap(areaConfig) {
    return new GameMap(areaConfig);
  }

  loadArea(areaConfig) {
    this.map = this.createMap(areaConfig);
    this.water = new WaterSystem(this.map, areaConfig);
    this.map.ponds = this.water.ponds;
    this.footpaths = new PathfindingSystem(this.map);
    this.pathfinding = this.map.sanctuaries.length ? new PathfindingSystem(this.map.forOutsiders) : this.footpaths;
  }

  buildSteps() {
    if (this.map.isBuilt) return [];
    const { ground } = CONFIG.mapVisuals;
    const chunks = Array.from({ length: ground.chunksOnScreen }, (_, index) => () => this.map.visuals.ground.prepare(this.camera.visibleBounds(), index));
    return [...this.map.buildSteps(), ...chunks, () => this.render(this.game.ctx)];
  }

  nearEnemies() {
    return this.enemies;
  }

  updateEnemies(dt, clock) {
    this.enemies.forEach((enemy) => enemy.tick(dt, clock, this));
  }

  resetCombat() {
    this.player.poison.clear();
    this.sceneChanges = SceneMode.changes;
    this.stillWorld.drop();
    this.paused = false;
    this.hubOpen = false;
    this.shutBooks();
    this.projectiles = [];
    this.fadingProjectiles = [];
    this.dying = null;
    if (this.ultimateScene) this.game.sharpen(1);
    this.ultimateScene?.leave?.();
    this.ultimateScene = null;
    this.storyScene = null;
    this.rescue = null;
    this.queuedItem = null;
    this.queuedMemory = null;
    this.memoryWait = MEMORY_DELAY;
    this.companion.reset();
    this.skillCast = null;
    this.ultimateHint.reset();
    this.slow = { startedAt: -Infinity, until: -Infinity, factor: 1, focus: null };
    this.effects.clear();
    this.deathEffects.clear();
    this.water.clear();
    this.damageNumbers.clear();
    this.reachIndicator.reset();
    this.footsteps.reset();
    this.playView.snap(this);
    this.camera.reset();
    this.camera.follow(this.player, this.map, CONFIG.mapVisuals.cameraEdgeMargin);
  }

  update(dt) {
    const { input, clock } = this.game;
    if (this.dying) {
      this.updateDying(dt, clock);
      return;
    }
    if (input.wasPressed('Escape') || this.wantsPause(input)) {
      this.pause();
      return;
    }
    this.queueBook(input);
    if (this.openQueuedBook()) return;
    this.effects.updateGame(dt);
    this.handleHudInput(input);
    const aimPoint = this.camera.screenToWorld(input.mouse);
    if (TouchMode.on) this.pickByTap(input, aimPoint);
    this.water.update(dt, [this.player, ...this.nearEnemies().filter(({ swims }) => !swims)], this);
    this.skillCluster.notePresses(input.play, this.player);
    this.player.update(dt, clock, input.play, aimPoint, this);
    this.player.poison.update(this.player, clock);
    this.reachIndicator.update(dt, this.player, clock);
    this.footsteps.update(this, this.player, clock);
    this.updateEnemies(dt, clock);
    this.projectiles.forEach((projectile) => projectile.update(dt, clock, this));
    this.projectiles = this.projectiles.filter((projectile) => projectile.alive);
    this.separateEnemies();
    this.separatePlayer(clock);
    this.player.settle(clock, this);
    this.deathEffects.updateGame(dt, this);
    this.removeDeadEnemies();
    this.drops.update(dt, this.player, this);
    this.camera.follow(this.cameraTarget(), this.map, CONFIG.mapVisuals.cameraEdgeMargin);

    if (!this.player.alive) {
      this.startDying();
      return;
    }
    this.updateArea(dt, clock);
    this.updateScroll(clock);
    if (this.showsGuide && this.game.currentState === this) this.game.guide.update(this, input);
  }

  updateArea() {}

  pickByTap(input, point) {
    if (input.wasPressed('Mouse0') && !this.pointerOverUi) this.player.lock?.pick(this.player, point, this);
  }

  get touchMode() {
    if (this.paused || this.dying || !this.player) return 'menu';
    return this.cinematic && !this.ultimateScene && !this.storyScene?.keepsHands ? 'scene' : 'play';
  }

  get glides() {
    return !this.paused && !this.cinematic && !this.dying && this.player !== null;
  }

  get litKeys() {
    return this.game.guide.tryIt?.definition.tryIt.keys ?? [];
  }

  get showsCharacterButton() {
    return this.showsTopButtons;
  }

  get showsJournalButton() {
    return this.showsTopButtons;
  }

  get showsPauseButton() {
    return this.showsTopButtons || TouchMode.on;
  }

  get namedTopButtons() {
    return [
      { name: 'pause', button: this.pauseButton, shown: this.showsPauseButton },
      { name: 'character', button: this.characterButton, shown: this.showsCharacterButton },
      { name: 'journal', button: this.journalButton, shown: this.showsJournalButton },
    ].filter(({ shown }) => shown);
  }

  get topButtons() {
    return this.namedTopButtons.map(({ button }) => button);
  }

  isOverTopButtons(point) {
    return this.topButtons.some((button) => button.contains(point));
  }

  wantsPause(input) {
    return !TouchMode.on && this.showsPauseButton && this.pauseButton.isClicked(input);
  }

  get touchAction() {
    return false;
  }

  touchButtons() {
    if (this.touchMode !== 'play') return [];
    this.placeTopButtons();
    const { y, radius } = TOUCH.action;
    const x = ScreenFit.fromRight(TOUCH.action.x);
    const action = this.touchAction ? [{ slot: 'action', code: RESIDENT_RULES.key, x, y, radius }] : [];
    return [...this.skillCluster.buttons(this.player), this.pauseButton.spot, ...action];
  }

  placeTopButtons() {
    const { gap, ...plain } = CONFIG.hud.topButtons;
    const { size, margin } = TouchMode.on ? TOUCH.topButtons : plain;
    const place = (index) => ({ x: ScreenFit.right - margin - size - index * (size + gap), y: margin, width: size, height: size });
    [this.pauseButton, this.characterButton, this.journalButton].forEach((button) => Object.assign(button, place(0)));
    this.topButtons.reverse().forEach((button, index) => Object.assign(button, place(index)));
  }

  followScroll() {
    const { player } = this;
    const { ownGuide, id } = player.classDef;
    if (ownGuide) player.scroll ??= new (bookOf(id).watcher)(this.game.run.scroll);
  }

  updateScroll(clock) {
    const { scroll } = this.player;
    if (!scroll) return;
    scroll.update(clock, this.player).forEach((news) => this.tellScroll(news));
    if (scroll.takeChange()) this.game.saveScroll();
  }

  tellScroll({ page, first }) {
    if (!page) {
      this.scrollGlow.mark();
      this.sound('scrollMark');
      return;
    }
    const { drift: Drift } = bookOf(this.player.classDef.id);
    if (!first) {
      this.glowScroll();
      return;
    }
    const { width, height } = this.characterButton;
    const goal = () => this.camera.screenToWorld({ x: this.characterButton.x + width / 2, y: this.characterButton.y + height / 2 });
    this.effects.add(new Drift(this.player.body.sheathMouth(), this.player.body.pageSide, { goal, arrive: () => this.glowScroll() }));
    this.sound('scrollPage');
  }

  glowScroll() {
    this.scrollGlow.open();
    this.sound('scrollNew');
  }

  startDying() {
    this.skillCast = null;
    if (this.ultimateScene) this.endUltimate();
    const settings = CONFIG.deathEffects.player;
    this.recordFall();
    this.sound('playerDeath');
    this.stopStunLoop();
    this.stopSound('charge');
    this.player.beasts?.dismiss();
    this.player.endSpells?.();
    this.clearTimeEffects();
    this.game.time.play([{ type: 'stop', duration: settings.hitStop }]);
    this.effects.addScreen(new ScreenFlashEffect(settings.screenFlash));
    this.camera.shake(settings.shake);
    this.fadingProjectiles = this.projectiles.map((projectile) => ({ projectile, age: 0 }));
    this.projectiles = [];
    this.dying = { effect: new PlayerSoulDeath(this.player, this.game.clock, this), waited: 0 };
    this.game.setPointer(false);
  }

  recordFall() {
    this.game.recordDeath();
  }

  leave() {}

  clearTimeEffects() {
    this.game.time.clear();
    this.slow = { startedAt: -Infinity, until: -Infinity, factor: 1, focus: null };
  }

  updateDying(dt, clock) {
    if (!this.dying.effect.finished) return;
    this.updateEnemies(dt, clock);
    this.projectiles.forEach((projectile) => projectile.update(dt, clock, this));
    this.projectiles = this.projectiles.filter((projectile) => projectile.alive);
    this.separateEnemies();
  }

  updateDyingRealtime(realDt) {
    const { effect } = this.dying;
    const { projectileFade, endDelay } = CONFIG.deathEffects.player;
    effect.update(realDt);
    this.fadingProjectiles.forEach((fading) => { fading.age += realDt; });
    this.fadingProjectiles = this.fadingProjectiles.filter((fading) => fading.age < projectileFade);
    if (!effect.finished) return;
    this.dying.waited += realDt;
    if (this.dying.waited >= endDelay) this.onPlayerDefeated();
  }

  onPlayerDefeated() {
    this.dying = null;
    this.sound('defeat');
    this.game.changeState('End', { result: 'loss' });
  }

  canShowGuide() {
    const { clock, time } = this.game;
    if (this.paused || this.cinematic || time.scale() !== 1 || this.timeScale(clock) !== 1) return false;
    return Boolean(this.player?.alive) && !this.player.heavy.charging;
  }

  canShowBookGuide() {
    return this.characterScreen.onLevelPage();
  }

  openGuide() {
    this.pausedBeforeGuide = this.paused;
    this.paused = true;
    this.game.input.suppressHeld();
    if (!this.pausedBeforeGuide) this.stopStunLoop();
  }

  closeGuide() {
    const { clock } = this.game;
    this.paused = this.pausedBeforeGuide;
    if (!this.paused && this.player.isStaggered(clock)) this.startStunLoop(this.player.staggeredUntil - clock);
  }

  onCueStart(source) {
    if (this.observesGuide) this.game.guide.cueStarted(this, source);
  }

  isOnScreen(entity) {
    const point = this.camera.worldToScreen(entity);
    const { width, height } = CONFIG.canvas;
    return point.x >= 0 && point.x <= width && point.y >= 0 && point.y <= height;
  }

  stunReach() {
    const { stars, bar } = CONFIG.combat.stun;
    return Math.max(this.player.radius + stars.orbitOffset + stars.size + stars.bob.amplitude, this.player.radius + bar.offset + bar.height);
  }

  worldTarget(point, radius) {
    const screen = this.camera.worldToScreen(point);
    return GuideTarget.circle(screen.x, screen.y, radius * this.camera.zoom);
  }

  guideTarget(name, context = {}) {
    const slot = name.endsWith('Icon') ? name.slice(0, -4) : null;
    if (CONFIG.skillCluster.icons[slot]) {
      const { x, y, radius } = SkillCluster.place(slot);
      return GuideTarget.circle(x, y, radius);
    }
    const button = { pauseButton: this.pauseButton, characterButton: this.characterButton, journalButton: this.journalButton }[name];
    if (button) return GuideTarget.rect(button.x, button.y, button.width, button.height);
    const bar = this.healthBar;
    if (name === 'hpBar') return GuideTarget.rect(bar.centerX - bar.width / 2, bar.y, bar.width, bar.height);
    if (name === 'player') return this.worldTarget(this.player, this.player.radius);
    if (name === 'enemy') return this.worldTarget(context.enemy, context.enemy.radius);
    if (name === 'pickup') return this.worldTarget(context.point, CONFIG.guide.pickupRadius);
    if (name === 'ring') return this.worldTarget(context.source, context.source.radius + CONFIG.combat.cueRing.startOffset + CONFIG.combat.cueRing.lineWidth);
    if (name === 'stun') return this.worldTarget(this.player, this.stunReach());
    if (name === 'difficultyLabel') return this.runInfoRect();
    const rect = this.characterScreen.guideRect(name);
    return rect ? GuideTarget.rect(rect.x, rect.y, rect.width, rect.height) : null;
  }

  pause() {
    UiSounds.emit('uiOpen');
    this.pauseMenu.open();
    this.stillWorld.drop();
    this.paused = true;
  }

  loseFocus() {
    if (!this.paused && !this.cinematic && !this.dying && this.player?.alive) this.pause();
  }

  warnUnsaved() {
    this.notice.show(TutorialText.pick(PAUSE_TEXT.notSaving, this.game.tutorialProgress.simpleMode));
  }

  openHub() {
    this.paused = true;
    this.hubOpen = true;
    this.hub.open({ classId: this.game.run.classId, allowClassChange: false });
  }

  reopenHub() {
    this.openHub();
  }

  updateHub() {
    const { input } = this.game;
    const action = this.hub.update(this.game.step, input);
    this.game.setPointer(this.hub.isHovering(input.mouse));
    if (action?.type === 'start') this.game.startLessonFromRun({ lessonId: action.lessonId, classId: this.game.run.classId });
    if (action?.type === 'close') this.hubOpen = false;
  }

  updatePaused() {
    const { input } = this.game;
    if (this.game.guide.showingCard) {
      this.game.guide.updateCard(this, input);
      return;
    }
    if (this.showsGuide) this.game.guide.updateFading(this.game.step);
    if (this.shownBook) {
      this.updateBook(this.shownBook);
      return;
    }
    if (this.hubOpen) {
      this.updateHub();
      return;
    }
    const { settingsPanel } = this.pauseMenu;
    if (settingsPanel.active) {
      settingsPanel.update(input);
      this.game.setPointer(this.pauseMenu.isHovering(input.mouse));
      return;
    }
    if (input.wasPressed('Escape')) {
      UiSounds.emit('uiClose');
      this.paused = false;
      return;
    }
    this.pauseMenu.suit();
    const action = this.pauseMenu.handleInput(input);
    this.game.setPointer(this.pauseMenu.isHovering(input.mouse));
    if (action === 'resume') this.paused = false;
    if (action === 'retry') this.retry();
    if (action === 'leave') this.leave();
    if (action === 'tutorial') this.openHub();
    if (action === 'save') this.game.exitRun(true);
  }

  removeDeadEnemies() {
    this.enemies.filter((enemy) => !enemy.alive).forEach((enemy) => this.onEnemyDefeated(enemy));
    this.enemies = this.enemies.filter((enemy) => enemy.alive);
  }

  onEnemyDefeated(enemy) {
    this.player.title?.count('kills');
    this.player.passive?.onKill(enemy, this.game.clock, this);
    if (enemy.tierId === 'legend') this.player.title?.count('legends');
    if (this.showsGuide) this.game.guide.noteKill();
    const explodes = CONFIG.deathEffects.tiers[enemy.tierId] === 'explosion';
    const cry = CONFIG.deathEffects.sounds[enemy.tierId];
    if (!enemy.fellApart) {
      if (cry) enemy.voice(cry, this);
      this.deathEffects.spawn(enemy);
    }
    enemy.onDefeated(this);
    if (!explodes && !enemy.fellApart) this.water.splash('fall', enemy, this, enemy.radius);
    const rewarded = !enemy.killedByExplosion || CONFIG.deathEffects.explosionKillsGiveExp;
    if (rewarded && !explodes) this.rewardKill(enemy);
  }

  onSneakHit(target) {
    this.player.title?.count('sneaks');
    this.effects.add(new CalloutText(target, CONFIG.sneakText.text, CONFIG.sneakText));
    this.sound('sneakHit', { at: target });
  }

  onEnemyExploded(enemy) {
    if (!enemy.killedByExplosion || CONFIG.deathEffects.explosionKillsGiveExp) this.rewardKill(enemy);
  }

  grantTitles() {
    const { run } = this.game;
    run.titles.due(run).forEach((id) => this.awardTitle(id));
  }

  awardTitle(id) {
    const { run } = this.game;
    if (!run.titles.earn(id)) return;
    this.player.title?.refresh();
    this.titleCard.show(id);
    this.sound('titleGain');
    this.game.saveRun();
  }

  sound(name, options) {
    this.game.audio.play(name, options);
  }

  startSound(name) {
    this.game.audio.startSample(name);
  }

  stopSound(name) {
    this.game.audio.stopLoop(name);
  }

  muffle(duration) {
    this.game.audio.muffle(duration);
  }

  startStunLoop(duration) {
    if (!CONFIG.audio.stunLoopEnabled) return;
    this.game.audio.startLoop('stunLoop', duration + CONFIG.audio.stunLoopSafety);
  }

  stopStunLoop() {
    this.game.audio.stopLoop('stunLoop');
  }

  weatherBeds() {
    return [];
  }

  get soundscape() {
    return this.map.grade;
  }

  get portal() {
    return null;
  }

  natureNear() {
    return {};
  }

  get backdrop() {
    return 'combat';
  }

  canOpenBooks() {
    return true;
  }

  get shownBook() {
    return [this.characterScreen, this.journal].find(({ active }) => active) ?? null;
  }

  queueBook(input) {
    if (this.wantsCharacterScreen(input)) this.queuedBook = this.characterScreen;
    else if (this.wantsJournal(input)) this.queuedBook = this.journal;
  }

  openQueuedBook() {
    const book = this.queuedBook;
    if (!book || !this.canOpenBooks()) return false;
    this.queuedBook = null;
    this.showBook(book);
    return true;
  }

  wantsJournal(input) {
    if (!this.allowsJournal || !this.player?.alive) return false;
    return input.wasPressed(CONFIG.journal.key) !== null || (this.showsJournalButton && this.journalButton.isClicked(input));
  }

  wantsCharacterScreen(input) {
    if (!this.allowsCharacterScreen || !this.player?.alive) return false;
    return input.wasPressed(CONFIG.characterScreen.key) !== null || (this.showsCharacterButton && this.characterButton.isClicked(input));
  }

  get holdsTitles() {
    return this.notice.text !== null || (PhoneSizes.on && Boolean(this.placeNotice?.text));
  }

  get placeNotice() {
    return null;
  }

  shutBooks() {
    this.queuedBook = null;
    [this.characterScreen, this.journal].forEach((book) => { book.phase = 'closed'; });
  }

  openCharacterScreen() {
    this.showBook(this.characterScreen);
  }

  openJournal() {
    this.showBook(this.journal);
  }

  showBook(book) {
    const { input } = this.game;
    this.paused = true;
    book.open(this.characterContext());
    this.stopStunLoop();
    input.suppressHeld();
    input.takeWheel();
  }

  turnToOther(book, input) {
    const [key, allowed, other] = book === this.journal ? [CONFIG.characterScreen.key, this.allowsCharacterScreen, this.characterScreen] : [CONFIG.journal.key, this.allowsJournal, this.journal];
    if (!allowed || book.phase !== 'open' || input.wasPressed(key) === null) return;
    this.queuedBook = other;
    book.close();
  }

  updateBook(book) {
    const { input } = this.game;
    if (this.showsGuide && this.game.guide.updateBook(this)) return;
    book.update(this.game.step, input, this.characterContext());
    this.turnToOther(book, input);
    const practice = book.activeTab.takePractice?.();
    if (practice) {
      this.game.openYard(practice);
      return;
    }
    const memory = book.activeTab.takeRequest?.();
    if (memory) {
      this.queuedMemory = memory;
      book.close();
    }
    this.game.setPointer(book.isHovering(input.mouse));
    if (!book.active) this.closeBook(book);
  }

  closeBook(book) {
    const { clock } = this.game;
    this.paused = false;
    this.game.setPointer(false);
    if (book.levelsGained?.(this.player) > 0) this.player.startHealGlow();
    if (this.player.isStaggered(clock)) this.startStunLoop(this.player.staggeredUntil - clock);
    const item = this.queuedItem;
    this.queuedItem = null;
    if (item) ItemUseSystem.use(item, this);
    const memory = this.queuedMemory;
    this.queuedMemory = null;
    if (memory) this.game.openMemory(memory);
    if (!item && !memory) this.openQueuedBook();
  }

  queueItem(item) {
    this.queuedItem = item;
    this.journal.close();
  }

  characterContext() {
    return { player: this.player, state: this, mouse: this.game.input.mouse };
  }

  handleHudInput(input) {
    const overGuide = this.showsGuide && this.game.guide.handleBannerInput(this, input);
    const overButtons = this.isOverTopButtons(input.mouse);
    this.pointerOverUi = overButtons || overGuide;
    if (this.pointerOverUi && input.wasPressed('Mouse0')) input.suppressHeld();
    this.game.setPointer(this.pointerOverUi);
    if (!overGuide) this.explainUltimate(input);
  }

  explainUltimate(input) {
    const { ultimate } = this.player;
    if (!ultimate || ultimate.isReady(this.game.clock) || !this.ultimateHint.asked(input)) return;
    if (Object.values(ultimate.missing(this.game.clock)).every((part) => part === null)) return;
    this.ultimateHint.show();
    if (!input.wasPressed(CONFIG.ultimate.key)) this.sound('skillDenied');
  }

  updateAutosave(realDt) {
    if (!this.autosaves || !this.player?.alive) return;
    this.autosaveTimer += realDt;
    if (this.autosaveTimer < CONFIG.save.autosaveInterval) return;
    this.autosaveTimer = 0;
    this.game.saveRun();
  }

  updateRealtime(realDt) {
    this.playRescue();
    if (this.tracksPlaytime) this.game.run?.addPlaytime(realDt);
    this.updateAutosave(realDt);
    const { pace = 1, bodyPace = 1 } = this.ultimateScene ?? {};
    this.map.update(realDt * pace);
    this.water.updateEffects(realDt * pace, this);
    this.cueFocus.update(realDt, this);
    this.effects.update(realDt * pace);
    this.deathEffects.update(realDt * pace);
    this.damageNumbers.update(realDt);
    if (!this.framed) this.playView.update(realDt, this);
    this.camera.wide = this.framed ? 1 : this.player?.viewScale ?? 1;
    this.camera.updateFeel(realDt);
    this.skillCast?.update(realDt);
    if (this.skillCast?.finished) this.skillCast = null;
    this.healthBar.update(realDt);
    if (!this.holdsTitles) this.titleCard.update(realDt);
    this.shieldOutline.update(realDt, this.player.shieldTotal());
    this.spilledBar.update(realDt, this.player);
    this.stackBar.update(realDt, this.player, this.game.clock, this.bodiesOnScreen());
    this.statusBar.bottom = this.healthBar.y - this.stackBar.height;
    if (this.player) this.statusBar.update(realDt, StatusSystem.collect(this.player, this, this.game.clock));
    this.characterButton.update(realDt);
    this.journalButton.update(realDt);
    this.placeTopButtons();
    this.scrollGlow.update(realDt, Boolean(this.player?.scroll) && this.game.run.scroll.fresh);
    this.notice.update(realDt);
    this.ultimateHint.update(realDt);
    if (!this.refreshScenes() && !this.game.rehearsals.tend(this)) this.game.ultimates.tend(this);
    this.tellSceneTrouble();
    this.skillCluster.update(realDt, this.player, this.game.clock, (slot) => this.sound(SKILL_READY_SOUNDS[slot]));
    if (!this.dying) this.player?.updateRealtime(realDt * bodyPace, this.game.clock, this);
    this.player?.beasts?.fade(realDt);
    if (this.showsGuide) this.game.guide.updateRealtime(realDt);
    this.updateCompanion(realDt);
    this.updateBondNews(realDt);
    if (this.dying) this.updateDyingRealtime(realDt);
  }

  playHeavyImpact(settings) {
    if (settings.hitStop && settings.stackHitStop) this.game.time.extendStop(settings.hitStop);
    else if (settings.hitStop) this.game.time.play([{ type: 'stop', duration: settings.hitStop }]);
    if (settings.shake) this.camera.shake(settings.shake);
  }

  playDefenseFeedback(player, withSlowMo) {
    const { hitStop, parrySlowMo } = CONFIG.feel;
    const phases = [{ type: 'stop', duration: hitStop.defend }];
    if (withSlowMo) phases.push({ type: 'slow', duration: parrySlowMo.duration, factor: parrySlowMo.factor });
    this.game.time.play(phases);
    this.effects.burst(player.x, player.y, CONFIG.theme.telegraph.gold);
    this.camera.zoomPunch(CONFIG.feel.zoom.defend);
    this.camera.shake();
  }

  playGoldImpact(player, direction, amount) {
    if (player !== this.player) return;
    const impact = CONFIG.feel.goldImpact;
    const gold = CONFIG.theme.telegraph.gold;
    this.game.time.play([
      { type: 'stop', duration: impact.hitStop },
      { type: 'slow', duration: impact.slowMo.duration, factor: impact.slowMo.factor },
    ]);
    const effect = this.effects.add(new GoldImpactEffect(player.x, player.y, player.radius, gold));
    this.effects.ring(player.x, player.y, gold, impact.shockwave);
    this.effects.addScreen(new VignetteEffect(gold, impact.vignette));
    this.camera.shake(impact.shake);
    this.camera.kick(direction, impact.kick);
    this.camera.zoomPunch(impact.zoom);
    this.healthBar.impact((player.hp + amount) / player.maxHp, impact.hpBar);
    player.applyKnockback(direction, this.game.clock, effect);
  }

  playWallSlam(player, direction) {
    const { wallSlam, wallSlamDamage } = CONFIG.combat;
    const { clock } = this.game;
    this.game.time.interrupt({ type: 'stop', duration: wallSlam.hitStop });
    this.camera.shake(wallSlam.shake);
    const contactX = player.x + direction.x * player.radius;
    const contactY = player.y + direction.y * player.radius;
    this.effects.fanSparks(contactX, contactY, Math.atan2(-direction.y, -direction.x), CONFIG.theme.telegraph.gold, wallSlam.sparks);
    this.sound('wallSlam');
    if (wallSlamDamage > 0) DamageSystem.deal(null, player, { attackType: 'wallSlam', clock, flat: wallSlamDamage, world: this });
  }

  playDashFeedback(player, attackType) {
    if (attackType === 'normal') {
      this.effects.afterimages(player);
      this.sound('nearMiss');
      return;
    }
    const color = CONFIG.theme.telegraph[attackType];
    this.game.time.play([{ type: 'stop', duration: CONFIG.feel.hitStop.dash }]);
    this.effects.rimAfterimages(player, color);
    this.effects.dodgeBurst(player.dashOrigin.x, player.dashOrigin.y, color);
    this.camera.zoomPunch(CONFIG.feel.zoom.dodge);
  }

  focusScale() {
    return 1;
  }

  timeScale(clock) {
    return clock < this.slow.until - CONFIG.loop.timeEpsilon ? this.slow.factor : 1;
  }

  startTimeSlow(clock, duration, factor, focus = null) {
    const active = clock < this.slow.until - CONFIG.loop.timeEpsilon;
    this.slow = { startedAt: active ? this.slow.startedAt : clock, until: clock + duration, factor, focus };
  }

  get framed() {
    return this.cinematic;
  }

  get comesClose() {
    return true;
  }

  cameraTarget() {
    return this.player.viewPoint;
  }

  get looksAhead() {
    return false;
  }

  groundSpeed() {
    return 1;
  }

  goldHitIn(player) {
    const threats = [...this.enemies, ...this.projectiles].map((source) => source.goldHitIn?.(player) ?? Infinity);
    return Math.min(Infinity, ...threats);
  }

  dimAmount(clock) {
    const { brightness, fadeIn, fadeOut } = CONFIG.feel.evadeDim;
    const { startedAt, until, focus } = this.slow;
    if (!focus) return 0;
    const elapsed = clock - startedAt;
    const remaining = until - clock;
    if (remaining <= 0) return 0;
    return (1 - brightness) * Math.max(0, Math.min(1, elapsed / fadeIn, remaining / fadeOut));
  }

  renderFreeze(ctx, clock) {
    const { guide } = this.game;
    const amount = guide.freezeAmount();
    if (amount <= 0) return;
    const { margin } = CONFIG.feel.evadeDim;
    const view = this.camera.visibleBounds();
    ctx.save();
    ctx.globalCompositeOperation = 'saturation';
    ctx.globalAlpha = amount * CONFIG.guide.freeze.saturation;
    ctx.fillStyle = '#808080';
    ctx.fillRect(view.left - margin, view.top - margin, view.right - view.left + margin * 2, view.bottom - view.top + margin * 2);
    ctx.restore();
    const focus = guide.freezeFocus;
    if (focus?.alive !== false) focus?.render(ctx, clock);
  }

  renderDim(ctx, amount) {
    const { color, margin } = CONFIG.feel.evadeDim;
    const view = this.camera.visibleBounds();
    ctx.save();
    ctx.globalAlpha = amount;
    ctx.fillStyle = color;
    ctx.fillRect(view.left - margin, view.top - margin, view.right - view.left + margin * 2, view.bottom - view.top + margin * 2);
    ctx.restore();
  }

  separateEnemies() {
    const enemies = this.nearEnemies();
    for (let i = 0; i < enemies.length; i++) {
      for (let j = i + 1; j < enemies.length; j++) {
        const a = enemies[i];
        const b = enemies[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        if (Math.abs(dx) >= a.radius + b.radius || Math.abs(dy) >= a.radius + b.radius) continue;
        const distance = Math.hypot(dx, dy);
        const overlap = a.radius + b.radius - distance;
        if (overlap <= 0 || a.intangible || b.intangible || a.swims || b.swims || distance === 0) continue;
        if (a.held && b.held) continue;
        const [shareA, shareB] = a.held ? [0, 1] : b.held ? [1, 0] : [0.5, 0.5];
        a.x -= (dx / distance) * overlap * shareA;
        a.y -= (dy / distance) * overlap * shareA;
        b.x += (dx / distance) * overlap * shareB;
        b.y += (dy / distance) * overlap * shareB;
        if (shareA > 0) this.map.resolveCircle(a);
        if (shareB > 0) this.map.resolveCircle(b);
      }
    }
  }

  separatePlayer(clock) {
    const { player } = this;
    if (!player.alive || player.captor || player.isDashing(clock) || player.isHeavyDashing()) return;
    for (const enemy of this.enemies) {
      if (enemy.intangible || enemy.passing || player.passesThrough(enemy)) continue;
      const dx = player.x - enemy.x;
      const dy = player.y - enemy.y;
      const distance = Math.hypot(dx, dy);
      const minDistance = player.radius + enemy.radius;
      if (distance >= minDistance) continue;
      if (enemy.swims) {
        enemy.makeRoom(player, minDistance);
        continue;
      }
      const nx = distance === 0 ? 1 : dx / distance;
      const ny = distance === 0 ? 0 : dy / distance;
      player.x += nx * (minDistance - distance);
      player.y += ny * (minDistance - distance);
      this.map.resolveCircle(player);
      const remaining = minDistance - Math.hypot(player.x - enemy.x, player.y - enemy.y);
      if (remaining <= 0) continue;
      enemy.x -= nx * remaining;
      enemy.y -= ny * remaining;
      this.map.resolveCircle(enemy);
    }
  }

  rewardKill(enemy) {
    const { run } = this.game;
    this.drops.spawnFor(enemy, run.difficulty);
    const { lucky } = run;
    if (!this.drops.rollCrystal(enemy, run)) return;
    if (lucky) Luck.celebrate(enemy, this);
    else this.sound('pentaDrop', { at: enemy });
  }

  saveProgress() {
    this.game.saveRun();
  }



  render(ctx) {
    const { clock } = this.game;
    const scene = this.ultimateScene;
    const cover = [scene, this.storyScene].find((entry) => entry?.covers);
    if (cover) {
      cover.renderCover(ctx);
      this.renderFadingHud(ctx, clock);
      if (this.paused) this.renderPaused(ctx);
      return;
    }
    if (this.paused && !this.game.guide.showingCard && !this.game.guide.freezeAmount()) this.stillWorld.render(ctx, (own) => this.renderScene(own, clock, scene));
    else {
      this.stillWorld.drop();
      this.renderScene(ctx, clock, scene);
    }
    if (this.showsGuide) this.game.guide.renderHud(ctx);
    if (this.paused) this.renderPaused(ctx);
    if (this.showsGuide) this.game.guide.renderOverlay(ctx, this.game.input.mouse);
  }

  renderScene(ctx, clock, scene) {
    ctx.save();
    ClearSpot.view = this.camera;
    this.camera.apply(ctx);
    const enemies = this.nearEnemies().filter((enemy) => !scene?.hidesEnemy?.(enemy));
    const view = this.camera.visibleBounds();
    const shown = this.enemiesInView(enemies, view);
    this.map.render(ctx, this.camera, [this.player, ...enemies, ...this.effects.gusts]);
    this.renderArea(ctx, clock);
    this.renderCompanion(ctx, true);
    const dim = this.dimAmount(clock);
    const backdropDim = Math.max(0, this.cueFocus.opacity - dim);
    if (backdropDim > 0) this.renderDim(ctx, backdropDim);
    this.water.render(ctx, [...(this.dying ? [] : [this.player]), ...enemies.filter(({ swims }) => !swims)]);
    this.deathEffects.renderGround(ctx);
    if (!this.dying && !scene && !this.storyScene) this.player.renderSpeed(ctx, this.camera);
    this.drops.render(ctx, view);
    this.player.renderFloor(ctx);
    if (!this.dying) this.player.pathSkill?.renderGround(ctx, clock);
    this.player.renderBeasts(ctx, clock);
    scene?.renderUnder(ctx);
    this.skillCast?.renderUnder(ctx, this.camera.visibleBounds());
    if (this.showsReachIndicator && !this.dying && !scene && this.hudAlpha() > 0.5) this.reachIndicator.render(ctx, this.player, this, clock);
    if (!this.dying && !scene?.hidesMarks) this.player.renderHeavyPreview(ctx, clock, this);
    this.effects.renderUnder(ctx);
    const focus = dim > 0 ? this.slow.focus : null;
    const playerArrows = this.projectiles.filter((projectile) => projectile.hits === 'enemies');
    shown.filter((enemy) => enemy !== focus).forEach((enemy) => this.renderEnemy(ctx, enemy, clock + (scene?.creep ?? 0)));
    this.deathEffects.renderBodies(ctx);
    this.projectiles.filter((projectile) => projectile.hits !== 'enemies').forEach((projectile) => projectile.render(ctx));
    if (!this.dying) this.player.renderSigns(ctx, clock, this);
    this.renderFadingProjectiles(ctx);
    this.effects.renderWorld(ctx);
    if (dim > 0) this.renderDim(ctx, dim);
    if (focus && this.enemies.includes(focus)) this.renderEnemy(ctx, focus, clock);
    playerArrows.forEach((projectile) => projectile.render(ctx));
    this.effects.renderGame(ctx);
    this.skillCast?.renderInk(ctx, this.camera.visibleBounds());
    if (this.dying) this.dying.effect.render(ctx);
    else this.renderLuckyPlayer(ctx, clock, scene);
    this.renderCompanion(ctx, false);
    shown.forEach((enemy) => enemy.renderOver(ctx, clock));
    scene?.renderOver(ctx);
    this.skillCast?.renderOver(ctx);
    this.water.renderSpray(ctx);
    if (this.showsCanopy) {
      this.map.renderCanopy(ctx, this.camera, this.dying ? enemies : [this.player, ...enemies, ...this.keptInView()]);
      this.renderSkyLife(ctx);
    }
    this.effects.renderOver(ctx);
    if (!this.dying && !scene && !this.storyScene) this.player.renderWind(ctx, view);
    this.storyScene?.renderWorld(ctx);
    if (!this.dying && !scene && !this.storyScene && !this.skillCast?.inking) {
      this.renderLabels(ctx);
      enemies.filter(({ surge }) => surge).forEach((enemy) => SurgeRing.renderMarks(ctx, enemy, this.camera));
    }
    if (!this.dying && !scene) this.renderFeedback(ctx, clock);
    this.damageNumbers.render(ctx);
    if (this.showsGuide) this.renderFreeze(ctx, clock);
    ctx.restore();
    this.renderScreenTint(ctx);
    scene?.renderScreen(ctx);
    this.skillCast?.renderScreen(ctx);
    this.renderFadingHud(ctx, clock);
    this.effects.renderScreen(ctx);
    this.storyScene?.renderScreen(ctx);
    this.renderUnderPause(ctx);
  }

  get showsCanopy() {
    return !this.skillCast?.inking;
  }

  enemiesInView(enemies) {
    return enemies;
  }

  renderEnemy(ctx, enemy, clock) {
    const lift = this.player.liftOf(enemy);
    ctx.save();
    ctx.translate(0, -lift);
    Glide.rigid(ctx, enemy, () => enemy.render(ctx, clock));
    ctx.restore();
    if (!enemy.swims) this.water.renderOver(ctx, enemy);
  }

  renderLuckyPlayer(ctx, clock, scene) {
    const lucky = this.game.run?.lucky && !scene && !this.storyScene;
    const { time } = this.map.visuals;
    if (lucky) LuckLeaf.render(ctx, this.player, time, false);
    this.renderPlayer(ctx, clock);
    if (lucky) LuckLeaf.render(ctx, this.player, time, true);
  }

  renderPlayer(ctx, clock) {
    if (this.ultimateScene?.hidesPlayer()) return;
    const lift = this.ultimateScene?.playerLift() ?? this.skillCast?.playerLift() ?? 0;
    ctx.save();
    ctx.translate(0, -lift);
    Glide.rigid(ctx, this.player, () => this.player.render(ctx, clock));
    ctx.restore();
    this.water.renderOver(ctx, this.player);
    if (this.player.poison.doses > 0) PoisonBubbles.render(ctx, this.player, clock);
  }

  renderFeedback(ctx, clock) {
    ctx.save();
    ctx.translate(0, -(this.skillCast?.playerLift() ?? 0));
    this.player.renderFeedback(ctx, clock);
    ctx.restore();
  }

  renderFadingProjectiles(ctx) {
    const fade = CONFIG.deathEffects.player.projectileFade;
    this.fadingProjectiles.forEach(({ projectile, age }) => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - age / fade);
      projectile.render(ctx);
      ctx.restore();
    });
  }

  renderFadingHud(ctx, clock) {
    const opacity = this.hudAlpha();
    if (opacity <= 0) return;
    ctx.save();
    ctx.globalAlpha = opacity;
    this.renderHudLayer(ctx, clock);
    ctx.restore();
  }

  bodiesOnScreen() {
    const { camera, player, enemies } = this;
    return [player, ...enemies.filter(({ alive }) => alive)].map((body) => ({ ...camera.worldToScreen(body), radius: body.radius * camera.zoom }));
  }

  renderHealthBar(ctx) {
    const { player, healthBar: bar } = this;
    bar.render(ctx, player.hp / player.maxHp, StatSystem.hpText(player), {
      doomed: PoisonPart.of(player),
      section: (left) => this.spilledBar.render(ctx, bar, player, left),
    });
    this.shieldOutline.render(ctx);
    this.levelBadge.render(ctx, player.level, bar.centerX - bar.width / 2 - CONFIG.hud.levelBadge.gap, bar.y + bar.height / 2);
  }

  renderHudLayer(ctx, clock) {
    this.skillCluster.render(ctx, this.player, clock);
    this.stackBar.render(ctx);
    this.renderHealthBar(ctx);
    const statuses = StatusSystem.collect(this.player, this, clock);
    this.statusBar.render(ctx, statuses);
    statuses.map((_, index) => this.statusBar.position(index)).forEach(({ x, y }) => TouchTargets.circle(x, y, CONFIG.hud.statusBar.size / 2));
    this.ultimateHint.render(ctx, this.player.ultimate, clock, this.game.tutorialProgress.simpleMode);
    if (this.showsPauseButton) this.pauseButton.render(ctx, this.game.input.mouse);
    if (this.showsJournalButton) this.journalButton.render(ctx, this.game.input.mouse, JournalNews.any(this.game.run, this.player));
    if (this.showsCharacterButton) {
      this.characterButton.render(ctx, this.game.input.mouse, LevelSystem.canAffordLevel(this.player) || ClassSystem.hasUpgrade(this.player));
      if (this.player.scroll) this.scrollGlow.render(ctx, this.characterButton, bookOf(this.player.classDef.id));
    }
    if (CONFIG.inventoryDebug) InventoryDebugView.render(ctx, this.player.inventory);
    this.renderRunInfo(ctx);
    this.notice.render(ctx);
    this.renderHud(ctx);
    this.renderOverlay(ctx, clock);
    if (!this.holdsTitles) this.titleCard.render(ctx, this.game.tutorialProgress.simpleMode);
    this.statusBar.renderTooltip(ctx, statuses, this.game.input.mouse, this.game.tutorialProgress.simpleMode);
    if (!this.paused) TopLabel.render(ctx, this.namedTopButtons, this.game.input.mouse, this.game.tutorialProgress.simpleMode);
  }

  runInfoText() {
    return `${this.game.run.difficultyName} · ${this.game.run.formattedPlaytime}`;
  }

  get runInfoY() {
    return TouchMode.on ? TOUCH.topButtons.infoY : CONFIG.hud.runInfo.y;
  }

  runInfoRect() {
    const { right, fontSize } = CONFIG.hud.runInfo;
    const y = this.runInfoY;
    const ctx = CombatState.measureContext ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    ctx.font = `bold ${fontSize}px ${CONFIG.theme.font}`;
    const width = ctx.measureText(this.runInfoText()).width;
    return GuideTarget.rect(ScreenFit.right - right - width, y, width, fontSize);
  }

  renderRunInfo(ctx) {
    const { right, fontSize } = CONFIG.hud.runInfo;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    OutlinedText.render(ctx, this.runInfoText(), ScreenFit.right - right, this.runInfoY, fontSize);
  }

  renderUnderPause() {}

  renderPaused(ctx) {
    if (this.shownBook) {
      this.shownBook.render(ctx, this.characterContext());
      return;
    }
    if (this.game.guide.showingCard) return;
    if (this.hubOpen) {
      this.hub.render(ctx, this.game.input.mouse);
      return;
    }
    this.pauseMenu.render(ctx, this.game, this.game.input.mouse);
  }

  hudAlpha() {
    return this.storyScene?.hudAlpha() ?? this.ultimateScene?.hudAlpha() ?? 1;
  }

  renderSkyLife() {}

  renderLabels() {}

  keptInView() {
    return this.drops.permanentSpots();
  }

  renderScreenTint() {}

  renderHud() {}

  renderArea() {}

  renderOverlay() {}
}
