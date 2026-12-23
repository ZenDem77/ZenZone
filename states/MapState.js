import { CombatState } from './CombatState.js';
import { CONFIG } from '../data/config.js';
import { getClass } from '../data/classes.js';
import { areaFor } from '../data/areas.js';
import { Landscape } from '../world/Landscape.js';
import { TerrainLayout } from '../world/TerrainLayout.js';
import { CAMP_RULES } from '../data/camps.js';
import { CampRenderer } from '../render/CampRenderer.js';
import { CampSystem } from '../systems/CampSystem.js';
import { RESIDENT_RULES, RESIDENT_VIEW, SETTLEMENT_TEXT } from '../data/settlements.js';
import { ResidentRenderer } from '../render/ResidentRenderer.js';
import { SettlementSystem } from '../systems/SettlementSystem.js';
import { TalkCard } from '../ui/TalkCard.js';
import { OutlinedText } from '../ui/OutlinedText.js';
import { QUEST_VIEW } from '../data/quests.js';
import { QuestRenderer } from '../render/QuestRenderer.js';
import { TitleEffect } from '../systems/TitleEffect.js';
import { QuestSystem } from '../systems/QuestSystem.js';
import { QuestPanel } from '../ui/QuestPanel.js';
import { WildlifeSystem } from '../systems/WildlifeSystem.js';
import { WeatherRenderer } from '../render/WeatherRenderer.js';
import { WeatherSystem } from '../systems/WeatherSystem.js';
import { BIOME_SHAPE } from '../data/biomes.js';
import { AiLodSystem } from '../systems/AiLodSystem.js';
import { SpawnSystem } from '../systems/SpawnSystem.js';
import { BossEntrance } from '../world/BossEntrance.js';
import { ClassSystem } from '../systems/ClassSystem.js';
import { SaveSystem } from '../systems/SaveSystem.js';
import { LOADING_TEXT } from '../data/loading.js';
import { DUNGEON_TEXT } from '../data/dungeonText.js';
import { DUNGEON_THEMES, DUNGEON_VIEW, GATE_RULES } from '../data/dungeons.js';
import { GateRenderer } from '../render/GateRenderer.js';
import { GateSystem } from '../systems/GateSystem.js';
import { WORLD_MAP_TEXT } from '../data/worldmap.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { WaypointRenderer } from '../render/WaypointRenderer.js';
import { Minimap } from '../ui/Minimap.js';
import { NoticeBanner } from '../ui/NoticeBanner.js';
import { WorldMap } from '../ui/WorldMap.js';
import { SnapshotSystem } from '../systems/SnapshotSystem.js';
import { GuideTarget } from '../guide/GuideTarget.js';

export class MapState extends CombatState {
  constructor(game) {
    super(game, areaFor(1));
    this.lod = new AiLodSystem();
    this.gates = new GateSystem();
    this.minimap = new Minimap(CONFIG.canvas.width);
    this.worldMap = new WorldMap();
    this.talk = new TalkCard();
    this.quests = null;
    this.errand = null;
    this.areaNotice = new NoticeBanner(CONFIG.worldMap.notice);
    this.worldReady = false;
    this.autosaves = true;
    this.showsGuide = true;
    this.observesGuide = true;
  }

  loadArea(area) {
    if (this.area === area) return;
    this.area = area;
    const landscape = area.landscape ? new Landscape(area) : null;
    super.loadArea({ ...area, landscape, obstacles: TerrainLayout.obstacles(area, landscape) });
    this.entrance = new BossEntrance(area.bossEntrance);
    this.spawner = new SpawnSystem(this.map, this.entrance, area.population, area.roamingLegends);
    this.camps = landscape ? new CampSystem(landscape.camps) : null;
    this.settlements = landscape?.settlements.length ? new SettlementSystem(landscape.settlements) : null;
    this.wildlife = landscape ? new WildlifeSystem(this.map, this.water) : null;
    this.weather = landscape ? new WeatherSystem(this.map, landscape.weather) : null;
    this.weatherView = landscape ? new WeatherRenderer(this.weather) : null;
    this.biome = null;
    this.worldReady = false;
  }

  loadSteps() {
    const steps = this.buildSteps();
    return steps.length ? [() => this.map.image, ...steps] : [];
  }

  loadInfo() {
    const { run, tutorialProgress } = this.game;
    const { simpleMode } = tutorialProgress;
    return { title: this.area.name, subtitle: TutorialText.pick(LOADING_TEXT.arrive, simpleMode), theme: this.area.grade, difficulty: run.difficulty, simple: simpleMode };
  }

