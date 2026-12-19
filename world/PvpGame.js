import { CONFIG } from '../data/config.js';
import { getClass } from '../data/classes.js';
import { TimeSystem } from '../systems/TimeSystem.js';
import { SimEvents } from '../systems/SimEvents.js';
import { SaveFormat } from '../systems/SaveFormat.js';
import { CheckpointSystem } from '../systems/CheckpointSystem.js';
import { DefendRewind } from '../systems/DefendRewind.js';
import { PvpWorld } from './PvpWorld.js';
import { PlayerFactory } from './PlayerFactory.js';

export class PvpGame {
  constructor({ participants, mode, seed }) {
    this.time = new TimeSystem();
    this.events = new SimEvents();
    this.step = 1 / CONFIG.loop.updatesPerSecond;
    this.clock = 0;
    this.tick = 0;
    this.area = 'pvp';
    this.paused = false;
    this.speed = 1;
    this.focusScale = 1;
    this.run = null;
    this.intro = null;
    this.end = null;
    this.mode = mode;
    this.world = new PvpWorld(this.time, seed);
    this.world.defendRewind = new DefendRewind();
    this.world.events.listen((type, data) => this.events.emit(type, data));
    this.members = participants.map(({ userId, spec }) => ({ userId, spec, wins: 0, player: null }));
    this.round = null;
    this.startRound();
  }

  static createPlayer(spec) {
    const player = PlayerFactory.create(getClass(spec.classId), 0, 0);
    const record = { classId: spec.classId, level: spec.level, levelProgress: spec.levelProgress ?? 0, inventory: spec.inventory ?? {}, difficulty: spec.difficulty ?? 1 };
    const checkpoint = CheckpointSystem.fallback(record.level, record.difficulty);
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

  memberOf(player) {
    return this.members.find((member) => member.player === player) ?? null;
  }

  startRound() {
    const number = (this.round?.number ?? 0) + 1;
    this.members.forEach((member) => {
      member.player = PvpGame.createPlayer(member.spec);
    });
    this.world.setup(this.players);
    const fightAt = this.clock + CONFIG.pvp.countdown;
    this.round = { number, phase: 'countdown', fightAt, timeUpAt: fightAt + CONFIG.pvp.roundTime, overAt: null, winnerId: null, reason: null };
    this.events.emit('pvpRound', { number, fightAt });
  }

  pvpState(idOf) {
    const { round } = this;
    return {
      mode: this.mode,
      round: round.number,
      phase: round.phase,
      fightAt: round.fightAt,
      timeUpAt: round.timeUpAt,
      winnerId: round.winnerId,
      reason: round.reason,
      members: this.members.map(({ userId, wins, player }) => ({ userId, wins, playerId: idOf(player) })),
    };
  }

  update(frames) {
    this.tick++;
    if (this.end) return;
    const { round } = this;
    if (round.phase === 'fight') {
      const byPlayer = new Map();
      this.members.forEach(({ userId, player }) => {
        const frame = frames.get(userId);
        if (frame) byPlayer.set(player, frame);
      });
      this.world.step(this.step, this.clock, byPlayer);
    }
    this.clock += this.step;
    const epsilon = CONFIG.loop.timeEpsilon;
    if (round.phase === 'countdown' && this.clock >= round.fightAt - epsilon) {
      round.phase = 'fight';
      this.events.emit('pvpFight', { number: round.number });
    } else if (round.phase === 'fight') this.judgeRound();
    else if (round.phase === 'over' && this.clock >= round.overAt - epsilon) this.nextRound();
  }

  judgeRound() {
    const fallen = this.members.filter(({ player }) => !player.alive);
    if (fallen.length === 1) {
      this.endRound(this.members.find((member) => member !== fallen[0]).userId, 'knockout');
      return;
    }
    if (fallen.length === 2) {
      this.endRound(null, 'knockout');
      return;
    }
    if (this.clock < this.round.timeUpAt - CONFIG.loop.timeEpsilon) return;
    const [a, b] = this.members.map((member) => ({ member, share: member.player.hp / member.player.maxHp }));
    const winner = a.share === b.share ? null : a.share > b.share ? a.member : b.member;
    this.endRound(winner?.userId ?? null, 'time');
  }

  endRound(winnerId, reason) {
    const { round } = this;
    round.phase = 'over';
    round.winnerId = winnerId;
    round.reason = reason;
    round.overAt = this.clock + CONFIG.pvp.roundEndDelay;
    const winner = this.members.find((member) => member.userId === winnerId);
    if (winner) winner.wins++;
    this.events.emit('pvpRoundOver', { number: round.number, winnerId, reason });
  }

  nextRound() {
    const champion = this.members.find((member) => member.wins >= CONFIG.pvp.roundsToWin);
    if (champion) {
      this.finish(champion.userId, 'rounds');
      return;
    }
    if (this.round.number >= CONFIG.pvp.maxRounds) {
      const [a, b] = this.members;
      this.finish(a.wins === b.wins ? null : a.wins > b.wins ? a.userId : b.userId, 'rounds');
      return;
    }
    this.startRound();
  }

  forfeitRound(userId) {
    if (this.end || this.round.phase === 'over') return;
    const other = this.members.find((member) => member.userId !== userId);
    this.endRound(other.userId, 'forfeit');
  }

  forfeit(userId) {
    if (this.end) return;
    const other = this.members.find((member) => member.userId !== userId);
    this.finish(other.userId, 'forfeit');
  }

  finish(winnerId, reason) {
    this.end = { winnerId, reason, wins: this.members.map(({ userId, wins }) => ({ userId, wins })) };
    this.events.emit('pvpEnded', { winnerId, reason });
  }
}
