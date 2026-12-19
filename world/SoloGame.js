import { CONFIG } from '../data/config.js';
import { getClass } from '../data/classes.js';
import { TimeSystem } from '../systems/TimeSystem.js';
import { SimEvents } from '../systems/SimEvents.js';
import { SeededRandom } from '../systems/SeededRandom.js';
import { SaveFormat } from '../systems/SaveFormat.js';
import { CheckpointSystem } from '../systems/CheckpointSystem.js';
import { SnapshotSystem } from '../systems/SnapshotSystem.js';
import { LevelSystem } from '../systems/LevelSystem.js';
import { MapWorld } from './MapWorld.js';
import { BossRoomWorld } from './BossRoomWorld.js';
import { PlayerFactory } from './PlayerFactory.js';
import { DefendRewind } from '../systems/DefendRewind.js';
import { Run } from './Run.js';

export class SoloGame {
  constructor(character, seed) {
    this.time = new TimeSystem();
    this.events = new SimEvents();
    this.seeds = new SeededRandom(seed);
    this.step = 1 / CONFIG.loop.updatesPerSecond;
    this.clock = 0;
    this.tick = 0;
    this.paused = false;
    this.carried = {};
    this.progressRevision = 0;
    this.load(character);
  }

  load(character) {
    this.slot = character.slot;
    this.run = new Run(character.classId, character.slot);
    this.run.difficulty = character.difficulty;
    this.run.playtime = character.playtime;
    this.run.bossesDefeated = [...character.bossesDefeated];
    this.coopBossesDefeated = { ...(character.coopBossesDefeated ?? {}) };
    this.checkpoints = { ...(character.checkpoints ?? {}) };
    this.updateNotice = character.updateNotice === true;
    this.saved = SoloGame.copyRecord(character);
    this.startMap(character, character.moment ?? null);
  }

  static copyRecord(character) {
    const { moment, ...record } = character;
    return JSON.parse(JSON.stringify(record));
  }

  nextSeed() {
    return Math.floor(this.seeds.next() * 2 ** 32);
  }

  adopt(world) {
    world.defendRewind = new DefendRewind();
    world.events.listen((type, data) => {
      if (type === 'bossDefeated') this.onBossDefeated();
      this.events.emit(type, data);
    });
  }

  get world() {
    return this.area === 'bossRoom' ? this.bossRoom : this.map;
  }

  get player() {
    return this.run.player;
  }

  createPlayer(record) {
    const classDef = getClass(record.classId);
    const { x, y } = this.map.map.center;
    const player = PlayerFactory.create(classDef, x, y);
    const checkpoint = SaveFormat.isValidCheckpoint(this.checkpoints[record.difficulty], record)
      ? SaveFormat.normalizeCheckpoint(this.checkpoints[record.difficulty], record)
      : CheckpointSystem.fallback(record.level, record.difficulty);
    SaveFormat.applyToPlayer({ ...record, checkpoint }, player);
    player.levelCap = this.run.settings.levelCap;
    player.difficulty = this.run.difficulty;
    return player;
  }

  startMap(record, moment) {
    this.map = new MapWorld(this.time, this.nextSeed());
    this.adopt(this.map);
    this.map.setDifficulty(this.run.settings, this.run.difficulty);
    this.bossRoom = null;
    this.area = 'map';
    this.end = null;
    this.intro = null;
    this.time.clear();
    const player = this.createPlayer(record);
    this.run.player = player;
    this.map.player = player;
    this.placePlayer(player, moment);
    this.map.spawn();
    this.map.reset();
  }

  placePlayer(player, moment) {
    const exit = this.map.entrance.exitPoint;
    const atEntrance = moment?.atEntrance === true || (!moment && this.run.bossDefeated);
    if (!moment) {
      if (atEntrance) {
        player.x = exit.x;
        player.y = exit.y;
      }
      return;
    }
    const position = atEntrance || !Number.isFinite(moment.x) || !Number.isFinite(moment.y) ? exit : moment;
    SnapshotSystem.restorePlayer(player, { ...moment, x: position.x, y: position.y, hp: Number.isFinite(moment.hp) ? moment.hp : player.maxHp }, this.clock);
  }

  get focusScale() {
    return this.world?.focus?.timeScale ?? 1;
  }

  get speed() {
    return this.time.scale() * this.focusScale;
  }

  update(frame) {
    this.tick++;
    if (this.area === 'map' || this.area === 'bossRoom') this.run.addPlaytime(this.step);
    if (this.paused || this.area === 'end') {
      this.carried = {};
      return;
    }
    if (this.intro) {
      this.carried = {};
      this.intro.remaining -= this.step;
      if (this.intro.remaining <= 0) this.finishIntro();
      this.world.focus?.tick(this.step);
      return;
    }
    const world = this.world;
    const gameStep = this.step * this.speed;
    this.time.advance(this.step);
    if (gameStep > 0) this.advance(world, gameStep, frame);
    else Object.assign(this.carried, frame.presses);
    if (this.world === world) world.focus?.tick(this.step);
  }

