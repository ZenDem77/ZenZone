import { CONFIG } from '../data/config.js';
import { CombatSystem } from '../systems/CombatSystem.js';

const EPSILON = CONFIG.loop.timeEpsilon;
const TOUCH = 0.5;
const PASSED = ['avoided', 'ignored'];

export class LungeRush {
  constructor(enemy, settings) {
    this.enemy = enemy;
    this.settings = settings;
    this.length = 0;
    this.contact = 0;
    this.speed = settings.distance / settings.duration;
    this.direction = null;
    this.from = null;
    this.traveled = 0;
    this.seenAt = 0;
    this.spent = false;
  }

  get startsAt() {
    return this.enemy.hitAt - this.contact / this.speed;
  }

  get moving() {
    return this.from !== null;
  }

  get past() {
    return this.enemy.time >= this.enemy.hitAt - EPSILON;
  }

  aim(gap, world) {
    const { enemy, settings } = this;
    const distance = settings.distance * world.water.lungeMultiplier(enemy);
    this.direction = { x: Math.cos(enemy.angle), y: Math.sin(enemy.angle) };
    this.speed = distance / settings.duration;
    this.length = this.freeLength(distance, world.map);
    this.contact = Math.min(this.length, Math.max(0, gap));
    return this.at(enemy, this.length);
  }

  freeLength(distance, map) {
    const { enemy } = this;
    const step = CONFIG.feel.forcedMoveProbeStep;
    for (let next = step; next < distance + step; next += step) {
      const reach = Math.min(distance, next);
      if (map.blocksEntity({ ...this.at(enemy, reach), radius: enemy.radius })) return Math.min(distance, next - step + enemy.rushProbe);
    }
    return distance;
  }

  at({ x, y }, distance) {
    return { x: x + this.direction.x * distance, y: y + this.direction.y * distance };
  }

  begin(world) {
    const { enemy } = this;
    this.from = { x: enemy.x, y: enemy.y };
    this.seenAt = this.startsAt;
    enemy.lungeStart = this.from;
    enemy.lungeVoice(world);
  }

  advance(world, clock) {
    const { enemy } = this;
    if (!this.from) this.begin(world);
    const reach = Math.min(this.length, this.traveled + (enemy.time - this.seenAt) * this.speed);
    this.seenAt = enemy.time;
    const touch = this.spent ? null : this.touchOf(world.player, reach);
    if (touch === null) this.moveTo(reach);
    else if (!this.past) this.moveTo(this.gives(world.player, clock) ? reach : touch);
    else if (this.strike(world, clock)) {
      this.moveTo(touch);
      if (enemy.state === 'windup') enemy.startRecovery();
      return;
    } else this.moveTo(reach);
    if (enemy.state !== 'windup' || !this.past) return;
    this.creditDodge(world, clock);
    if (this.traveled < this.length - TOUCH) return;
    enemy.startRecovery();
    enemy.recoveryEndsAt += this.settings.turnaround;
  }

  moveTo(distance) {
    this.traveled = distance;
    Object.assign(this.enemy, this.at(this.from, distance));
  }

  gives(player, clock) {
    return player.isDashing(clock) || player.isHeavyDashing() || player.passesThrough(this.enemy);
  }

  placeOf({ x, y }) {
    const dx = x - this.from.x;
    const dy = y - this.from.y;
    return { along: dx * this.direction.x + dy * this.direction.y, aside: Math.abs(dy * this.direction.x - dx * this.direction.y) };
  }

  touchOf(player, reach) {
    if (!player.alive) return null;
    const { along, aside } = this.placeOf(player);
    const reachSum = this.enemy.radius + player.radius;
    if (aside >= reachSum || along <= this.traveled) return null;
    const touch = along - Math.sqrt(reachSum ** 2 - aside ** 2);
    return touch <= reach + TOUCH ? Math.min(reach, Math.max(this.traveled, touch)) : null;
  }

  reaches(spot) {
    const { along, aside } = this.placeOf(spot);
    const reachSum = this.enemy.radius + spot.radius;
    return aside < reachSum && along > 0 && along - Math.sqrt(reachSum ** 2 - aside ** 2) <= this.length;
  }

  strike(world, clock) {
    this.spent = true;
    const { outcome } = CombatSystem.resolveHit(this.enemy, world.player, { attackType: this.enemy.attackType, clock, world, direction: this.direction });
    return !PASSED.includes(outcome);
  }

  creditDodge(world, clock) {
    const { player } = world;
    if (this.spent || !player.alive || !player.dashedRecently?.(clock) || this.touchOf(player, this.length) !== null) return;
    this.spent = true;
    CombatSystem.resolveMiss(this.enemy.attackType, player, { clock, world, reaches: (spot) => this.reaches(spot) });
  }
}
