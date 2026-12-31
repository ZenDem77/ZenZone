import { CombatState } from './CombatState.js';
import { MapState } from './MapState.js';
import { BOSS_CAMERA } from '../data/dungeonBosses.js';
import { BLESSING_VIEW } from '../data/blessings.js';
import { CONFIG } from '../data/config.js';
import { DUNGEON_RANKS, DUNGEON_ROOM, DUNGEON_RULES, GATE_RULES, STORY_GATE } from '../data/dungeons.js';
import { DUNGEON_TEXT } from '../data/dungeonText.js';
import { DUNGEON_TIERS } from '../data/enemies.js';
import { DungeonBossIntro } from '../cinematics/DungeonBossIntro.js';
import { DungeonBoss } from '../entities/dungeon/DungeonBoss.js';
import { TITLES } from '../data/titles.js';
import { getItem } from '../data/items.js';
import { ItemDrop } from '../entities/ItemDrop.js';
import { DungeonProps } from '../render/DungeonProps.js';
import { BlessingSystem } from '../systems/BlessingSystem.js';
import { DungeonSpawner } from '../systems/DungeonSpawner.js';
import { ElementSystem } from '../systems/ElementSystem.js';
import { SnapshotSystem } from '../systems/SnapshotSystem.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { BlessingPicker } from '../ui/BlessingPicker.js';
import { BossPanel } from '../ui/BossPanel.js';
import { DungeonPanel } from '../ui/DungeonPanel.js';
import { NoticeBanner } from '../ui/NoticeBanner.js';
import { StatusBar } from '../ui/StatusBar.js';
import { DungeonMap } from '../world/DungeonMap.js';
import { DungeonPlan } from '../world/DungeonPlan.js';
import { KeepsakeReveal } from '../effects/KeepsakeReveal.js';
import { FATE_COIN } from '../data/usableItems.js';
import { BondSystem } from '../systems/BondSystem.js';
import { SpokenLine } from '../cinematics/SpokenLine.js';
import { CampLeftovers } from '../render/CampLeftovers.js';
import { FriendRenderer } from '../render/FriendRenderer.js';
import { EchoScene } from '../cinematics/EchoScene.js';
import { Song } from '../systems/Song.js';
import { FRIENDS } from '../data/song.js';
import { ECHO, LAST_WORD } from '../data/storyScenes.js';
import { MATT_LAST_WORD } from '../data/storyText.js';
import { GateBoard } from '../world/GateBoard.js';

export class DungeonState extends CombatState {
  constructor(game) {
    super(game, new DungeonMap({ theme: 'violet', layout: 'open', seed: 1 }));
    this.autosaves = true;
    this.picker = new BlessingPicker();
    this.banner = new NoticeBanner(CONFIG.worldMap.notice);
    this.bossPanel = new BossPanel();
    this.intro = null;
    this.look = { x: 0, y: 0 };
    const { x, y } = BlessingSystem.barPosition;
    this.blessingBar = new StatusBar(x, y);
    this.gate = null;
    this.plan = null;
    this.room = null;
    this.blessings = null;
    this.exitTime = 0;
    this.exitAge = 0;
    this.pickWait = 0;
    this.fadeAge = Infinity;
    this.freedAge = null;
    this.reveal = null;
    this.lastWord = null;
    this.fallenAt = null;
    this.echo = null;
    this.unanswered = 0;
  }

  get itemPlace() {
    return 'dungeon';
  }

  get placeNotice() {
    return this.banner;
  }

  tell(entry, values) {
    this.banner.show(TutorialText.pick(entry, this.simple, { ...TutorialText.values(), ...values }));
  }

  mourned() {
    if (this.intro) return this.boss;
    return this.reveal ? DUNGEON_ROOM.prize : null;
  }

  curiosities() {
    return this.doorsOpen ? [...this.drops.drops, ...this.doors] : this.drops.drops;
  }

