import { State } from './State.js';
import { CONFIG } from '../data/config.js';
import { StatSystem } from '../systems/StatSystem.js';
import { CombatWorld } from '../world/CombatWorld.js';
import { MapView } from '../views/MapView.js';
import { Camera } from '../world/Camera.js';
import { ProgressBar } from '../ui/ProgressBar.js';
import { LevelSystem } from '../systems/LevelSystem.js';
import { EffectsSystem } from '../systems/EffectsSystem.js';
import { PauseMenu } from '../ui/PauseMenu.js';
import { DeviceStorage } from '../systems/DeviceStorage.js';
import { DamageNumberSystem } from '../effects/DamageNumberSystem.js';
import { ReachIndicator } from '../ui/ReachIndicator.js';
import { DeathEffectSystem } from '../systems/DeathEffectSystem.js';
import { WaterEffects } from '../systems/WaterEffects.js';
import { EventPresenter } from '../systems/presenters/EventPresenter.js';
import { InventoryDebugView } from '../ui/InventoryDebugView.js';
import { SkillCluster } from '../ui/SkillCluster.js';
import { Button } from '../ui/Button.js';
import { TutorialHub } from '../tutorial/TutorialHub.js';
import { TUTORIAL_UI } from '../data/tutorial.js';
import { CharacterScreen } from '../ui/character/CharacterScreen.js';
import { CharacterButton } from '../ui/CharacterButton.js';
import { LevelBadge } from '../ui/LevelBadge.js';
import { NoticeBanner } from '../ui/NoticeBanner.js';
import { OnlineText } from '../systems/online/OnlineText.js';

export class CombatState extends State {
  constructor(game, areaConfig) {
    super(game);
    this.world = this.createWorld(areaConfig);
    this.views = game.views;
    this.mapView = new MapView(this.world.map);
    this.camera = new Camera(CONFIG.canvas.width, CONFIG.canvas.height);
    const { width, height } = CONFIG.canvas;
    const bar = CONFIG.hud.healthBar;
    this.healthBar = new ProgressBar(width / 2, height - bar.bottom - bar.height, bar.width, bar.height, CONFIG.theme.healthBar);
    this.levelBadge = new LevelBadge();
    this.notice = new NoticeBanner(CONFIG.save.updateNotice);
    this.connectionBanner = new NoticeBanner(CONFIG.net.reconnectBanner);
    this.skillCluster = new SkillCluster(width, height);
    this.pointerOverUi = false;
    this.showsHelpButton = true;
    const help = CONFIG.tutorial.helpButton;
    this.helpButton = new Button({ x: width - help.margin - help.size, y: help.margin, width: help.size, height: help.size, label: '?', fontSize: 18 });
    this.characterButton = new CharacterButton({ x: this.helpButton.x - CONFIG.hud.characterButton.gap - help.size, y: help.margin, size: help.size });
    this.characterScreen = new CharacterScreen();
    this.characterQueued = false;
    this.allowsCharacterScreen = true;
    this.hub = new TutorialHub(game.tutorialProgress);
    this.hubSource = null;
    this.session = null;
    this.pausedFlag = false;
    this.pauseMenu = new PauseMenu();
    this.effects = new EffectsSystem();
    this.damageNumbers = new DamageNumberSystem(this.camera);
    this.deathEffects = new DeathEffectSystem();
    this.waterEffects = new WaterEffects();
    this.reachIndicator = new ReachIndicator();
    this.showsReachIndicator = true;
    this.presenter = new EventPresenter(this);
    this.events.listen((type, data) => {
      this.presenter.handle(type, data);
      this.onWorldEvent(type, data);
    });
  }

  static newSeed() {
    return Math.floor(Math.random() * 2 ** 32);
  }

  createWorld(areaConfig) {
    return new CombatWorld(areaConfig, this.game.time, CombatState.newSeed());
  }

  onWorldEvent() {}

  get paused() {
    return this.pausedFlag;
  }

  set paused(paused) {
    if (this.pausedFlag === paused) return;
    this.pausedFlag = paused;
    this.session?.pause(paused);
  }

