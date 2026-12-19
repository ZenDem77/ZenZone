import { CONFIG } from '../data/config.js';

export class CoopTargeting {
  constructor() {
    this.target = null;
    this.threat = new Map();
    this.dealt = new Map();
    this.lastTargeted = new Map();
    this.bossState = null;
  }

  noteDamage(player, amount) {
    this.threat.set(player, (this.threat.get(player) ?? 0) + amount);
    this.dealt.set(player, (this.dealt.get(player) ?? 0) + amount);
  }

  update(dt, clock, world) {
    const decay = Math.exp(-dt / CONFIG.coop.targeting.threatMemory);
    this.threat.forEach((value, player) => this.threat.set(player, value * decay));
    const { boss } = world;
    const free = boss.state === 'chasing' || boss.state === 'idle';
    const finishedAttack = free && this.bossState !== null && this.bossState !== 'chasing' && this.bossState !== 'idle';
    if (!this.target?.alive || finishedAttack) this.choose(world, clock);
    this.bossState = boss.state;
  }

  score(boss, player, clock, maxThreat) {
    const settings = CONFIG.coop.targeting;
    const distance = Math.hypot(player.x - boss.x, player.y - boss.y);
    const near = 1 - Math.min(1, distance / settings.distanceRange);
    const threat = maxThreat > 0 ? (this.threat.get(player) ?? 0) / maxThreat : 0;
    const idle = Math.min(1, (clock - (this.lastTargeted.get(player) ?? -Infinity)) / settings.idleCap);
    return settings.distanceWeight * near + settings.threatWeight * threat + settings.idleWeight * idle;
  }

  choose(world, clock) {
    const { boss } = world;
    const alive = world.players.filter((player) => player.alive);
    if (alive.length === 0) return;
    const maxThreat = Math.max(0, ...alive.map((player) => this.threat.get(player) ?? 0));
    let best = alive[0];
    let bestScore = -Infinity;
    alive.forEach((player) => {
      const score = this.score(boss, player, clock, maxThreat);
      if (score > bestScore) {
        best = player;
        bestScore = score;
      }
    });
    this.lastTargeted.set(best, clock);
    if (best === this.target) return;
    this.target = best;
    world.events.emit('bossTarget', { boss, target: best });
  }
}