  isFighting() {
    return super.isFighting() || this.reveal !== null || this.progress.pending > 0;
  }

  createMap(map) {
    return map;
  }

  get progress() {
    return this.gate.progress;
  }

  get boss() {
    return this.enemies.find((enemy) => enemy instanceof DungeonBoss) ?? null;
  }

  get cinematic() {
    return this.intro !== null || super.cinematic;
  }

  get someoneSpeaks() {
    return super.someoneSpeaks || this.lastWord !== null;
  }

  updateCinematic(realDt) {
    if (!this.intro) {
      super.updateCinematic(realDt);
      return;
    }
    if (this.game.input.wasPressed(CONFIG.bossIntro.skip.key)) this.intro.skip();
    this.intro.update(realDt);
    if (this.intro.finished) this.endIntro();
  }

  endIntro() {
    this.intro = null;
    this.camera.rest();
    this.camera.follow(this.cameraTarget(), this.map, CONFIG.mapVisuals.cameraEdgeMargin);
    this.game.input.suppressHeld();
  }

  cameraTarget() {
    const { viewPoint } = this.player;
    return { x: viewPoint.x + this.look.x, y: viewPoint.y + this.look.y };
  }

  get looksAhead() {
    return Boolean(this.boss);
  }

  wantedLook() {
    const { boss, player: { viewPoint } } = this;
    if (!boss) return { x: 0, y: 0 };
    const { share, reachX, reachY } = BOSS_CAMERA;
    const moons = this.enemies.filter((enemy) => enemy === boss || enemy.owner === boss);
    const toward = (axis, reach) => {
      const middle = moons.reduce((sum, moon) => sum + moon[axis], 0) / moons.length;
      return Math.max(-reach, Math.min(reach, (middle - viewPoint[axis]) * share));
    };
    return { x: toward('x', reachX), y: toward('y', reachY) };
  }

  updateLook(dt) {
    const wanted = this.wantedLook();
    const share = 1 - Math.exp(-BOSS_CAMERA.ease * dt);
    this.look.x += (wanted.x - this.look.x) * share;
    this.look.y += (wanted.y - this.look.y) * share;
  }

  groundSpeed(entity) {
    return 1 - Math.max(0, ...this.enemies.map((enemy) => enemy.slowFor?.(entity) ?? 0));
  }

  get beaten() {
    return GateBoard.isBeaten(this.gate);
  }

  get exitOpening() {
    const { delay, opens } = DUNGEON_RULES.exit;
    return Math.min(1, Math.max(0, (this.exitAge - delay) / opens));
  }

  get rank() {
    return DUNGEON_RANKS[this.gate.rank];
  }

  get simple() {
    return this.game.tutorialProgress.simpleMode;
  }

  enter({ player, gate, snapshot = null }) {
    this.player = player;
    this.gate = gate;
    this.plan = new DungeonPlan(gate);
    this.banner.show('');
    this.titleCard.clear();
    if (!snapshot) {
      Object.assign(this.progress, { held: {}, pending: 0, tossed: null });
      player.resetMotion();
    }
    this.blessings = new BlessingSystem(player, this.progress);
    this.blessings.attach();
    this.loadRoom(snapshot?.dungeon);
    if (snapshot) SnapshotSystem.restorePlayer(player, snapshot.player, this.game.clock);
    this.camera.follow(this.cameraTarget(), this.map, CONFIG.mapVisuals.cameraEdgeMargin);
    this.autosaveTimer = 0;
  }

  loadSteps() {
    return [...this.map.buildSteps(), () => this.render(this.game.ctx), ...this.ultimateSteps()];
  }

  loadInfo() {
    return {
      title: this.gate.story ? TutorialText.pick(DUNGEON_TEXT.gate.story, this.simple) : this.map.theme.name,
      subtitle: `${TutorialText.pick(DUNGEON_TEXT.rank, this.simple, { rank: this.gate.rank })} · ${TutorialText.pick(DUNGEON_TEXT.loading, this.simple)}`,
      theme: 'arena',
      difficulty: this.game.run.difficulty,
      simple: this.simple,
      minTime: CONFIG.loading.shortTime,
    };
  }