  get remote() {
    return this.session !== null;
  }

  useSession(params) {
    this.session = params.remote ? this.game.solo : null;
    this.session?.prediction.world.use(this.world);
    return this.remote;
  }

  get playerClock() {
    return this.session?.prediction.active ? this.session.playerClock : this.game.clock;
  }

  applyRemote() {
    if (!this.session) return;
    const lists = this.session.lists;
    if (!lists.player) return;
    const { world } = this;
    world.player = lists.player;
    world.enemies = lists.enemies;
    world.projectiles = lists.projectiles;
    world.drops.drops = lists.drops;
    world.slow = lists.slow;
    this.applyRemoteWorld(this.session.snapshot.world, lists);
    this.game.run.player = lists.player;
  }

  applyRemoteWorld() {}

  presentRemote(events) {
    events.forEach(({ type, data }) => {
      this.presenter.handle(type, data);
      this.onWorldEvent(type, data);
    });
  }

  updateRemoteArea() {}

  get events() {
    return this.world.events;
  }

  get map() {
    return this.world.map;
  }

  get water() {
    return this.world.water;
  }

  get pathfinding() {
    return this.world.pathfinding;
  }

  get drops() {
    return this.world.drops;
  }

  get player() {
    return this.world.player;
  }

  set player(player) {
    this.world.player = player;
  }

  get enemies() {
    return this.world.enemies;
  }

  set enemies(enemies) {
    this.world.enemies = enemies;
  }

  get projectiles() {
    return this.world.projectiles;
  }

  set projectiles(projectiles) {
    this.world.projectiles = projectiles;
  }

  resetCombat() {
    this.paused = false;
    this.world.reset();
    this.effects.clear();
    this.deathEffects.clear();
    this.waterEffects.clear();
    this.damageNumbers.clear();
    this.reachIndicator.reset();
    this.camera.reset();
    this.camera.follow(this.player, this.map, CONFIG.mapVisuals.cameraEdgeMargin);
  }

  update(dt) {
    const { input, clock } = this.game;
    if (input.wasPressed('Escape')) {
      this.pause();
      return;
    }
    if (this.wantsCharacterScreen(input)) this.characterQueued = true;
    if (this.characterQueued && this.canOpenCharacterScreen()) {
      this.characterQueued = false;
      this.openCharacterScreen();
      return;
    }
    this.effects.updateGame(dt);
    if (this.showsHelpButton && this.helpButton.isClicked(input)) {
      this.openHub('help');
      return;
    }
    this.handleHudInput(input);
    this.skillCluster.notePresses(input, this.player);
    this.deathEffects.updateGame(dt);
    this.world.focusSpeed = this.focusScale();
    const frame = input.frame(this.camera.screenToWorld(input.mouse), this.pointerOverUi);
    if (this.remote) this.session.sendInput(frame, this.game.clock);
    else this.world.step(dt, clock, frame);
    this.enemies.forEach((enemy) => this.views.of(enemy).track(this.map));
    this.reachIndicator.update(dt, this.player, this.playerClock);
    this.camera.follow(this.player, this.map, CONFIG.mapVisuals.cameraEdgeMargin);
    if (this.remote) {
      this.updateRemoteArea(dt, clock);
      return;
    }

    if (!this.player.alive) {
      this.onPlayerDefeated();
      return;
    }
    this.updateArea(dt, clock);
  }

  updateArea() {}

  onPlayerDefeated() {}

  pause() {
    this.paused = true;
    this.pauseMenu.open();
  }

  openHub(source) {
    this.paused = true;
    this.hubSource = source;
    this.hub.open({ classId: this.game.run.classId, allowClassChange: false, closeLabel: TUTORIAL_UI.resume });
  }

  reopenHub() {
    this.openHub(this.hubSource ?? 'help');
  }

  updateHub() {
    const { input } = this.game;
    this.hub.update(this.game.step, input.mouse);
    this.game.setPointer(this.hub.isHovering(input.mouse));
    const action = this.hub.handleInput(input);
    if (action?.type === 'start') this.game.startLessonFromRun({ lessonId: action.lessonId, classId: this.game.run.classId });
    if (action?.type !== 'close') return;
    if (this.hubSource === 'pause') this.pauseMenu.open();
    else this.paused = false;
    this.hubSource = null;
  }

