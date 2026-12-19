import { CONFIG } from '../data/config.js';
import { getClass } from '../data/classes.js';
import { TimeSystem } from '../systems/TimeSystem.js';
import { SimEvents } from '../systems/SimEvents.js';
import { SaveFormat } from '../systems/SaveFormat.js';
import { CheckpointSystem } from '../systems/CheckpointSystem.js';
import { DefendRewind } from '../systems/DefendRewind.js';
import { CoopBossWorld } from './CoopBossWorld.js';
import { PlayerFactory } from './PlayerFactory.js';

export class CoopGame {
  constructor({ participants, definition, seed }) {
    this.time = new TimeSystem();
    this.events = new SimEvents();
    this.step = 1 / CONFIG.loop.updatesPerSecond;
    this.clock = 0;
    this.tick = 0;
    this.area = 'coopBoss';
    this.paused = false;
    this.speed = 1;
    this.focusScale = 1;
    this.run = null;
    this.end = null;
    this.intro = { remaining: CONFIG.bossIntro.duration };
    this.definition = definition;
    this.world = new CoopBossWorld(this.time, seed);
    this.world.defendRewind = new DefendRewind();
    this.world.events.listen((type, data) => this.events.emit(type, data));
    this.members = participants.map(({ userId, record }) => ({ userId, player: CoopGame.createPlayer(record) }));
    this.world.setup(this.players, definition, this.clock);
  }

  static createPlayer(record) {
    const player = PlayerFactory.create(getClass(record.classId), 0, 0);
    const saved = record.checkpoints?.[record.difficulty];
    const checkpoint = SaveFormat.isValidCheckpoint(saved, record)
      ? SaveFormat.normalizeCheckpoint(saved, record)
      : CheckpointSystem.fallback(record.level, record.difficulty);
    SaveFormat.applyToPlayer({ ...record, checkpoint }, player);
    player.difficulty = record.difficulty;
    return player;
  }

  get players() {
    return this.members.map((member) => member.player);
  }

  get player() {
    return null;
  }

  playerOf(userId) {
    return this.members.find((member) => member.userId === userId)?.player ?? null;
  }

  coopState(idOf) {
    return {
      bossId: this.definition.id,
      members: this.members.map(({ userId, player }) => ({ userId, playerId: idOf(player), downed: !player.alive })),
      scale: this.world.scale,
      targetId: idOf(this.world.targeting.target),
      failAt: this.world.failAt,
    };
  }

  finishIntro() {
    if (!this.intro) return;
    this.intro = null;
    this.world.startBattle(this.clock);
  }

  down(userId) {
    const player = this.playerOf(userId);
    if (player && !this.end) this.world.down(player);
  }

  update(frames) {
    this.tick++;
    if (this.end) return;
    if (this.intro) {
      this.intro.remaining -= this.step;
      if (this.intro.remaining <= 0) this.finishIntro();
      return;
    }
    const byPlayer = new Map();
    this.members.forEach(({ userId, player }) => {
      const frame = frames.get(userId);
      if (frame) byPlayer.set(player, frame);
    });
    this.world.step(this.step, this.clock, byPlayer);
    this.clock += this.step;
    const outcome = this.world.outcome(this.clock);
    if (outcome) this.finish(outcome);
  }

  finish(result) {
    this.end = { result, bossId: this.definition.id, downed: this.members.filter(({ player }) => !player.alive).map(({ userId }) => userId) };
    this.events.emit('coopEnded', { result });
  }
}