  loadRoom(saved = null) {
    const { floor, picks, fallen } = this.progress;
    const { clock, run } = this.game;
    this.room = this.plan.room(floor, picks[floor]);
    this.loadArea(this.room.map);
    this.player.resetMotion();
    Object.assign(this.player, DUNGEON_ROOM.spawn);
    this.player.guard(clock, DUNGEON_RULES.entryGuard);
    this.enemies = this.room.enemies.flatMap((spot, index) => {
      if (fallen.includes(index) || this.progress.cleared) return [];
      const level = Math.min(run.settings.levelCap, this.gate.level + (this.room.type === 'boss' ? DUNGEON_RULES.bossLevelBonus : 0));
      const enemy = DungeonSpawner.create(spot.kind, spot, level, run, this.expShare);
      enemy.setRank?.(this.gate.rank);
      if (this.room.type === 'echo') this.soften(enemy);
      enemy.spawnIndex = index;
      enemy.dormantUntil = clock + DUNGEON_RULES.enemyDelay;
      enemy.faceToward(this.player);
      this.restoreEnemy(enemy, saved?.enemies.find((entry) => entry?.index === index));
      this.player.unseen?.settle(enemy);
      this.player.dread?.settle(enemy);
      return [enemy];
    });
    this.drops.clear();
    (saved?.drops ?? []).map(SnapshotSystem.restoreDrop).filter(Boolean).forEach((drop) => this.drops.add(drop));
    this.picker.close();
    this.reveal = null;
    this.lastWord = null;
    this.fallenAt = null;
    this.echo = null;
    this.unanswered = 0;
    this.exitTime = 0;
    this.exitAge = this.beaten ? Infinity : 0;
    this.pickWait = 0;
    this.fadeAge = 0;
    this.freedAge = this.progress.looted ? Infinity : null;
    this.woundsBefore = this.player.counters.wounds;
    this.resetCombat();
    const { boss } = this;
    this.look = this.wantedLook();
    this.camera.follow(this.cameraTarget(), this.map, CONFIG.mapVisuals.cameraEdgeMargin);
    this.intro = boss && !saved ? new DungeonBossIntro(this, boss) : null;
  }

  soften(enemy) {
    const { hp, rank } = STORY_GATE.echo;
    enemy.maxHp *= hp;
    enemy.hp = enemy.maxHp;
    enemy.setRank(rank);
  }

  restoreEnemy(enemy, data) {
    const { isNumber } = SnapshotSystem;
    if (!data || !isNumber(data.x) || !isNumber(data.y) || !isNumber(data.hp)) return;
    Object.assign(enemy, { x: data.x, y: data.y, hp: Math.min(enemy.maxHp, Math.max(1, data.hp)) });
    this.map.resolveCircle(enemy);
    enemy.totemSpent = data.totemSpent === true;
    ElementSystem.load(enemy, data.element);
  }

  snapshot() {
    if (!this.player) return null;
    return {
      area: 'dungeon',
      player: SnapshotSystem.capturePlayer(this.player, this.game.clock),
      map: this.game.states.Map.snapshotWorld(),
      dungeon: {
        gateId: this.gate.id,
        enemies: this.enemies.filter((enemy) => enemy.alive && enemy.spawnIndex !== undefined).map((enemy) => ({ index: enemy.spawnIndex, x: enemy.x, y: enemy.y, hp: enemy.hp, ...(enemy.totemSpent ? { totemSpent: true } : {}), ...ElementSystem.save(enemy) })),
        drops: this.drops.drops.filter((drop) => drop.alive).map(SnapshotSystem.captureDrop),
      },
    };
  }