  get landmarks() {
    return this.map.landscape ?? { waypoints: [], camps: [] };
  }

  mapMarkers() {
    const { discoveries } = this.game.run;
    const waypoints = this.landmarks.waypoints.map((waypoint) => ({ ...waypoint, type: 'waypoint', unlocked: discoveries.has('waypoints', this.area.id, waypoint.id) }));
    const camps = (this.camps?.camps ?? [])
      .filter((camp) => discoveries.has('camps', this.area.id, camp.id))
      .map(({ id, x, y, status, settings }) => ({ type: 'camp', id, x, y, status, name: settings.name }));
    const gates = this.game.run.gates.open.map(({ id, x, y, rank, level, theme, story }) => ({ type: 'gate', id, x, y, rank, level, story, name: story ? TutorialText.pick(DUNGEON_TEXT.gate.story, this.game.tutorialProgress.simpleMode) : DUNGEON_THEMES[theme].name }));
    const settlements = (this.settlements?.settlements ?? []).map(({ id, mark, name, kind }) => ({ type: 'settlement', id, ...mark, name, kind, known: discoveries.has('settlements', this.area.id, id), ...this.townNews(id) }));
    return [...settlements, ...camps, ...waypoints, ...gates, ...(this.quests?.markers(this) ?? []), { type: 'entrance', id: 'entrance', x: this.entrance.x, y: this.entrance.y }];
  }

  townNews(place) {
    const { quests } = this.game.run;
    return { asking: quests.asking(place), trust: quests.rank(place) };
  }

  get pin() {
    return this.game.run.discoveries.pins[this.area.id] ?? null;
  }

  setPin(point) {
    const { pins } = this.game.run.discoveries;
    if (point) pins[this.area.id] = point;
    else delete pins[this.area.id];
  }

  isFighting() {
    return this.enemies.some((enemy) => enemy.alive && CONFIG.audio.ambience.restlessStates.includes(enemy.state));
  }

  update(dt) {
    const { input } = this.game;
    if (!this.dying && !input.wasPressed('Escape') && (input.wasPressed(CONFIG.worldMap.key) || (input.wasPressed('Mouse0') && this.minimap.contains(input.mouse)))) {
      this.openMap();
      return;
    }
    if (this.wantsToTalk(input)) {
      this.openTalk(this.hovered ?? this.settlements.listener);
      return;
    }
    super.update(dt);
  }

  get hovered() {
    if (!this.settlements?.current) return null;
    return this.settlements.residentAt(this.camera.screenToWorld(this.game.input.mouse), this.player);
  }

  wantsToTalk(input) {
    if (this.dying || !this.settlements?.current) return false;
    if (input.wasPressed(RESIDENT_RULES.key)) return this.settlements.listener !== null;
    return Boolean(input.wasPressed('Mouse0') && !this.isOverHud(input.mouse) && this.hovered);
  }

  isOverHud(mouse) {
    return this.helpButton.contains(mouse) || this.characterButton.contains(mouse);
  }

  handleHudInput(input) {
    super.handleHudInput(input);
    if (this.pointerOverUi || !this.hovered) return;
    this.pointerOverUi = true;
    this.game.setPointer(true);
  }

  openTalk(resident) {
    const { run, input, tutorialProgress } = this.game;
    const { lines, again } = resident.spec;
    const first = run.discoveries.add('residents', this.area.id, resident.id);
    this.paused = true;
    this.stopStunLoop();
    input.suppressHeld();
    run.quests.countTalk(resident.id);
    const errand = this.quests.conversation(resident, this);
    const pages = errand ? [...(first ? lines : []), ...errand.pages] : first ? lines : [again];
    this.errand = errand;
    this.talk.open(resident, pages, tutorialProgress.simpleMode, { values: errand?.values, note: errand?.offer ? this.quests.offerNote(errand.offer, tutorialProgress.simpleMode) : null });
    this.sound('mumble', { at: resident });
    this.game.setPointer(false);
  }

  updateTalk() {
    const { input, step } = this.game;
    this.talk.update(step, input);
    this.game.setPointer(this.talk.active && this.talk.isHovering(input.mouse));
    if (this.talk.active) return;
    this.paused = false;
    input.suppressHeld();
    this.settleErrand();
  }

  settleErrand() {
    const { errand } = this;
    const { resident, accepted } = this.talk.last;
    this.errand = null;
    if (errand?.finish) this.quests.finish(errand.finish, resident, this);
    if (errand?.offer && accepted) this.quests.accept(errand.offer, resident, this);
  }