  updatePaused() {
    const { input } = this.game;
    if (this.characterScreen.active) {
      this.updateCharacterScreen();
      return;
    }
    if (this.hubSource) {
      this.updateHub();
      return;
    }
    if (input.wasPressed('Escape')) {
      this.paused = false;
      return;
    }
    if (this.pauseMenu.volumeControl.handleInput(input, this.game.audio)) {
      DeviceStorage.saveSettings(this.game.audio.settings);
    }
    const action = this.pauseMenu.handleInput(input);
    this.game.setPointer(this.pauseMenu.isHovering(input.mouse));
    if (action === 'resume') this.paused = false;
    if (action === 'tutorial') this.openHub('pause');
    if (action === 'exit') this.game.exitRun();
  }

  sound(name) {
    this.game.audio.play(name);
  }

  startStunLoop(duration) {
    if (!CONFIG.audio.stunLoopEnabled) return;
    this.game.audio.startLoop('stunLoop', duration + CONFIG.audio.stun.loop.safetyExtra);
  }

  stopStunLoop() {
    this.game.audio.stopLoop('stunLoop');
  }

  canOpenCharacterScreen() {
    return true;
  }

  wantsCharacterScreen(input) {
    if (!this.allowsCharacterScreen || !this.player?.alive) return false;
    return input.wasPressed(CONFIG.characterScreen.key) !== null || (this.showsHelpButton && this.characterButton.isClicked(input));
  }

  openCharacterScreen() {
    const { input } = this.game;
    this.paused = true;
    this.characterScreen.open(this.characterContext());
    this.stopStunLoop();
    input.suppressHeld();
    input.takeWheel();
  }

  updateCharacterScreen() {
    const { input } = this.game;
    this.characterScreen.update(this.game.step, input, this.characterContext());
    this.game.setPointer(this.characterScreen.isHovering(input.mouse));
    if (!this.characterScreen.active) this.closeCharacterScreen();
  }

  closeCharacterScreen() {
    const { clock } = this.game;
    this.paused = false;
    this.game.setPointer(false);
    if (this.characterScreen.levelsGained(this.player) > 0) this.views.of(this.player).startHealGlow();
    if (this.player.isStaggered(clock)) this.startStunLoop(this.player.staggeredUntil - clock);
  }

  characterContext() {
    return { player: this.player, state: this, mouse: this.game.input.mouse };
  }

  handleHudInput(input) {
    const overButtons = this.showsHelpButton && (this.helpButton.contains(input.mouse) || this.characterButton.contains(input.mouse));
    this.pointerOverUi = overButtons;
    if (this.pointerOverUi && input.wasPressed('Mouse0')) input.suppressHeld();
    this.game.setPointer(false);
  }

  updateRealtime(realDt) {
    this.mapView.update(realDt);
    this.waterEffects.update(realDt);
    this.effects.update(realDt);
    this.deathEffects.update(realDt);
    this.damageNumbers.update(realDt);
    this.camera.updateFeel(realDt);
    this.healthBar.update(realDt);
    this.characterButton.update(realDt);
    this.notice.update(realDt);
    this.skillCluster.update(realDt, this.player, this.playerClock);
    if (this.player) this.views.of(this.player).updateRealtime(realDt, this.playerClock, this);
    this.session?.prediction.decay(realDt);
    this.updateConnectionBanner(realDt);
  }

  focusScale() {
    return 1;
  }

  updateConnectionBanner(realDt) {
    const banner = this.connectionBanner;
    if (!this.session?.reconnecting) banner.hide();
    else if (!banner.text) banner.show(OnlineText.pick('soloReconnecting', this.game.online.simple));
    banner.update(realDt);
  }