  spawnTwin(owner, spot) {
    const twin = DungeonSpawner.create('moonTwin', spot, owner.level, this.game.run, this.expShare);
    twin.owner = owner;
    twin.faceToward(this.player);
    this.enemies.push(twin);
    return twin;
  }

  spawnMinions(owner, kind, count) {
    const { throwDistance, throwDuration, throwEase, delay } = DUNGEON_RULES.minions;
    const { clock, run } = this.game;
    const from = Math.random() * Math.PI * 2;
    for (let index = 0; index < count; index++) {
      const angle = from + (index / count) * Math.PI * 2;
      const minion = DungeonSpawner.create(kind, owner, owner.level, run, this.expShare);
      minion.owner = owner;
      minion.x += Math.cos(angle) * owner.radius;
      minion.y += Math.sin(angle) * owner.radius;
      this.map.resolveCircle(minion);
      minion.applyKnockback({ x: Math.cos(angle), y: Math.sin(angle) }, { distance: throwDistance, duration: throwDuration, easePower: throwEase });
      minion.nextAttackAt = clock + delay;
      this.enemies.push(minion);
    }
  }

  onEnemyDefeated(enemy) {
    super.onEnemyDefeated(enemy);
    if (enemy.spawnIndex === undefined) return;
    if (enemy instanceof DungeonBoss) {
      this.fallenAt = { id: enemy.tierId, x: enemy.x, y: enemy.y };
      if (this.player.alive) this.gainKeepsake(enemy.tierId);
      if (this.player.alive) this.hearLastWord(enemy);
    }
    this.progress.fallen.push(enemy.spawnIndex);
    if (this.player.alive) this.blessings.onKill();
  }

  hearLastWord({ tierId, x, y }) {
    const { story, difficulty } = this.game.run;
    if (tierId !== 'matt' || difficulty !== 2 || !story.tell('batak')) return;
    this.lastWord = { x, y, line: new SpokenLine(MATT_LAST_WORD, { simple: this.simple, onWord: () => this.sound('friendWord', { pitch: 0.9 }) }) };
  }

  get score() {
    return this.unanswered > 0 && !this.storyScene ? Song.score('unanswered', FRIENDS) : super.score;
  }

  updateEcho() {
    if (!this.echo || this.reveal) return;
    const { echo } = this;
    this.echo = null;
    this.playScene(new EchoScene(this, echo));
    if (FRIENDS.every((id) => this.game.run.story.echoes.includes(id))) this.unanswered = ECHO.unanswered;
  }

  gainKeepsake(id) {
    const { run } = this.game;
    const before = run.companion.rank;
    if (!BondSystem.keep(run, id)) return;
    this.reveal = new KeepsakeReveal(id, DUNGEON_ROOM.prize);
    this.sound('keepsakeGain');
    this.noteBond(before);
  }

  updateArea(dt) {
    this.updateEcho();
    if (this.storyScene || this.echo) return;
    this.unanswered -= dt;
    this.playMemories(dt);
    if (this.storyScene) return;
    this.updateLook(dt);
    this.grantTitles();
    const { progress } = this;
    this.game.run.gates.tick(dt);
    this.game.run.quests.tick(dt);
    if (this.player.counters.wounds > this.woundsBefore) progress.hurt = true;
    if (!progress.cleared && this.isEmpty()) this.clearRoom();
    if (progress.cleared) {
      this.updatePrize();
      if (this.updatePick(dt)) return;
      if (this.updateDoors()) return;
    }
    this.updateExit(dt);
  }

  isEmpty() {
    return this.enemies.length === 0 && this.deathEffects.explosions.every((explosion) => explosion.exploded);
  }