  hudAlpha() {
    return this.talk.active ? 0 : super.hudAlpha();
  }

  onSettlementEntered({ id, name }) {
    this.announce(SETTLEMENT_TEXT.enter, name);
    this.sound('townEnter');
    if (this.game.run.discoveries.add('settlements', this.area.id, id)) this.game.saveRun();
  }

  openMap() {
    const { run, tutorialProgress } = this.game;
    this.paused = true;
    this.stopStunLoop();
    this.game.input.suppressHeld();
    this.game.input.takeWheel();
    this.worldMap.open({
      map: this.map,
      player: this.player,
      title: this.area.name,
      subtitle: run.difficultyName,
      simple: tutorialProgress.simpleMode,
      markers: () => this.mapMarkers(),
      pin: () => this.pin,
      setPin: (point) => this.setPin(point),
      canTravel: () => !this.isFighting(),
    });
  }

  updatePaused() {
    if (this.talk.active) {
      this.updateTalk();
      return;
    }
    if (!this.worldMap.active || this.game.guide.showingCard) {
      super.updatePaused();
      return;
    }
    const { input, clock } = this.game;
    const action = this.worldMap.update(this.game.step, input);
    this.game.setPointer(this.worldMap.active && this.worldMap.isHovering(input.mouse));
    if (this.worldMap.active) return;
    this.paused = false;
    if (action?.type === 'travel') this.travelTo(action.id);
    else if (this.player.isStaggered(clock)) this.startStunLoop(this.player.staggeredUntil - clock);
  }

  renderPaused(ctx) {
    if (this.talk.active) this.talk.render(ctx, this.game.input.mouse);
    else if (this.worldMap.active) this.worldMap.render(ctx, this.game.input.mouse);
    else super.renderPaused(ctx);
  }

  travelTo(id) {
    const waypoint = this.landmarks.waypoints.find((entry) => entry.id === id);
    this.player.resetMotion();
    this.player.x = waypoint.x;
    this.player.y = waypoint.y + CONFIG.landscape.waypoint.arrive;
    this.map.resolveCircle(this.player);
    this.resetCombat();
    this.sound('waypointTravel');
    const { visuals } = this.map;
    const { ground } = CONFIG.mapVisuals;
    const steps = Array.from({ length: ground.chunksOnScreen }, (_, index) => () => visuals.ground.prepare(this.camera.visibleBounds(), index));
    const subtitle = TutorialText.pick(LOADING_TEXT.travel, this.game.tutorialProgress.simpleMode);
    this.game.showLoading([...steps, () => this.render(this.game.ctx)], { title: waypoint.name, subtitle, minTime: CONFIG.loading.shortTime });
  }

  onCampFound(camp) {
    this.game.run.discoveries.add('camps', this.area.id, camp.id);
  }

  onCampCleared(camp, chest) {
    const { ring } = CONFIG.landscape.camp.chest;
    this.sound('campCleared');
    this.announce(WORLD_MAP_TEXT.camp.done, camp.settings.name);
    this.player.title.count('camps');
    if (camp.type === 'sleepy' && !camp.noticed) this.awardTitle('nightThief');
    this.effects.ring(chest.x, chest.y, ring.color, ring);
  }

  onChestOpened(camp, chest, exp) {
    const { ring } = CONFIG.landscape.camp.chest;
    this.sound('chestOpen', { at: chest });
    this.effects.ring(chest.x, chest.y, ring.color, ring);
    this.drops.scatter(exp, chest, this.game.run.difficulty, CAMP_RULES.chest.maxPieces);
    this.game.saveRun();
  }

  get soundscape() {
    return (this.player && this.map.biomeAt(this.player)?.id) ?? super.soundscape;
  }

  weatherBeds(player) {
    return this.weather?.beds(player) ?? [];
  }

  updateBiome() {
    const { enterDepth } = BIOME_SHAPE;
    if (this.biome && this.biome.depth(this.player) < -enterDepth) this.biome = null;
    const entered = this.map.biomes.find((biome) => biome !== this.biome && biome.depth(this.player) > enterDepth);
    if (!entered) return;
    this.biome = entered;
    this.announce(WORLD_MAP_TEXT.biome[entered.id], entered.name);
  }

