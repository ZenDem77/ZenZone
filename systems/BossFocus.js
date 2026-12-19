import { CONFIG } from '../data/config.js';

const clamp01 = (value) => Math.min(1, Math.max(0, value));
const easeOutCubic = (t) => 1 - (1 - t) ** 3;

export class BossFocus {
  constructor() {
    this.reset();
  }

  get settings() {
    return CONFIG.boss.goldFocus;
  }

  get active() {
    return this.phase !== 'idle';
  }

  reset() {
    this.phase = 'idle';
    this.windupHitAt = null;
    this.style = null;
    this.projectile = null;
    this.timeScale = 1;
    this.slowAge = null;
    this.slowFrom = 1;
  }

  update(world, clock) {
    const { boss, player } = world;
    if (!boss) return;
    if (this.phase === 'windup') this.followWindup(world, boss);
    if (this.phase === 'projectile') this.followProjectile(world, player);
    this.checkStart(world, boss, player, clock);
  }

  checkStart(world, boss, player, clock) {
    const startsGold = boss.alive && boss.state === 'windup' && boss.attackType === 'gold';
    if (!startsGold || boss.hitAt === this.windupHitAt || clock < boss.dormantUntil - CONFIG.loop.timeEpsilon) return;
    this.windupHitAt = boss.hitAt;
    if (this.inDanger(boss, player)) this.start(world, boss);
  }

  inDanger(boss, player) {
    const { danger } = this.settings;
    const dx = player.x - boss.x;
    const dy = player.y - boss.y;
    const along = dx * Math.cos(boss.angle) + dy * Math.sin(boss.angle);
    const across = Math.abs(-dx * Math.sin(boss.angle) + dy * Math.cos(boss.angle));
    if (boss.attackStyle === 'projectile') return along > 0 && across - player.radius <= danger.projectilePathWidth / 2;
    const halfArc = (danger.slashArcDegrees * Math.PI) / 360;
    const facing = Math.abs(Math.atan2(across, along));
    return Math.hypot(dx, dy) - player.radius <= danger.slashRadius && facing <= halfArc;
  }

  start(world, boss) {
    this.phase = 'windup';
    this.style = boss.attackStyle;
    this.projectile = null;
    this.slowFrom = this.timeScale;
    this.slowAge = 0;
    world.events.emit('bossFocus', { state: 'start', boss });
    world.events.sound('bossFocus');
  }

  followWindup(world, boss) {
    const stillWindingUp = boss.alive && boss.state === 'windup' && boss.hitAt === this.windupHitAt;
    if (stillWindingUp) return;
    const reachedHit = boss.alive && boss.time >= this.windupHitAt - CONFIG.loop.timeEpsilon;
    if (!reachedHit) {
      this.finish(world, true);
      return;
    }
    if (this.style === 'projectile') {
      const projectile = [...world.projectiles].reverse().find((entry) => entry.owner === boss && entry.attackType === 'gold' && entry.alive);
      if (projectile) {
        this.projectile = projectile;
        this.phase = 'projectile';
        return;
      }
    }
    this.finish(world, false);
  }

  followProjectile(world, player) {
    if (this.projectile.alive && this.projectile.goldHitIn(player) !== Infinity) return;
    this.finish(world, false);
  }

  finish(world, cancelled) {
    this.phase = 'idle';
    this.projectile = null;
    this.timeScale = 1;
    this.slowAge = null;
    world.events.emit('bossFocus', { state: 'end', cancelled });
  }

  tick(realDt) {
    if (this.slowAge === null) return;
    const { zenGoldSlowScale, slowRampIn } = this.settings;
    this.slowAge += realDt;
    this.timeScale = this.slowFrom + (zenGoldSlowScale - this.slowFrom) * easeOutCubic(clamp01(this.slowAge / slowRampIn));
  }
}