  clearRoom() {
    const { type } = this.room;
    const fought = this.room.enemies.length > 0;
    const [boss] = DungeonPlan.isBossRoom(type) ? this.room.enemies : [];
    const bossTitle = DUNGEON_TIERS[boss?.kind]?.name;
    this.progress.cleared = true;
    this.projectiles = this.projectiles.filter((projectile) => projectile.hits === 'enemies');
    if (type === 'fight' || type === 'elite') this.progress.pending += 1;
    if (type === 'boss') this.banner.show(TutorialText.pick(DUNGEON_TEXT.beaten, this.simple, { bossTitle }));
    if (type === 'echo') {
      this.progress.pending += STORY_GATE.echo.blessings;
      this.banner.show(TutorialText.pick(DUNGEON_TEXT.echo, this.simple, { bossTitle }));
    }
    if (DungeonPlan.isBossRoom(type) && this.player.alive) this.honor();
    if (fought) this.sound('campCleared');
    if (this.gate.story && boss && this.player.alive) {
      this.echo = this.fallenAt ?? { id: boss.kind, x: boss.x, y: boss.y };
      this.game.run.story.remember('echoes', this.echo.id);
    }
    this.game.saveRun();
  }

  honor() {
    const { hp, maxHp } = this.player;
    if (!this.progress.hurt) this.awardTitle('untouchable');
    if (hp < maxHp * TITLES.lastOneStanding.below) this.awardTitle('lastOneStanding');
  }

  touching(point, reach = DUNGEON_RULES.touch) {
    return Math.hypot(this.player.x - point.x, this.player.y - point.y) < reach;
  }

  updatePrize() {
    const { prize } = DUNGEON_ROOM;
    if (this.progress.looted || !this.touching(prize)) return;
    const { type } = this.room;
    if (type === 'treasure' || type === 'boss') this.openChest(prize);
    else if (type === 'rest') this.drinkSpring(prize);
    else if (type === 'captive') this.freeCaptive(prize);
    else return;
    this.progress.looted = true;
    this.game.saveRun();
  }

  get expShare() {
    return DungeonSpawner.gateShare(this.gate.level, this.player.level);
  }

  chestExp() {
    const worth = this.room.type === 'boss' ? this.rank.chestLegends : DUNGEON_RULES.treasureLegends;
    return worth * DungeonSpawner.expFor('legend', this.gate.level, this.game.run, this.expShare);
  }

  openChest(point) {
    const { ring } = CONFIG.landscape.camp.chest;
    this.sound('chestOpen', { at: point });
    this.effects.ring(point.x, point.y, ring.color, ring);
    this.drops.scatter(this.chestExp(), point, this.game.run.difficulty, DUNGEON_RULES.chestPieces);
    this.drops.rollItems(this.room.type === 'boss' ? 'bossChest' : 'treasure', point, this.game.run);
    if (this.room.type === 'boss' && this.rank.crystal) this.drops.add(new ItemDrop(getItem(this.rank.crystal), point.x, point.y));
  }

  drinkSpring(point) {
    this.sound('heal');
    this.player.heal(this.player.maxHp * DUNGEON_RULES.restHeal);
    this.player.startHealGlow();
    this.effects.ring(point.x, point.y, '#8fe6d6', CONFIG.landscape.camp.chest.ring);
  }

  freeCaptive() {
    this.sound('campCleared');
    this.freedAge = 0;
    this.progress.pending += 2;
    this.banner.show(TutorialText.pick(DUNGEON_TEXT.thanks, this.simple));
  }

  updatePick(dt) {
    if (this.progress.pending <= 0) return false;
    this.pickWait += dt;
    if (this.pickWait < DUNGEON_RULES.pickDelay) return false;
    const offers = this.blessings.offer(this.gate.seed);
    if (offers.length === 0) {
      this.progress.pending = 0;
      return false;
    }
    this.paused = true;
    this.stopStunLoop();
    this.picker.open(offers, this.blessings, this.coinsLeft);
    this.game.input.suppressHeld();
    this.player.heavy.cancel();
    this.sound('uiOpen');
    return true;
  }