  advance(world, gameStep, frame) {
    frame.presses = { ...this.carried, ...frame.presses };
    this.carried = {};
    const clock = this.clock;
    world.focusSpeed = this.focusScale;
    world.step(gameStep, clock, frame);
    this.clock += gameStep;
    if (!this.player.alive) {
      this.onPlayerDefeated();
      return;
    }
    world.focus?.update(world, clock);
    if (world.updateArea(gameStep, this.clock)) this.onAreaReached();
  }

  onAreaReached() {
    if (this.area === 'map') this.enterBossRoom();
    else this.finishRun('win');
  }

  enterBossRoom() {
    this.bossRoom = new BossRoomWorld(this.time, this.nextSeed());
    this.adopt(this.bossRoom);
    this.bossRoom.enter(this.player, { scale: this.run.settings.enemyScale, difficulty: this.run.difficulty, clock: this.clock });
    this.bossRoom.reset();
    this.area = 'bossRoom';
    this.intro = { remaining: CONFIG.bossIntro.duration };
    this.events.emit('areaChanged', { area: 'bossRoom' });
  }

  finishIntro() {
    if (!this.intro) return;
    this.intro = null;
    this.bossRoom.startBattle(this.clock);
  }

  onBossDefeated() {
    this.run.markBossDefeated();
    this.progressChanged();
  }

  onPlayerDefeated() {
    const { player } = this;
    const state = CheckpointSystem.reviveState(player);
    this.checkpoints[this.run.difficulty] = CheckpointSystem.checkpointAfterDeath(player, state);
    this.saved = {
      ...this.progress(),
      level: state.level,
      levelProgress: state.levelProgress,
      inventory: { ...state.inventory },
    };
    this.run.player = null;
    this.finishRun('loss');
    this.progressChanged();
  }

  finishRun(result) {
    this.area = 'end';
    this.end = { result };
    this.events.emit('runEnded', { result });
  }

  choose(action) {
    if (this.area !== 'end') return false;
    const { result } = this.end;
    if (result === 'loss' && action === 'revive') {
      this.startMap(this.saved, null);
      this.events.emit('areaChanged', { area: 'map' });
      return true;
    }
    if (result !== 'win') return false;
    if (action === 'stay') return this.returnToMap(false);
    if (action === 'fightAgain') {
      this.enterBossRoom();
      return true;
    }
    if (action === 'continue' && this.run.difficulty < this.run.maxDifficulty) {
      this.run.advanceDifficulty();
      this.player.difficulty = this.run.difficulty;
      this.checkpoints[this.run.difficulty] = CheckpointSystem.recordEntry(this.player);
      this.map.setDifficulty(this.run.settings, this.run.difficulty);
      this.returnToMap(true);
      this.progressChanged();
      return true;
    }
    return false;
  }

  returnToMap(rescale) {
    const { player } = this;
    const exit = this.map.entrance.exitPoint;
    this.area = 'map';
    this.end = null;
    this.bossRoom = null;
    this.time.clear();
    player.x = exit.x;
    player.y = exit.y;
    player.resetMotion();
    player.levelCap = this.run.settings.levelCap;
    player.difficulty = this.run.difficulty;
    this.map.player = player;
    if (rescale || !this.map.ready) this.map.spawn();
    this.map.reset();
    this.events.emit('areaChanged', { area: 'map' });
    return true;
  }

  levelUp(materials) {
    const { player } = this;
    if (!player || this.area === 'end' || !materials || typeof materials !== 'object') return 0;
    if (LevelSystem.levelLock(player, this.world, this.clock)) return 0;
    const gained = LevelSystem.levelUpWith(player, materials);
    if (gained > 0) this.progressChanged();
    return gained;
  }

  acknowledgeNotice() {
    if (!this.updateNotice) return;
    this.updateNotice = false;
    this.progressChanged();
  }

  setPaused(paused) {
    this.paused = paused === true;
  }

  progressChanged() {
    this.progressRevision++;
  }

  progress() {
    const { player } = this;
    if (!player) return { ...this.saved, playtime: Math.floor(this.run.playtime), updateNotice: this.updateNotice, coopBossesDefeated: { ...this.coopBossesDefeated }, checkpoints: { ...this.checkpoints } };
    return {
      ...SaveFormat.serialize(this.run),
      slot: this.slot,
      coopBossesDefeated: { ...this.coopBossesDefeated },
      checkpoints: { ...this.checkpoints, [this.run.difficulty]: CheckpointSystem.copy(player.checkpoint) },
      updateNotice: this.updateNotice,
    };
  }

  progressKey() {
    const { playtime, ...rest } = this.progress();
    return JSON.stringify(rest);
  }

  moment() {
    const { player } = this;
    if (!player || !player.alive) return null;
    const captured = SnapshotSystem.capturePlayer(player, this.clock);
    if (this.area === 'map') return { area: 'map', ...captured };
    const { x, y, ...rest } = captured;
    return { area: 'map', atEntrance: true, ...rest };
  }
}
