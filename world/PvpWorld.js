import { CONFIG } from '../data/config.js';
import { CombatWorld } from './CombatWorld.js';
import { InputFrame } from './InputFrame.js';

export class PvpWorld extends CombatWorld {
  constructor(time, seed) {
    super(CONFIG.bossRoom, time, seed);
    this.room = CONFIG.bossRoom;
    this.players = [];
    this.heavyIsGold = true;
    this.locked = true;
    this.clock = 0;
    this.blocksLeveling = true;
    this.idle = new InputFrame();
  }

  setup(players) {
    this.reset();
    this.players = players;
    players.forEach((player, index) => {
      const spot = CONFIG.pvp.spawns[index];
      player.resetMotion();
      player.x = spot.x;
      player.y = spot.y;
      player.hp = player.maxHp;
    });
  }

  heavyCommit() {
    return CONFIG.pvp.heavyCommit;
  }

  activePlayers() {
    return this.players.filter((player) => player.alive);
  }

  foesOf(entity) {
    return this.players.filter((player) => player !== entity);
  }

  targetOf(entity) {
    return this.foesOf(entity)[0] ?? this.players[0];
  }

  targetsFor(entity) {
    return this.foesOf(entity);
  }

  isPlayer(entity) {
    return this.players.includes(entity);
  }

  startTimeSlow(clock, duration, factor, focus = null) {
    if (this.isPlayer(focus)) focus.slowFor(clock, duration, factor);
  }

  goldHitIn(player) {
    const commits = this.foesOf(player).map((foe) => foe.commitThreatIn(player, this.clock));
    const arrows = this.projectiles.filter((projectile) => projectile.owner !== player && projectile.attackType === 'heavy' && !projectile.passedThrough.has(player))
      .map((projectile) => projectile.timeToReach(player));
    return Math.min(Infinity, this.defendRewind?.hitIn(player) ?? Infinity, ...commits, ...arrows);
  }

  rewardKill() {}

  step(dt, clock, frames) {
    this.clock = clock;
    this.useRandom();
    const alive = this.activePlayers();
    alive.forEach((player) => this.defendRewind?.observe(player, frames.get(player), clock));
    this.water.update(dt, alive, this.events);
    alive.forEach((player) => player.update(dt, clock, frames.get(player) ?? this.idle, this));
    this.projectiles.forEach((projectile) => projectile.update(dt, clock, this));
    this.projectiles = this.projectiles.filter((projectile) => projectile.alive);
    this.defendRewind?.update(clock, this);
    this.separatePlayers(clock);
  }

  separatePlayers(clock) {
    const [a, b] = this.players;
    if (!a?.alive || !b?.alive) return;
    if ([a, b].some((player) => player.isDashing(clock) || player.isHeavyDashing())) return;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const distance = Math.hypot(dx, dy);
    const overlap = a.radius + b.radius - distance;
    if (overlap <= 0) return;
    const nx = distance === 0 ? 1 : dx / distance;
    const ny = distance === 0 ? 0 : dy / distance;
    a.x -= nx * (overlap / 2);
    a.y -= ny * (overlap / 2);
    b.x += nx * (overlap / 2);
    b.y += ny * (overlap / 2);
    this.map.resolveCircle(a);
    this.map.resolveCircle(b);
  }
}