  natureNear(player) {
    const { landscape } = this.map;
    if (!landscape) return {};
    return {
      rivers: landscape.rivers.map((river) => river.nearest(player)),
      falls: landscape.falls.map(({ baseX, baseY }) => ({ x: baseX, y: baseY })),
      fires: [...this.camps.camps.filter(({ status }) => status === 'held'), ...landscape.settlements.flatMap(({ fires }) => fires)],
    };
  }

  updateWaypoints() {
    const { discoveries } = this.game.run;
    for (const waypoint of this.landmarks.waypoints) {
      if (Math.hypot(waypoint.x - this.player.x, waypoint.y - this.player.y) > CONFIG.landscape.waypoint.reach) continue;
      if (!discoveries.add('waypoints', this.area.id, waypoint.id)) continue;
      this.announce(WORLD_MAP_TEXT.waypoint.woken, waypoint.name);
      this.sound('waypointWake', { at: waypoint });
      this.effects.ring(waypoint.x, waypoint.y, CONFIG.landscape.waypoint.awake.face, CONFIG.landscape.waypoint.ring);
      this.game.saveRun();
    }
  }

  announce(entry, name, values = {}) {
    const mapKey = CONFIG.worldMap.key.replace('Key', '');
    this.areaNotice.show(TutorialText.pick(entry, this.game.tutorialProgress.simpleMode, { ...TutorialText.values(), name, mapKey, ...values }));
  }

  updateRealtime(realDt) {
    this.areaNotice.update(realDt);
    if (!this.paused) {
      this.wildlife?.update(realDt, this);
      this.weather?.update(realDt);
    }
    super.updateRealtime(realDt);
  }

  renderOverlay(ctx) {
    this.areaNotice.render(ctx);
  }

  renderSkyLife(ctx) {
    this.wildlife?.renderSky(ctx, this.camera.visibleBounds());
    this.mapMarkers().filter((marker) => marker.type === 'waypoint' && this.isOnScreen(marker)).forEach((marker) => WaypointRenderer.render(ctx, marker, this.map.visuals.time));
    this.weatherView?.render(ctx, this.camera.visibleBounds(), this.cueFocus.amount);
  }

  nearEnemies() {
    return AiLodSystem.active(this.enemies, this.player);
  }

  updateEnemies(dt, clock) {
    this.lod.update(dt, clock, this);
  }

  enter(params) {
    this.worldMap.active = false;
    this.talk.close();
    const { settings } = this.game.run;
    this.loadArea(areaFor(this.game.run.difficulty));
    this.spawner.setDifficulty(settings, this.game.run.difficulty);
    this.game.run.gates.enterArea(this.area.id, this.game.run.difficulty);
    this.gates.reset();
    this.quests = this.settlements ? new QuestSystem(this.game.run) : null;
    this.quests?.reset();
    this.errand = null;
    this.settlements?.reset();
    if (params.resume) {
      this.player = params.player;
      const start = params.at ?? (params.rescale ? this.map.center : this.entrance.exitPoint);
      this.player.x = start.x;
      this.player.y = start.y;
      this.player.resetMotion();
    } else {
      const { x, y } = this.map.center;
      const classDef = getClass(params.classId);
      this.player = new classDef.entity(classDef, x, y);
      if (params.saveData) SaveSystem.applyToPlayer(params.saveData, this.player);
      ClassSystem.claimCrystals(this.game.run, this.player);
      if (params.saveData?.updateNotice) {
        this.notice.show(CONFIG.save.updateNotice.text);
        SaveSystem.acknowledgeNotice(this.game.run.slot);
      }
      if (params.atEntrance && !params.snapshot) {
        this.player.x = this.entrance.exitPoint.x;
        this.player.y = this.entrance.exitPoint.y;
      }
    }
    this.game.run.player = this.player;
    this.titleCard.clear();
    this.player.title ??= new TitleEffect(this.player, this.game.run.titles);
    this.player.title.refresh();
    this.player.levelCap = settings.levelCap;
    this.player.difficulty = this.game.run.difficulty;
    const { snapshot } = params;
    if (snapshot) this.restoreWorld(this.fitWorld(snapshot));
    else if (!params.resume || params.rescale || !this.worldReady) this.spawnWorld();
    if (snapshot?.area === 'map') SnapshotSystem.restorePlayer(this.player, snapshot.player, this.game.clock);
    this.clearSettledGround();
    this.resetCombat();
    this.autosaveTimer = 0;
    if (params.message) this.announce(params.message);
    const gate = snapshot?.area === 'dungeon' ? this.game.run.gates.find(snapshot.dungeon.gateId) : null;
    if (gate) this.game.changeState('Dungeon', { player: this.player, gate, snapshot });
    if (snapshot?.area === 'bossRoom') this.game.changeState('BossRoom', { player: this.player, snapshot });
  }

