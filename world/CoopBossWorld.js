import { CONFIG } from '../data/config.js';
import { CombatWorld } from './CombatWorld.js';
import { InputFrame } from './InputFrame.js';
import { Boss } from '../entities/Boss.js';
import { CoopTargeting } from '../systems/CoopTargeting.js';

export class CoopBossWorld extends CombatWorld {
  constructor(time, seed) {
    super(CONFIG.bossRoom, time, seed);
    this.room = CONFIG.bossRoom;
    this.players = [];
    this.downed = new Set();
    this.boss = null;
    this.definition = null;
    this.scale = null;
    this.targeting = new CoopTargeting();
    this.locked = true;
    this.victoryAt = null;
    this.failAt = null;
    this.blocksLeveling = true;
    this.idle = new InputFrame();
    this.events.listen((type, data) => this.observe(type, data));
  }

  static scaling(count) {
    const { hpPerExtraPlayer, damagePerExtraPlayer } = CONFIG.coop.scaling;
    return { hp: 1 + hpPerExtraPlayer * (count - 1), damage: 1 + damagePerExtraPlayer * (count - 1) };
  }

  setup(players, definition, clock) {
    this.useRandom();
    this.players = players;
    this.definition = definition;
    players.forEach((player, index) => {
      player.resetMotion();
      const spot = this.spawnPoint(index, players.length);
      player.x = spot.x;
      player.y = spot.y;
    });
    this.scale = CoopBossWorld.scaling(players.length);
    const { stats } = definition;
    const scaled = { hp: Math.round(stats.hp * this.scale.hp), damage: stats.damage * this.scale.damage, defense: stats.defense };
    this.boss = new Boss(this.room.bossSpawn.x, this.room.bossSpawn.y, 1, 1, definition, scaled);
    this.enemies = [this.boss];
    this.targeting.choose(this, clock);
  }

  spawnPoint(index, count) {
    const offset = (index - (count - 1) / 2) * CONFIG.coop.spawnSpacing;
    return { x: this.room.playerSpawn.x + offset, y: this.room.playerSpawn.y };
  }

  startBattle(clock) {
    this.boss.dormantUntil = clock + CONFIG.boss.bossStartGraceTime;
    this.boss.hitFlashUntil = clock + CONFIG.boss.startFlashDuration;
  }

  observe(type, data) {
    if (type === 'damage' && data.target === this.boss && this.players.includes(data.attacker)) this.targeting.noteDamage(data.attacker, data.amount);
  }

  activePlayers() {
    return this.players.filter((player) => player.alive);
  }

  targetOf() {
    return this.targeting.target ?? this.players[0];
  }

  targetsFor() {
    return this.players;
  }

  isPlayer(entity) {
    return this.players.includes(entity);
  }

  separatePlayer(clock) {
    this.activePlayers().forEach((player) => this.separate(player, clock));
  }

  rewardKill() {}

  step(dt, clock, frames) {
    this.useRandom();
    const alive = this.activePlayers();
    alive.forEach((player) => this.defendRewind?.observe(player, frames.get(player), clock));
    this.targeting.update(dt, clock, this);
    this.water.update(dt, [...alive, ...this.enemies], this.events);
    alive.forEach((player) => player.update(dt, clock, frames.get(player) ?? this.idle, this));
    this.enemies.forEach((enemy) => enemy.update(dt, clock, this));
    this.projectiles.forEach((projectile) => projectile.update(dt, clock, this));
    this.projectiles = this.projectiles.filter((projectile) => projectile.alive);
    this.defendRewind?.update(clock, this);
    this.separateEnemies();
    this.separatePlayer(clock);
    this.explosions.update(dt, this, clock);
    this.removeDeadEnemies(clock);
    this.updateDowned(clock);
  }

  down(player) {
    if (!player.alive) return;
    player.hp = 0;
  }

  updateDowned(clock) {
    this.players.filter((player) => !player.alive && !this.downed.has(player)).forEach((player) => {
      this.downed.add(player);
      player.resetMotion();
      this.events.emit('playerDowned', { player });
    });
    if (this.failAt === null && this.victoryAt === null && this.activePlayers().length === 0) this.failAt = clock + CONFIG.coop.failDelay;
  }

  onEnemyDefeated(enemy, clock) {
    super.onEnemyDefeated(enemy, clock);
    if (enemy !== this.boss) return;
    this.events.emit('bossDefeated', { boss: enemy });
    this.locked = false;
    this.projectiles = [];
    this.failAt = null;
    this.victoryAt = clock + this.room.victoryDelay;
    this.activePlayers().forEach((player) => player.showFeedback(`${enemy.tier.name} defeated!`, CONFIG.theme.doorOpen, clock));
  }

  outcome(clock) {
    const epsilon = CONFIG.loop.timeEpsilon;
    if (this.victoryAt !== null && clock >= this.victoryAt - epsilon) return 'win';
    if (this.failAt !== null && clock >= this.failAt - epsilon) return 'fail';
    return null;
  }
}