  dimAmount(clock) {
    const { brightness, fadeIn, fadeOut } = CONFIG.feel.evadeDim;
    const { startedAt, until, focus } = this.world.slow;
    if (!focus) return 0;
    const elapsed = clock - startedAt;
    const remaining = until - clock;
    if (remaining <= 0) return 0;
    return (1 - brightness) * Math.max(0, Math.min(1, elapsed / fadeIn, remaining / fadeOut));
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

  render(ctx) {
    this.session?.prediction.shift();
    this.renderScene(ctx);
    this.session?.prediction.unshift();
  }

  renderScene(ctx) {
    const { clock } = this.game;
    const playerClock = this.playerClock;
    ctx.save();
    this.camera.apply(ctx);
    this.mapView.render(ctx, this.camera, [this.player, ...this.allies(), ...this.enemies]);
    this.renderArea(ctx, clock);
    this.waterEffects.render(ctx);
    this.deathEffects.renderGround(ctx);
    this.drops.drops.forEach((drop) => this.views.render(ctx, drop));
    if (this.showsReachIndicator) this.reachIndicator.render(ctx, this.player, this, playerClock);
    this.views.of(this.player).renderHeavyPreview(ctx, playerClock, this);
    const dim = this.dimAmount(clock);
    const focus = dim > 0 ? this.world.slow.focus : null;
    const playerArrows = this.projectiles.filter((projectile) => projectile.hits === 'enemies');
    this.enemies.filter((enemy) => enemy !== focus).forEach((enemy) => this.views.render(ctx, enemy, clock));
    this.deathEffects.renderBodies(ctx);
    this.projectiles.filter((projectile) => projectile.hits !== 'enemies').forEach((projectile) => this.views.render(ctx, projectile));
    this.effects.renderWorld(ctx);
    if (dim > 0) this.renderDim(ctx, dim);
    if (focus && this.enemies.includes(focus)) this.views.render(ctx, focus, clock);
    playerArrows.forEach((projectile) => this.views.render(ctx, projectile));
    this.effects.renderGame(ctx);
    this.renderAllies(ctx, clock);
    this.views.render(ctx, this.player, playerClock);
    this.effects.renderOver(ctx);
    this.damageNumbers.render(ctx);
    ctx.restore();
    this.renderScreenTint(ctx);
    this.renderHudLayer(ctx, clock);
    this.effects.renderScreen(ctx);
    this.renderUnderPause(ctx);
    if (this.paused) this.renderPaused(ctx);
  }

  renderHudLayer(ctx, clock) {
    this.skillCluster.render(ctx, this.player, this.playerClock);
    this.healthBar.render(ctx, this.player.hp / this.player.maxHp, StatSystem.hpText(this.player));
    const bar = this.healthBar;
    this.levelBadge.render(ctx, this.player.level, bar.centerX - bar.width / 2 - CONFIG.hud.levelBadge.gap, bar.y + bar.height / 2);
    if (this.showsHelpButton) {
      this.helpButton.render(ctx, this.game.input.mouse);
      this.characterButton.render(ctx, this.game.input.mouse, LevelSystem.canAffordLevel(this.player));
    }
    if (CONFIG.inventoryDebug) InventoryDebugView.render(ctx, this.player.inventory);
    this.renderRunInfo(ctx);
    this.notice.render(ctx);
    this.connectionBanner.render(ctx);
    this.renderHud(ctx);
    this.renderOverlay(ctx, clock);
  }

  renderRunInfo(ctx) {
    const { theme } = CONFIG;
    ctx.fillStyle = theme.text;
    ctx.font = `bold 15px ${theme.font}`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillText(`${this.game.run.difficultyName} · ${this.game.run.formattedPlaytime}`, CONFIG.canvas.width - 16, 60);
  }

  renderUnderPause() {}

  allies() {
    return [];
  }

  renderAllies() {}

  renderPaused(ctx) {
    if (this.characterScreen.active) {
      this.characterScreen.render(ctx, this.characterContext());
      return;
    }
    if (this.hubSource) {
      this.hub.render(ctx, this.game.input.mouse);
      return;
    }
    this.pauseMenu.render(ctx, this.game.run, this.game.audio, this.game.input.mouse);
  }

  renderScreenTint() {}

  renderHud() {}

  renderArea() {}

  renderOverlay() {}
}