  clearSettledGround() {
    this.player.sheltered = Boolean(this.settlements?.at(this.player));
    if (!this.settlements) return;
    this.map.resolveCircle(this.player);
    for (const enemy of this.enemies) {
      this.map.resolveCircle(enemy);
      if (!this.settlements.at(enemy.home)) continue;
      const home = { ...enemy.home, radius: enemy.radius, outsider: true };
      this.map.resolveCircle(home);
      enemy.home = { x: home.x, y: home.y };
    }
    GateSystem.freeBlocked(this);
  }

  fitWorld(snapshot) {
    const { map } = snapshot;
    if ((map.area ?? areaFor(1).id) === this.area.id) return map;
    const { center } = this.map;
    if (snapshot.area === 'map') Object.assign(snapshot.player, center);
    const drops = map.drops.filter(Boolean).map((drop, index) => {
      const angle = index * CONFIG.itemDrops.movedSpread.angle;
      const distance = CONFIG.itemDrops.movedSpread.distance * Math.sqrt(index + 1);
      return { ...drop, x: center.x + Math.cos(angle) * distance, y: center.y + Math.sin(angle) * distance };
    });
    return { enemies: null, drops };
  }

  spawnWorld() {
    this.enemies = this.spawner.spawnInitial(this.player, this.camps);
    this.drops.clear();
    this.worldReady = true;
  }

  restoreWorld(saved) {
    this.enemies = saved.enemies ? this.spawner.restore(this.player, saved) : this.spawner.spawnInitial(this.player, this.camps);
    if (saved.enemies) this.camps?.restore(saved.camps, this.enemies);
    this.drops.clear();
    saved.drops.map(SnapshotSystem.restoreDrop).filter(Boolean).forEach((drop) => this.drops.add(drop));
    this.worldReady = true;
  }

  snapshotWorld() {
    return {
      area: this.area.id,
      enemies: this.enemies.filter((enemy) => enemy.alive && !enemy.quest).map(SnapshotSystem.captureEnemy),
      pending: this.spawner.snapshotPending(),
      ...(this.camps ? { camps: this.camps.snapshot() } : {}),
      drops: this.drops.drops.filter((drop) => drop.alive).map(SnapshotSystem.captureDrop),
    };
  }

  snapshot(player = this.player, atEntrance = false) {
    const position = atEntrance ? this.entrance.exitPoint : player;
    return { area: 'map', player: SnapshotSystem.capturePlayer(player, this.game.clock, position), map: this.snapshotWorld() };
  }

  onEnemyDefeated(enemy) {
    if (enemy.quest) this.quests?.onFallen(enemy);
    else if (enemy.camp) this.camps.onDefeated(enemy);
    else this.spawner.queueRespawn(enemy);
    super.onEnemyDefeated(enemy);
  }

  rewardKill(enemy) {
    super.rewardKill(enemy);
    this.quests?.onKill(enemy, this);
  }

  updateArea(dt) {
    this.spawner.update(dt, this.player, this.enemies);
    this.updateBiome();
    this.updateWaypoints();
    this.camps?.update(dt, this);
    this.settlements?.update(dt, this);
    this.quests?.update(dt, this);
    this.grantTitles();
    const gate = this.gates.update(dt, this);
    if (gate) {
      this.enterGate(gate);
      return;
    }
    if (!this.entrance.touches(this.player)) return;
    this.player.resetMotion();
    this.drops.collectPermanent(this.player);
    this.sound('portalEnter');
    if (this.game.run.bossDefeated) this.game.changeState('End', { result: 'win', player: this.player });
    else this.game.changeState('BossRoom', { player: this.player });
  }

  onGateOpened({ rank }) {
    this.announce(DUNGEON_TEXT.gate.opened, '', { rank });
    this.sound('portalOpen');
    this.game.saveRun();
  }

  enterGate(gate) {
    this.player.resetMotion();
    this.drops.collectPermanent(this.player);
    this.sound('portalEnter');
    this.game.changeState('Dungeon', { player: this.player, gate });
    this.game.saveRun();
  }

  static besideGate({ x, y }) {
    return { x, y: y + GATE_RULES.exitOffset };
  }

  get portal() {
    return this.entrance;
  }

