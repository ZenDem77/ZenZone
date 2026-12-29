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
import { TotemGuard } from '../systems/TotemGuard.js';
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
import { PathHint } from '../systems/PathHint.js';
import { KiyoSystem } from '../systems/KiyoSystem.js';
import { PathfindingSystem } from '../systems/PathfindingSystem.js';
import { FirstSight } from '../cinematics/kiyo/FirstSight.js';
import { WorldTrip } from '../systems/WorldTrip.js';
import { WorldName } from '../ui/WorldName.js';
import { CROSSING } from '../data/crossing.js';
import { CinematicOverlay } from '../cinematics/CinematicOverlay.js';
import { PATH_HINT_RULES } from '../data/pathHints.js';
import { SaveSystem } from '../systems/SaveSystem.js';
import { LOADING_TEXT } from '../data/loading.js';
import { DUNGEON_TEXT } from '../data/dungeonText.js';
import { DUNGEON_THEMES, DUNGEON_VIEW, GATE_RULES } from '../data/dungeons.js';
import { GateRenderer } from '../render/GateRenderer.js';
import { GateSystem } from '../systems/GateSystem.js';
import { WORLD_MAP_TEXT } from '../data/worldmap.js';
import { TouchWords } from '../tutorial/TouchWords.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { WaypointRenderer } from '../render/WaypointRenderer.js';
import { BossPanel } from '../ui/BossPanel.js';
import { Minimap } from '../ui/Minimap.js';
import { NoticeBanner } from '../ui/NoticeBanner.js';
import { WorldMap } from '../ui/WorldMap.js';
import { SnapshotSystem } from '../systems/SnapshotSystem.js';
import { CharmWake } from '../cinematics/CharmWake.js';
import { NamingScene } from '../cinematics/NamingScene.js';
import { VioletCharm } from '../cinematics/VioletCharm.js';
import { NAMING_TEXT, SNOW_LINES, YSOLDE_AFTER } from '../data/companionText.js';
import { ITEM_TEXT, WAYSTONE } from '../data/usableItems.js';
import { Charm } from '../entities/Charm.js';
import { WaystoneRenderer } from '../render/WaystoneRenderer.js';
import { BondSystem } from '../systems/BondSystem.js';
import { BaitSystem } from '../systems/BaitSystem.js';
import { WhistleSystem } from '../systems/WhistleSystem.js';
import { Discoveries } from '../world/Discoveries.js';
import { DialogueScene } from '../cinematics/DialogueScene.js';
import { EBBA_AFTER, STORY_TALKS, TOBIN_COAT, ZAHRA_AFTER } from '../data/storyText.js';
import { QUESTS } from '../data/quests.js';
import { SONG_RULES } from '../data/song.js';
import { StoryProgress } from '../systems/StoryProgress.js';
import { StorySpots } from '../systems/StorySpots.js';
import { MoonglassSystem } from '../systems/MoonglassSystem.js';
import { MoonglassSight } from '../cinematics/MoonglassSight.js';
import { ArenaSink } from '../cinematics/ArenaSink.js';
import { ArenaReward } from '../systems/ArenaReward.js';
import { ArenaVisit } from '../systems/ArenaVisit.js';
import { BossList } from '../ui/arena/BossList.js';
import { ChapterCard } from '../ui/ChapterCard.js';
import { STORY_HINTS } from '../data/storyQuest.js';
import { PageNote } from '../ui/PageNote.js';
import { Subtitle } from '../ui/Subtitle.js';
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
    this.lair = null;
    this.moonglass = null;
    this.bossList = new BossList(game);
    this.bossPanel = new BossPanel();
    this.whistle = new WhistleSystem();
    this.bait = new BaitSystem();
    this.campfire = null;
    this.charm = null;
    this.naming = null;
    this.areaNotice = new NoticeBanner(CONFIG.worldMap.notice);
    this.subtitle = new Subtitle((name, options) => this.sound(name, options));
    this.pageNote = new PageNote();
    this.chapterCard = new ChapterCard();
    this.arriving = 0;
    this.veil = 0;
    this.doorHinted = false;
    this.spots = new StorySpots(this);
    this.worldReady = false;
    this.autosaves = true;
    this.showsGuide = true;
    this.observesGuide = true;
  }

  exit() {
    super.exit();
    this.lair?.deep.free();
  }

  settleLair(den) {
    this.map.shunned = this.lair.fear.strips;
    this.pathfinding = new PathfindingSystem(this.map.forOutsiders);
    Object.assign(den, { stirs: () => this.lair.stirs, renderDeep: (ctx, view) => this.lair.renderDeep(ctx, view, this), tossed: (pad) => this.lair.storm.tossed(pad) });
  }

  loadArea(area) {
    if (this.area === area) return;
    this.lair?.deep.free();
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
    const den = this.water.ponds.find(({ lair }) => lair);
    this.lair = den ? new KiyoSystem(den, this.map) : null;
    if (den) this.settleLair(den);
    this.moonglass = landscape?.moonglass ? new MoonglassSystem(landscape) : null;
    this.biome = null;
    this.worldReady = false;
  }

  loadSteps() {
    const steps = this.buildSteps();
    return [...(steps.length ? [() => this.map.image.canvas, ...steps] : []), ...this.ultimateSteps()];
  }

  loadInfo() {
    const { run, tutorialProgress } = this.game;
    const { simpleMode } = tutorialProgress;
    return { title: this.area.name, subtitle: WorldName.line(run.difficulty, simpleMode), theme: this.area.grade, difficulty: run.difficulty, simple: simpleMode };
  }

  get landmarks() {
    return this.map.landscape ?? { waypoints: [], camps: [] };
  }

  waypointMarkers() {
    const { discoveries } = this.game.run;
    return this.landmarks.waypoints.map((waypoint) => ({ ...waypoint, type: 'waypoint', unlocked: discoveries.has('waypoints', this.area.id, waypoint.id) }));
  }

  mapMarkers() {
    const { discoveries } = this.game.run;
    const camps = (this.camps?.camps ?? [])
      .filter((camp) => discoveries.has('camps', this.area.id, camp.id))
      .map(({ id, x, y, status, settings }) => ({ type: 'camp', id, x, y, status, name: settings.name }));
    const gates = this.game.run.gates.open.map(({ id, x, y, rank, level, theme, story, extra }) => ({ type: 'gate', id, x, y, rank, level, story, extra, name: story ? TutorialText.pick(DUNGEON_TEXT.gate.story, this.game.tutorialProgress.simpleMode) : DUNGEON_THEMES[theme].name }));
    const settlements = (this.settlements?.settlements ?? []).map(({ id, mark, name, kind }) => ({ type: 'settlement', id, ...mark, name, kind, known: discoveries.has('settlements', this.area.id, id), ...this.townNews(id) }));
    const { waystone } = this;
    const own = waystone ? [{ type: 'waystone', id: WAYSTONE.id, x: waystone.x, y: waystone.y, name: TutorialText.pick(ITEM_TEXT.waystone.name, this.game.tutorialProgress.simpleMode) }] : [];
    return [...settlements, ...camps, ...this.waypointMarkers(), ...own, ...gates, ...(this.quests?.markers(this) ?? []), ...this.spots.markers(), ...this.chimes(), { type: 'entrance', id: 'entrance', x: this.entrance.x, y: this.entrance.y }];
  }

  chimes() {
    if (!this.charm || !this.game.run.story.told.includes('chime')) return [];
    return [{ type: 'chime', id: 'chime', x: this.charm.x, y: this.charm.y }];
  }

  get charmWaits() {
    return PathHint.for(this.game.run)?.needs === 'snow';
  }

  hintAtDoor(hint) {
    if (this.clockOfHint !== null && this.game.clock - this.clockOfHint < PATH_HINT_RULES.every) return;
    this.clockOfHint = this.game.clock;
    this.announce(hint.text, '');
    this.sound('doorHush');
    if (hint.needs !== 'snow') return;
    this.sound('charmChime');
    if (this.game.run.story.tell('chime')) this.game.saveRun();
  }

  get waystone() {
    const { waystone } = this.game.run;
    return waystone?.area === this.area.id ? waystone : null;
  }

  get canReplay() {
    return !this.isFighting();
  }

  get itemPlace() {
    return 'map';
  }

  tell(entry, values) {
    this.announce(entry, '', values);
  }

  frightening() {
    const { run } = this.game;
    return run.story.violet ? [] : [this.entrance, ...run.gates.open];
  }

  curiosities() {
    return [...this.drops.drops, ...this.landmarks.waypoints, ...(this.wildlife?.grounded ?? [])];
  }

  hiddenPlaces() {
    const { discoveries } = this.game.run;
    const unknown = (kind) => (this.landmarks[kind] ?? []).filter(({ id }) => !discoveries.has(kind, this.area.id, id));
    return [...unknown('waypoints'), ...unknown('camps')];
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

  get boss() {
    return this.lair?.head ?? null;
  }

  resetCombat() {
    this.lair?.clear(this);
    super.resetCombat();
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
    if (!this.dying && (this.spots.open(input) || this.moonglass?.open(input, this))) return;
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

  get touchMode() {
    return this.worldMap.active ? 'map' : super.touchMode;
  }

  get touchAction() {
    return Boolean(this.settlements?.current && this.settlements.listener) || ((this.spots.near !== null || this.moonglass?.near) && !this.isFighting());
  }

  wantsToTalk(input) {
    if (this.dying || !this.settlements?.current) return false;
    if (input.wasPressed(RESIDENT_RULES.key)) return this.settlements.listener !== null;
    return Boolean(input.wasPressed('Mouse0') && !this.isOverHud(input.mouse) && this.hovered);
  }

  isOverHud(mouse) {
    return this.isOverTopButtons(mouse);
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
    if (resident.id === 'ysolde' && StoryProgress.doorWaitsInBook(run)) {
      this.openBook(resident, first ? lines : []);
      return;
    }
    const errand = this.quests.conversation(resident, this);
    if (errand?.scene) {
      this.openStory(resident, errand, first ? lines : []);
      return;
    }
    const words = this.storyWords(resident.id, first, errand) ?? this.snowWords(resident.id, first, errand);
    const pages = words ?? (errand ? [...(first ? lines : []), ...errand.pages] : first ? lines : [again]);
    this.errand = errand;
    this.talk.open(resident, pages, tutorialProgress.simpleMode, { values: errand?.values, note: errand?.offer ? this.quests.offerNote(errand.offer, tutorialProgress.simpleMode) : null });
    this.sound('mumble', { at: resident });
    this.game.setPointer(false);
  }

  openStory(resident, errand, greeting) {
    this.speak(resident, [...greeting.map((text) => ({ who: resident.id, text })), ...errand.scene], () => {
      if (errand.finish) this.quests.finish(errand.finish, resident, this);
      if (errand.offer) this.quests.accept(errand.offer, resident, this);
      if (errand.scene === STORY_TALKS.book) this.openDoor(resident);
    });
  }

  openBook(resident, greeting) {
    this.speak(resident, [...greeting.map((text) => ({ who: resident.id, text })), ...STORY_TALKS.book], () => this.openDoor(resident));
  }

  openDoor(resident) {
    this.recallDoor(() => this.speak(resident, STORY_TALKS.echoes.done));
  }

  recallDoor(onClose = null) {
    this.game.openMemory('door', { onClose: () => {
      this.game.run.story.door = true;
      this.game.saveRun();
      onClose?.();
    } });
  }

  speak(resident, lines, onEnd) {
    this.paused = false;
    this.playScene(new DialogueScene(this, resident, lines, { score: this.storySong, onEnd }));
  }

  say(who, entry) {
    this.subtitle.say(who, entry, this.game.tutorialProgress.simpleMode);
  }

  get holdsTitles() {
    return this.chapterCard.quest !== null || super.holdsTitles;
  }

  get placeNotice() {
    return this.areaNotice;
  }

  openChapter(quest) {
    this.areaNotice.clear();
    this.chapterCard.show(quest);
    this.sound(`chapter${StoryProgress.chapters.indexOf(quest.id) + 1}`);
  }

  showPage(index) {
    this.pageNote.show(index);
    this.sound('pageNote');
  }

  get score() {
    if (this.storyScene || !this.quests || !this.player || this.isFighting()) return super.score;
    const waiting = this.settlements.nearby(this.player, SONG_RULES.near).some((resident) => this.hasChapter(resident));
    return waiting || this.spots.near ? this.storySong : null;
  }

  hasChapter(resident) {
    const { run } = this.game;
    const active = run.quests.activeFrom(resident.id);
    if (active) return active.done && Boolean(QUESTS[active.id].story);
    return this.quests.markFor(resident) === 'story' || (resident.id === 'ysolde' && StoryProgress.doorWaitsInBook(run));
  }

  storyWords(id, first, errand) {
    const { story } = this.game.run;
    if (first || errand) return null;
    if (id === 'tobin' && story.told.includes('fallen') && story.tell('coat')) return [TOBIN_COAT];
    if (id === 'ebba' && story.laidDown && story.tell('ebbaAfter')) return [EBBA_AFTER];
    if (id === 'zahra' && story.laidDown && story.tell('zahraAfter')) return [ZAHRA_AFTER];
    return null;
  }

  snowWords(id, first, errand) {
    const { companion, story } = this.game.run;
    this.naming = id === 'ebba' && companion.found && !companion.named ? { laughed: false } : null;
    if (this.naming) return [NAMING_TEXT.interrupted, ...NAMING_TEXT.pages];
    if (first || errand || !companion.found) return null;
    if (id === 'ysolde' && story.ended && story.tell('twoWalkedOut')) return [YSOLDE_AFTER];
    return SNOW_LINES[id] && story.tell(id) ? [SNOW_LINES[id]] : null;
  }

  laughMidSentence() {
    const { naming, talk } = this;
    if (!naming || naming.laughed || talk.page !== 0 || talk.inked < talk.text.length) return;
    naming.laughed = true;
    this.companion.laugh();
    this.sound('snowLaugh');
  }

  updateTalk() {
    const { input, step } = this.game;
    this.updateCompanion(step);
    if (this.talk.active) this.laughMidSentence();
    this.talk.update(step, input);
    this.game.setPointer(this.talk.active && this.talk.isHovering(input.mouse));
    if (this.talk.active) return;
    this.paused = false;
    input.suppressHeld();
    this.settleErrand();
  }

  settleErrand() {
    const { errand, naming } = this;
    this.naming = null;
    if (naming) {
      this.playScene(new NamingScene(this));
      return;
    }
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
      subtitle: WorldName.line(run.difficulty, tutorialProgress.simpleMode),
      simple: tutorialProgress.simpleMode,
      markers: () => this.mapMarkers(),
      pin: () => this.pin,
      setPin: (point) => this.setPin(point),
      canTravel: () => !this.isFighting(),
    });
  }

  get bossListOpen() {
    return this.bossList.active;
  }

  get mirror() {
    return this.moonglass;
  }

  openBossList(at = null) {
    this.paused = true;
    this.stopStunLoop();
    this.game.input.suppressHeld();
    this.game.input.takeWheel();
    this.bossList.open({ at });
    this.claimRewards();
  }

  claimRewards() {
    const { game } = this;
    const given = this.bossList.entries.filter((entry) => ArenaReward.claim(entry, game.run) === 'given');
    if (given.length === 0) return;
    this.sound(ArenaReward.item(given[0]).sound);
    game.saveRun();
  }

  updateBossList() {
    const { input } = this.game;
    this.bossList.update(this.game.step);
    this.game.setPointer(this.bossList.isHovering(input.mouse));
    const action = this.bossList.handleInput(input);
    if (!action) return;
    this.bossList.close();
    this.paused = false;
    this.game.setPointer(false);
    input.suppressHeld();
    if (action.fight) this.enterArena(action.fight);
  }

  enterArena(entry) {
    this.playScene(new ArenaSink(this, { down: true, entry, onEnd: () => this.sinkInto(entry) }));
  }

  sinkInto(entry) {
    const { player, game } = this;
    const { edge } = this.moonglass.place;
    this.drops.collectPermanent(player);
    Object.assign(player, edge);
    const snapshot = this.snapshot();
    const visit = new ArenaVisit(player, game.clock, edge);
    game.changeState('Arena', { player, entry, snapshot, visit });
    game.saveRun();
  }

  wakeAtPool({ entry, list }) {
    this.moonglass.standHere(this.player);
    if (list) this.openBossList(entry.id);
    else this.playScene(new ArenaSink(this, { down: false }));
  }

  updatePaused() {
    if (this.bossList.active && !this.game.guide.showingCard) {
      this.updateBossList();
      return;
    }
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
    if (this.bossList.active) this.bossList.render(ctx, this.game.input.mouse);
    else if (this.talk.active) this.talk.render(ctx, this.game.input.mouse);
    else if (this.worldMap.active) this.worldMap.render(ctx, this.game.input.mouse);
    else super.renderPaused(ctx);
  }

  travelTo(id) {
    const { simpleMode } = this.game.tutorialProgress;
    const own = id === WAYSTONE.id;
    const waypoint = own ? { ...this.waystone, name: TutorialText.pick(ITEM_TEXT.waystone.name, simpleMode) } : this.landmarks.waypoints.find((entry) => entry.id === id);
    this.player.resetMotion();
    this.player.x = waypoint.x;
    this.player.y = waypoint.y + (own ? 0 : CONFIG.landscape.waypoint.arrive);
    this.map.resolveCircle(this.player);
    this.resetCombat();
    this.campfire = null;
    this.whistle.reset();
    this.bait.reset();
    if (own) this.crumbleWaystone();
    else this.sound('waypointTravel');
    const { visuals } = this.map;
    const { ground } = CONFIG.mapVisuals;
    const steps = Array.from({ length: ground.chunksOnScreen }, (_, index) => () => visuals.ground.prepare(this.camera.visibleBounds(), index));
    const subtitle = TutorialText.pick(LOADING_TEXT.travel, simpleMode);
    this.game.showLoading([...steps, () => this.render(this.game.ctx)], { title: waypoint.name, subtitle, minTime: CONFIG.loading.shortTime });
  }

  crumbleWaystone() {
    const { x, y } = this.waystone;
    this.game.run.waystone = null;
    this.sound('waystoneCrumble');
    this.effects.ring(x, y, WAYSTONE.ring.color, WAYSTONE.ring);
    this.tell(ITEM_TEXT.waystone.crumbled);
    this.game.saveRun();
  }

  onCampFound(camp) {
    this.game.run.discoveries.add('camps', this.area.id, camp.id);
  }

  onCampCleared(camp, chest) {
    const { ring } = CONFIG.landscape.camp.chest;
    this.sound('campCleared');
    this.announce(WORLD_MAP_TEXT.camp.done, camp.settings.name);
    this.player.title.count('camps');
    this.strengthenBond('camp', Discoveries.key(this.area.id, camp.id));
    if (camp.type === 'sleepy' && !camp.noticed) this.awardTitle('nightThief');
    this.effects.ring(chest.x, chest.y, ring.color, ring);
  }

  onChestOpened(camp, chest, exp) {
    const { ring } = CONFIG.landscape.camp.chest;
    this.sound('chestOpen', { at: chest });
    this.effects.ring(chest.x, chest.y, ring.color, ring);
    this.drops.scatter(exp, chest, this.game.run.difficulty, CAMP_RULES.chest.maxPieces);
    this.drops.rollItems('camp', chest, this.game.run);
    this.game.saveRun();
  }

  get soundscape() {
    return (this.player && this.map.biomeAt(this.player)?.id) ?? super.soundscape;
  }

  weatherBeds(player) {
    const loudness = this.lair?.omens.loudness ?? 1;
    return (this.weather?.beds(player) ?? []).map((bed) => ({ ...bed, level: bed.level * loudness }));
  }

  dread() {
    return this.lair?.dread(this.player) ?? null;
  }

  renderScreenTint(ctx) {
    this.lair?.lens.render(ctx);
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
      fires: [...(this.campfire?.lit ? [this.campfire] : []), ...this.camps.camps.filter(({ status }) => status === 'held'), ...landscape.settlements.flatMap(({ fires }) => fires)],
    };
  }

  updateWaypoints() {
    const { discoveries } = this.game.run;
    for (const waypoint of this.landmarks.waypoints) {
      if (Math.hypot(waypoint.x - this.player.x, waypoint.y - this.player.y) > CONFIG.landscape.waypoint.reach) continue;
      if (!discoveries.add('waypoints', this.area.id, waypoint.id)) continue;
      this.announce(WORLD_MAP_TEXT.waypoint.woken, waypoint.name);
      this.sound('waypointWake', { at: waypoint });
      this.strengthenBond('waypoint', Discoveries.key(this.area.id, waypoint.id));
      this.effects.ring(waypoint.x, waypoint.y, CONFIG.landscape.waypoint.awake.face, CONFIG.landscape.waypoint.ring);
      this.game.saveRun();
    }
  }

  announce(entry, name, values = {}) {
    this.areaNotice.show(TutorialText.pick(entry, this.game.tutorialProgress.simpleMode, { ...TutorialText.values(), name, ...values }));
  }

  updateRealtime(realDt) {
    this.areaNotice.update(realDt);
    this.veil = Math.max(0, this.veil - realDt);
    if (!this.paused) {
      if (!this.cinematic) this.subtitle.update(realDt);
      if (!this.cinematic) this.pageNote.update(realDt);
      if (!this.cinematic) this.chapterCard.update(realDt);
      this.wildlife?.update(realDt, this);
      this.weather?.update(realDt);
      this.lair?.updateRealtime(realDt, this);
    }
    super.updateRealtime(realDt);
  }

  renderOverlay(ctx) {
    this.areaNotice.render(ctx);
    CinematicOverlay.renderFill(ctx, CROSSING.fill, this.veil / CROSSING.arrivalFade);
    if (this.cinematic) return;
    this.subtitle.render(ctx);
    this.pageNote.render(ctx, this.game.tutorialProgress.simpleMode);
    this.chapterCard.render(ctx, this.game.tutorialProgress.simpleMode);
  }

  renderSkyLife(ctx) {
    this.lair?.renderFront(ctx, this.camera.visibleBounds(), this);
    this.moonglass?.renderFront(ctx, this);
    this.wildlife?.renderSky(ctx, this.camera.visibleBounds());
    this.waypointMarkers().filter((marker) => this.isOnScreen(marker)).forEach((marker) => WaypointRenderer.render(ctx, marker, this.map.visuals.time));
    this.weatherView?.render(ctx, this.camera.visibleBounds(), this.cueFocus.amount);
  }

  enemiesInView(enemies, { left, top, right, bottom }) {
    return enemies.filter(({ x, y, viewMargin }) => x > left - viewMargin && x < right + viewMargin && y > top - viewMargin && y < bottom + viewMargin);
  }

  nearEnemies() {
    return AiLodSystem.active(this.enemies, this.player);
  }

  updateEnemies(dt, clock) {
    this.lod.update(dt, clock, this);
  }

  forgetNews() {
    [this.areaNotice, this.notice, this.titleCard].forEach((card) => card.clear());
    this.bondNews = null;
  }

  enter(params) {
    this.worldMap.active = false;
    this.bossList.close();
    this.talk.close();
    const { settings } = this.game.run;
    this.loadArea(areaFor(this.game.run.difficulty));
    this.spawner.setDifficulty(settings, this.game.run.difficulty);
    this.game.run.gates.enterArea(this.area.id, this.game.run.difficulty);
    this.gates.reset();
    this.lair?.reset(this);
    this.moonglass?.reset(this);
    this.quests = this.settlements ? new QuestSystem(this.game.run) : null;
    this.quests?.reset();
    this.subtitle.clear();
    this.pageNote.clear();
    this.chapterCard.clear();
    this.arriving = 0;
    this.doorHinted = false;
    this.errand = null;
    this.settlements?.reset(this.game.run.quests);
    this.campfire = null;
    this.whistle.reset();
    this.bait.reset();
    this.naming = null;
    if (!params.resume) this.forgetNews();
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
        this.notice.show(TouchWords.say(CONFIG.save.updateNotice.text));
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
    this.player.totem ??= new TotemGuard(this.player);
    this.followScroll();
    this.player.levelCap = settings.levelCap;
    this.player.difficulty = this.game.run.difficulty;
    const { snapshot } = params;
    if (snapshot) this.restoreWorld(this.fitWorld(snapshot));
    else if (!params.resume || params.rescale || !this.worldReady) this.spawnWorld();
    if (snapshot?.area === 'map') SnapshotSystem.restorePlayer(this.player, snapshot.player, this.game.clock);
    this.clearSettledGround();
    this.charm = this.game.run.companion.found ? null : new Charm(Charm.find(this));
    this.resetCombat();
    this.autosaveTimer = 0;
    this.clockOfHint = null;
    if (params.message) this.announce(params.message);
    this.veil = params.arrival ? CROSSING.arrivalFade : 0;
    if (params.arrival) this.areaNotice.queue(params.arrival.map((entry) => TutorialText.pick(entry, this.game.tutorialProgress.simpleMode, TutorialText.values())));
    const gate = snapshot?.area === 'dungeon' ? this.game.run.gates.find(snapshot.dungeon.gateId) : null;
    if (gate) this.game.changeState('Dungeon', { player: this.player, gate, snapshot });
    if (snapshot?.area === 'bossRoom') this.game.changeState('BossRoom', { player: this.player, snapshot });
  }

  clearMoonglass() {
    const { moonglass } = this.map.landscape ?? {};
    if (!moonglass) return;
    const { active } = this.game.run.quests;
    active.filter(({ site }) => site && moonglass.contains(site)).forEach((quest) => { quest.site = null; });
    const here = this.enemies.filter((enemy) => !enemy.swims && (moonglass.contains(enemy) || moonglass.contains(enemy.home)));
    here.filter(({ camp }) => camp).forEach((enemy) => Object.assign(enemy, { x: enemy.home.x, y: enemy.home.y }));
    const gone = here.filter(({ camp }) => !camp);
    gone.filter(({ quest, called }) => !quest && !called).forEach((enemy) => this.spawner.queueRespawn(enemy));
    this.enemies = this.enemies.filter((enemy) => !gone.includes(enemy));
  }

  clearSettledGround() {
    this.clearMoonglass();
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
      enemies: this.enemies.filter((enemy) => enemy.alive && !enemy.quest && !enemy.swims).map(SnapshotSystem.captureEnemy),
      pending: this.spawner.snapshotPending(),
      ...(this.camps ? { camps: this.camps.snapshot() } : {}),
      drops: this.drops.drops.filter((drop) => drop.alive).map(SnapshotSystem.captureDrop),
    };
  }

  snapshot(player = this.player, atEntrance = false) {
    const position = atEntrance ? this.entrance.exitPoint : this.boss ? this.lair.nearestShore(player) : player;
    return { area: 'map', player: SnapshotSystem.capturePlayer(player, this.game.clock, position), map: this.snapshotWorld() };
  }

  onEnemyDefeated(enemy) {
    if (enemy.quest) this.quests?.onFallen(enemy);
    else if (enemy.camp) this.camps.onDefeated(enemy);
    else if (!enemy.called) this.spawner.queueRespawn(enemy);
    super.onEnemyDefeated(enemy);
  }

  rewardKill(enemy) {
    super.rewardKill(enemy);
    this.drops.rollKill(enemy, this.game.run.difficulty);
    if (enemy.tierId === 'legend' && ![enemy.roaming, enemy.called, enemy.quest, enemy.camp].some(Boolean)) this.strengthenBond('legend', this.cornerOf(enemy.home));
    this.quests?.onKill(enemy, this);
  }

  cornerOf({ x, y }) {
    const { center } = this.map;
    return Discoveries.key(this.area.id, `${y < center.y ? 'north' : 'south'}${x < center.x ? 'west' : 'east'}`);
  }

  updateStory(dt) {
    const { run } = this.game;
    if (this.lair?.waitsToBeSeen(this)) {
      this.playScene(new FirstSight(this, this.lair));
      return;
    }
    if (this.moonglass?.waitsToBeSeen(this)) {
      this.playScene(new MoonglassSight(this, this.moonglass));
      return;
    }
    if (this.quests && StoryProgress.doorOpensAtGate(run) && !this.isFighting()) {
      this.recallDoor();
      return;
    }
    if (this.charm) {
      if (!this.charm.update(dt, this)) return;
      const { charm } = this;
      this.charm = null;
      this.playScene(new CharmWake(this, charm));
      return;
    }
    if (!run.story.violet && BondSystem.trueEndingReady(run) && !this.isFighting()) this.playScene(new VioletCharm(this, this.entrance));
    else this.playMemories(dt);
  }

  hintAtStory(dt) {
    const { run } = this.game;
    const { arrive, door } = STORY_HINTS;
    if (!StoryProgress.begun(run) && !run.story.told.includes(arrive.id) && !this.isFighting() && !this.areaNotice.text) {
      this.arriving += dt;
      if (this.arriving >= arrive.wait && run.story.tell(arrive.id)) {
        this.announce(arrive.text, '');
        this.sound('storyCall');
      }
    }
    const gap = GateSystem.distance(this.entrance, this.player);
    if (gap > door.away) this.doorHinted = false;
    if (gap > door.near || this.doorHinted || this.areaNotice.text) return;
    this.doorHinted = true;
    if (run.story.ended || BondSystem.trueEndingReady(run)) return;
    this.announce(StoryProgress.petals(run) < StoryProgress.chapters.length ? door.missing : door.whole, '');
    this.sound('doorHush');
  }

  updateArea(dt) {
    this.whistle.update(dt, this);
    this.bait.update(dt, this);
    this.campfire?.update(dt, this);
    if (this.campfire?.gone) this.campfire = null;
    this.updateStory(dt);
    if (this.storyScene || this.game.currentState !== this) return;
    this.lair?.update(dt, this);
    this.moonglass?.update(dt, this);
    if (this.quests) this.hintAtStory(dt);
    this.spots.update();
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
    const hint = PathHint.for(this.game.run);
    if (hint) {
      this.hintAtDoor(hint);
      return;
    }
    this.player.resetMotion();
    this.drops.collectPermanent(this.player);
    this.sound('portalEnter');
    if (this.game.run.bossDefeated && WorldTrip.waits(this.game.run)) WorldTrip.begin(this.game, this.player);
    else if (this.game.run.bossDefeated && !StoryProgress.lastFight(this.game.run)) this.game.changeState('End', { result: 'win', player: this.player });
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
    this.minimap.render(ctx, () => ({
      player: this.player,
      enemies: this.enemies,
      map: this.map,
      markers: this.mapMarkers(),
      pin: this.pin,
      mouse: this.game.input.mouse,
    }));
    this.renderQuestPanel(ctx);
    if (this.boss) this.renderBossPanel(ctx);
  }

  renderBossPanel(ctx) {
    ctx.save();
    ctx.globalAlpha *= 1 - this.boss.faded;
    this.bossPanel.render(ctx, this.boss);
    ctx.restore();
  }

  renderQuestPanel(ctx) {
    const { quests } = this.game.run;
    const quest = quests.find(quests.tracked);
    if (!this.quests || !quest) return;
    const target = this.quests.target(quest, this);
    const distance = target ? Math.hypot(target.x - this.player.x, target.y - this.player.y) : null;
    QuestPanel.render(ctx, quest, distance, this.game.tutorialProgress.simpleMode, StoryProgress.petals(this.game.run));
  }

  guideTarget(name, context) {
    if (name === 'minimap') return GuideTarget.circle(this.minimap.centerX, this.minimap.centerY, this.minimap.radius);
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
    this.visibleGates().forEach((gate) => GateRenderer.render(ctx, gate, { time: this.map.visuals.time, progress: this.gates.progress(gate), turning: this.gates.turningAge(gate) }));
  }

  renderLabels(ctx) {
    const { run, tutorialProgress } = this.game;
    const near = GateSystem.nearest(run.gates, this.player);
    this.entrance.renderLabel(ctx);
    this.campfire?.renderBar(ctx);
    this.spots.renderLabels(ctx, tutorialProgress.simpleMode);
    this.moonglass?.renderLabels(ctx, this, tutorialProgress.simpleMode);
    if (this.quests) QuestRenderer.renderLabels(ctx, this, tutorialProgress.simpleMode);
    if (!this.talk.active) this.renderTalkLabel(ctx, tutorialProgress.simpleMode);
    this.visibleGates().filter((gate) => this.showsLabel(gate)).forEach((gate) => GateRenderer.renderLabel(ctx, gate, { near: gate === near, simple: tutorialProgress.simpleMode }));
  }

  showsLabel(gate) {
    return this.gates.turningAge(gate) === null && !(gate.extra && this.areaNotice.text);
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
    return [...super.keptInView(), ...residents, ...this.spots.list, ...sites, this.entrance, ...this.visibleGates().map(({ x, y }) => ({ x, y, radius }))];
  }

  renderSettlements(ctx, view, time) {
    if (!this.settlements) return;
    const { margin } = CONFIG.landscape.camp;
    const seen = ({ x, y }) => x > view.left - margin && x < view.right + margin && y > view.top - margin && y < view.bottom + margin;
    this.settlements.settlements.flatMap(({ fires }) => fires).filter(seen).forEach((fire) => CampRenderer.fire(ctx, fire, time, true));
    QuestRenderer.ground(ctx, this, time);
    this.settlements.residents.filter(seen).sort((a, b) => a.y - b.y).forEach((resident) => ResidentRenderer.render(ctx, resident));
  }

  renderPlayer(ctx, clock) {
    ctx.save();
    this.campfire?.pose(ctx, this.player);
    this.storyScene?.posePlayer?.(ctx, this.player);
    super.renderPlayer(ctx, clock);
    ctx.restore();
  }

  renderArea(ctx, clock) {
    this.moonglass?.render(ctx, this);
    this.lair?.render(ctx, this.camera.visibleBounds(), this);
    if (this.camps) {
      const { visuals } = this.map;
      const view = this.camera.visibleBounds();
      const { margin } = CONFIG.landscape.camp;
      CampRenderer.render(ctx, this.camps.camps.filter(({ x, y }) => x > view.left - margin && x < view.right + margin && y > view.top - margin && y < view.bottom + margin), visuals.time);
      this.wildlife.renderGround(ctx, view);
      this.renderSettlements(ctx, view, visuals.time);
    }
    if (this.quests) QuestRenderer.render(ctx, this, this.map.visuals.time);
    this.spots.render(ctx, this.map.visuals.time);
    this.entrance.render(ctx, clock, PathHint.for(this.game.run) !== null);
    this.renderGates(ctx);
    const { time } = this.map.visuals;
    if (this.waystone && this.isOnScreen(this.waystone)) WaystoneRenderer.render(ctx, this.waystone, time);
    this.campfire?.render(ctx, time);
    this.bait.render(ctx);
    this.charm?.render(ctx, time);
  }
}