  updatePaused() {
    if (!this.picker.active) {
      super.updatePaused();
      return;
    }
    const { input } = this.game;
    this.game.setPointer(this.picker.isHovering(input.mouse));
    const chosen = this.picker.update(this.game.step, input);
    if (!chosen) return;
    if (chosen === BlessingPicker.TOSS) {
      this.tossCoin();
      return;
    }
    this.blessings.add(chosen);
    this.progress.pending -= 1;
    this.progress.offers += 1;
    this.pickWait = DUNGEON_RULES.pickDelay / 2;
    this.paused = false;
    this.game.setPointer(false);
    input.suppressHeld();
    this.sound('blessingGain');
    this.game.saveRun();
  }

  get coinsLeft() {
    return this.progress.tossed === null ? this.player.inventory.count(FATE_COIN.id) : 0;
  }

  tossCoin() {
    this.player.inventory.remove(FATE_COIN.id);
    this.progress.tossed = this.progress.offers;
    this.picker.toss(this.blessings.offer(this.gate.seed));
    this.sound('fateCoin');
    this.game.saveRun();
  }

  get doors() {
    const options = this.plan.nextOptions(this.progress.floor);
    return options.map((type, index) => ({ type, x: DUNGEON_ROOM.doors[options.length][index], y: DUNGEON_ROOM.doorY }));
  }

  get doorsOpen() {
    return this.progress.cleared && this.progress.pending === 0;
  }

  updateDoors() {
    if (!this.doorsOpen) return false;
    const pick = this.doors.findIndex((door) => this.touching(door));
    if (pick < 0) return false;
    this.drops.collectAll(this.player);
    Object.assign(this.progress, { floor: this.progress.floor + 1, cleared: false, fallen: [], looted: false, hurt: false });
    this.progress.picks.push(pick);
    this.sound('portalEnter');
    this.loadRoom();
    this.game.saveRun();
    return true;
  }

  openExit(dt) {
    const { exitOpening } = this;
    this.exitAge += dt;
    if (exitOpening === 0 && this.exitOpening > 0) this.sound('portalOpen', { at: DUNGEON_ROOM.exit });
  }

  updateExit(dt) {
    if (!this.beaten) return;
    this.openExit(dt);
    if (this.exitOpening < 1 || !this.touching(DUNGEON_ROOM.exit, GATE_RULES.dwell.reach)) {
      this.exitTime = 0;
      return;
    }
    if (this.player.isStaggered(this.game.clock)) return;
    this.exitTime += dt;
    if (this.exitTime >= GATE_RULES.dwell.time) this.leave();
  }

  leave() {
    const { gate, player } = this;
    if (!this.progress.looted) this.openChest(DUNGEON_ROOM.prize);
    this.drops.collectAll(player);
    this.blessings.detach();
    Object.assign(this.progress, { held: {}, pending: 0, tossed: null });
    this.strengthenBond('dungeon');
    this.game.run.titles.count('gates');
    this.game.run.quests.gateBeaten({ rank: gate.rank, story: gate.story, ...MapState.besideGate(gate) });
    this.game.run.gates.clear(gate.id);
    this.sound('portalEnter');
    this.game.changeState('Map', { resume: true, player, at: MapState.besideGate(gate), message: gate.story ? null : gate.extra ? DUNGEON_TEXT.gate.keyClosed : DUNGEON_TEXT.gate.closed });
    this.game.saveRun();
  }

  startDying() {
    this.picker.close();
    GateBoard.resetProgress(this.gate);
    super.startDying();
  }

  updateRealtime(realDt) {
    this.banner.update(realDt);
    this.lastWord?.line.update(realDt);
    if (this.lastWord?.line.finished) this.lastWord = null;
    this.reveal?.update(realDt);
    if (this.reveal?.finished) this.reveal = null;
    this.fadeAge += realDt;
    if (this.freedAge !== null && !this.paused) this.freedAge += realDt;
    this.blessingBar.update(realDt, this.blessings.statuses());
    super.updateRealtime(realDt);
  }