  renderHud(ctx) {
    this.minimap.render(ctx, {
      player: this.player,
      enemies: this.enemies,
      map: this.map,
      markers: this.mapMarkers(),
      pin: this.pin,
      mouse: this.game.input.mouse,
    });
    this.renderQuestPanel(ctx);
  }

  renderQuestPanel(ctx) {
    const { quests } = this.game.run;
    const quest = quests.find(quests.tracked);
    if (!this.quests || !quest) return;
    const target = this.quests.target(quest, this);
    const distance = target ? Math.hypot(target.x - this.player.x, target.y - this.player.y) : null;
    QuestPanel.render(ctx, quest, distance, this.game.tutorialProgress.simpleMode);
  }

  guideTarget(name, context) {
    if (name === 'entrance') return this.worldTarget(this.entrance, this.entrance.radius);
    if (name !== 'minimapEntrance') return super.guideTarget(name, context);
    const marker = this.minimap.entrancePoint(this.player, this.entrance);
    if (marker) return GuideTarget.circle(marker.x, marker.y, CONFIG.minimap.entranceSize);
    return GuideTarget.circle(this.minimap.centerX, this.minimap.centerY, this.minimap.radius);
  }

  visibleGates() {
    const { left, right, top, bottom } = this.camera.visibleBounds();
    const { margin } = DUNGEON_VIEW.gate;
    return this.game.run.gates.open.filter(({ x, y }) => x > left - margin && x < right + margin && y > top - margin && y < bottom + margin);
  }

  renderGates(ctx) {
    this.visibleGates().forEach((gate) => GateRenderer.render(ctx, gate, { time: this.map.visuals.time, progress: this.gates.progress(gate) }));
  }

  renderLabels(ctx) {
    const { run, tutorialProgress } = this.game;
    const near = GateSystem.nearest(run.gates, this.player);
    this.entrance.renderLabel(ctx);
    if (this.quests) QuestRenderer.renderLabels(ctx, this, tutorialProgress.simpleMode);
    if (!this.talk.active) this.renderTalkLabel(ctx, tutorialProgress.simpleMode);
    this.visibleGates().forEach((gate) => GateRenderer.renderLabel(ctx, gate, { near: gate === near, simple: tutorialProgress.simpleMode }));
  }

  renderTalkLabel(ctx, simple) {
    const resident = this.hovered ?? this.settlements?.listener;
    if (!resident) return;
    const { lift, drop, name, hint, gap } = RESIDENT_VIEW.label;
    const y = this.player.y < resident.y ? resident.y + drop + gap : resident.y - lift;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    OutlinedText.render(ctx, resident.name, resident.x, y - gap, name);
    OutlinedText.render(ctx, TutorialText.pick(SETTLEMENT_TEXT.talk, simple, TutorialText.values()), resident.x, y, hint);
    ctx.restore();
  }

  keptInView() {
    const { radius } = GATE_RULES;
    const residents = this.settlements?.nearby(this.player) ?? [];
    const sites = this.game.run.quests.active.filter(({ site }) => site).map(({ site }) => ({ ...site, radius: QUEST_VIEW.keep }));
    return [...super.keptInView(), ...residents, ...sites, this.entrance, ...this.visibleGates().map(({ x, y }) => ({ x, y, radius }))];
  }

  renderSettlements(ctx, view, time) {
    if (!this.settlements) return;
    const { margin } = CONFIG.landscape.camp;
    const seen = ({ x, y }) => x > view.left - margin && x < view.right + margin && y > view.top - margin && y < view.bottom + margin;
    this.settlements.settlements.flatMap(({ fires }) => fires).filter(seen).forEach((fire) => CampRenderer.fire(ctx, fire, time, true));
    this.settlements.residents.filter(seen).sort((a, b) => a.y - b.y).forEach((resident) => ResidentRenderer.render(ctx, resident));
  }

  renderArea(ctx, clock) {
    if (this.camps) {
      const { visuals } = this.map;
      const view = this.camera.visibleBounds();
      const { margin } = CONFIG.landscape.camp;
      CampRenderer.render(ctx, this.camps.camps.filter(({ x, y }) => x > view.left - margin && x < view.right + margin && y > view.top - margin && y < view.bottom + margin), visuals.time);
      this.wildlife.renderGround(ctx, view);
      this.renderSettlements(ctx, view, visuals.time);
    }
    if (this.quests) QuestRenderer.render(ctx, this, this.map.visuals.time);
    this.entrance.render(ctx, clock);
    this.renderGates(ctx);
  }
}