  renderArea(ctx) {
    const { visuals, theme } = this.map;
    const { time } = visuals;
    if (this.gate.story) CampLeftovers.render(ctx, this.progress.floor);
    this.doors.forEach((door) => DungeonProps.door(ctx, door, { open: this.doorsOpen, time, theme }));
    DungeonProps.exit(ctx, { time, opening: this.exitOpening, progress: this.exitTime / GATE_RULES.dwell.time });
    this.renderPrize(ctx, time);
  }

  renderPrize(ctx, time) {
    const { type } = this.room;
    const { prize } = DUNGEON_ROOM;
    const { cleared, looted } = this.progress;
    const chest = type === 'treasure' || (type === 'boss' && cleared);
    if (chest) DungeonProps.chest(ctx, prize, looted, time);
    if (type === 'rest') DungeonProps.spring(ctx, prize, looted, time);
    if (type === 'captive') DungeonProps.captive(ctx, prize, { open: cleared, freedAge: this.freedAge, time });
  }

  renderLabels(ctx) {
    const { type } = this.room;
    const { cleared, looted } = this.progress;
    this.doors.forEach((door) => DungeonProps.doorLabel(ctx, door, this.simple));
    if (this.exitOpening === 1 && this.touching(DUNGEON_ROOM.exit, GATE_RULES.dwell.reach * 3)) DungeonProps.exitLabel(ctx, this.simple);
    const chest = type === 'treasure' || (type === 'boss' && cleared);
    const prompts = { rest: DUNGEON_TEXT.drink, captive: cleared ? DUNGEON_TEXT.free : DUNGEON_TEXT.guarded };
    this.boss?.renderLabels(ctx, this.simple, this.camera);
    if (this.gate.story && this.boss && !this.intro) FriendRenderer.orb(ctx, this.boss.tierId, this.boss.x, this.boss.y - this.boss.radius - ECHO.hover.lift, { radius: ECHO.hover.radius, time: this.map.visuals.time });
    const prompt = chest ? DUNGEON_TEXT.open : prompts[type];
    this.lastWord?.line.render(ctx, this.lastWord.x, this.lastWord.y - LAST_WORD.lift, LAST_WORD.size);
    if (this.reveal) this.reveal.render(ctx, this.simple);
    else if (prompt && !looted) DungeonProps.prompt(ctx, prompt, this.simple);
  }

  renderPaused(ctx) {
    if (this.picker.active) this.picker.render(ctx, this.game.input.mouse, this.simple);
    else super.renderPaused(ctx);
  }

  renderHud(ctx) {
    DungeonPanel.render(ctx, { gate: this.gate, theme: this.map.theme, floor: this.progress.floor, cleared: this.progress.cleared, enemies: this.enemies.length, simple: this.simple });
    const { boss } = this;
    if (boss) this.bossPanel.render(ctx, boss);
  }

  renderHudLayer(ctx, clock) {
    if (!this.intro) {
      super.renderHudLayer(ctx, clock);
      return;
    }
    this.intro.render(ctx);
    this.renderFade(ctx);
  }

  renderOverlay(ctx) {
    const statuses = this.blessings.statuses();
    this.blessingBar.render(ctx, statuses);
    this.banner.render(ctx);
    this.blessingBar.renderTooltip(ctx, statuses, this.game.input.mouse, this.simple);
    this.renderFade(ctx);
  }

  renderFade(ctx) {
    if (this.fadeAge >= DUNGEON_RULES.fade) return;
    ctx.save();
    ctx.globalAlpha = 1 - this.fadeAge / DUNGEON_RULES.fade;
    ctx.fillStyle = BLESSING_VIEW.dim;
    ctx.fillRect(0, 0, CONFIG.canvas.width, CONFIG.canvas.height);
    ctx.restore();
  }
}
