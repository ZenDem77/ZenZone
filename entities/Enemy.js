import { CONFIG } from '../data/config.js';
import { ENEMY_BEHAVIOR, ENEMY_PROFILES } from '../data/enemies.js';
import { EnemyBrain } from '../ai/EnemyBrain.js';
import { CombatSystem } from '../systems/CombatSystem.js';
import { Projectile } from './Projectile.js';
import { Random } from '../systems/Random.js';

export class Enemy {
  constructor(tierId, tier, level, x, y, behavior = ENEMY_BEHAVIOR) {
    this.tierId = tierId;
    this.behavior = behavior;
    this.tier = tier;
    this.level = level;
    this.x = x;
    this.y = y;
    this.home = { x, y };
    this.radius = tier.radius;
    this.maxHp = tier.hp;
    this.hp = this.maxHp;
    this.damageValue = tier.damage;
    this.exp = tier.exp;
    this.showsHpBar = true;
    this.alive = true;

    this.time = 0;
    this.timeScale = 1;
    this.state = 'idle';
    this.angle = Random.next() * Math.PI * 2;
    this.windupStartedAt = 0;
    this.feintCancelAt = null;
    this.brain = ENEMY_PROFILES[tierId] ? new EnemyBrain(this, ENEMY_PROFILES[tierId]) : null;
    this.planAttack();
    this.hitAt = 0;
    this.lungeStart = null;
    this.lungeEnd = null;
    this.recoveryEndsAt = 0;
    this.staggerEndsAt = 0;
    this.staggerDuration = 0;
    this.staggerColor = CONFIG.combat.stun.colors.enemy;
    this.slashShownUntil = -Infinity;
    this.lastSlash = null;
    this.hitFlashUntil = -Infinity;
    this.invincibleUntil = -Infinity;
    this.dormantUntil = -Infinity;
    this.knockback = null;
    this.squash = null;
    this.regenGlow = 0;
    this.regenerating = false;
    this.path = null;
    this.pathGoal = null;
    this.repathAt = -Infinity;
  }

  stat(key) {
    if (key === 'damage') return this.damageValue;
    if (key === 'defense') return this.tier.defense;
    return 0;
  }

  startSquash(angle, settings) {
    this.squash = { at: this.time, angle, ...settings };
  }

  isInvincible(clock) {
    return clock < this.invincibleUntil - CONFIG.loop.timeEpsilon;
  }

  takeDamage(amount, clock) {
    this.hp -= amount;
    this.hitFlashUntil = clock + CONFIG.combat.hitFlashDuration;
    if (this.hp <= 0) this.alive = false;
    if (this.state === 'idle' || this.state === 'returning') this.state = 'chasing';
  }

  isFlashing() {
    return this.state === 'windup'
      && this.attackType !== 'normal'
      && this.attackStyle !== 'projectile'
      && this.cueRemaining() <= CONFIG.combat.flashDuration + CONFIG.loop.timeEpsilon;
  }

  cueRemaining() {
    return Math.max(0, this.hitAt - this.time);
  }

  goldHitIn(player) {
    if (this.state !== 'windup' || this.attackType !== 'gold') return Infinity;
    const untilHit = Math.max(0, this.hitAt - this.time);
    if (this.attackStyle !== 'projectile') return untilHit;
    const { radius } = this.attackSettings();
    const gap = Math.hypot(player.x - this.x, player.y - this.y) - this.radius - radius - player.radius;
    return untilHit + Math.max(0, gap) / this.projectileSpeed();
  }

  projectileSpeed() {
    return this.attackSettings().speed[this.attackType];
  }

  update(dt, clock, world) {
    if (!this.alive) return;
    if (clock < this.dormantUntil - CONFIG.loop.timeEpsilon) return;
    this.timeScale = world.timeScale(clock);
    this.time += dt * this.timeScale;
    dt *= this.timeScale;
    this.updateKnockback(world);
    this.regenerating = false;
    const player = world.targetOf(this);
    this.brain?.sense(player);
    const seen = this.brain ? this.brain.perceived() : player;
    const distance = Math.hypot(seen.x - this.x, seen.y - this.y);
    const detects = seen.alive && distance <= this.tier.detectionRange;

    if (!this.brain?.heavyDodge.update(dt, clock, world)) {
      switch (this.state) {
        case 'idle':
          if (detects) this.state = 'chasing';
          else this.regenerate(dt);
          break;
        case 'returning':
          this.regenerate(dt);
          if (detects) {
            this.state = 'chasing';
          } else if (this.returnHome(dt, world) <= this.behavior.homeTolerance) {
            this.state = 'idle';
          }
          break;
        case 'chasing':
          if (this.brain) this.brain.update(dt, world);
          else this.updateChase(dt * world.water.speedMultiplier(this), player, distance, world);
          break;
        case 'windup':
          this.updateWindup(clock, world, dt);
          break;
        case 'staggered':
          if (this.time >= this.staggerEndsAt - CONFIG.loop.timeEpsilon) this.state = 'chasing';
          break;
        case 'recovery':
          if (this.time >= this.recoveryEndsAt - CONFIG.loop.timeEpsilon) this.state = 'chasing';
          break;
      }
    }

    const fade = dt / CONFIG.regenGlow.fadeTime;
    this.regenGlow = Math.min(1, Math.max(0, this.regenGlow + (this.regenerating ? fade : -fade)));
    world.map.resolveCircle(this);
  }

  hasClearShot(player, world) {
    return world.pathfinding?.clearPath(this, player, CONFIG.pathfinding.attackClearance) ?? true;
  }

  returnHome(dt, world) {
    if (this.brain) return this.brain.returnHome(dt, world);
    return this.navigateTo(this.home, this.tier.moveSpeed * world.water.speedMultiplier(this) * dt, 0, world);
  }

  navigateTo(target, step, stopDistance, world) {
    const waypoint = this.waypointToward(target, world);
    if (waypoint === target) return this.moveToward(target, step, stopDistance);
    this.moveToward(waypoint, step);
    return Math.hypot(target.x - this.x, target.y - this.y);
  }

  waypointToward(target, world) {
    const nav = world.pathfinding;
    if (!nav || nav.clearPath(this, target, this.radius)) {
      this.path = null;
      return target;
    }
    const settings = CONFIG.pathfinding;
    const goalMoved = !this.pathGoal || Math.hypot(this.pathGoal.x - target.x, this.pathGoal.y - target.y) > settings.repathDistance;
    if (!this.path || goalMoved || this.time >= this.repathAt) {
      this.path = nav.findPath(this, target, this.radius);
      this.pathGoal = { x: target.x, y: target.y };
      this.repathAt = this.time + settings.repathInterval + Random.next() * settings.repathJitter;
    }
    while (this.path?.length && Math.hypot(this.path[0].x - this.x, this.path[0].y - this.y) <= settings.waypointTolerance) this.path.shift();
    return this.path?.length ? this.path[0] : target;
  }

  regenerate(dt) {
    if (this.hp < this.maxHp) this.regenerating = true;
    this.hp = Math.min(this.maxHp, this.hp + this.maxHp * this.behavior.returnHealPerSecond * dt);
  }

  updateChase(dt, player, distance, world) {
    if (!player.alive || distance > this.tier.detectionRange * this.behavior.leashMultiplier) {
      this.state = 'returning';
      return;
    }
    this.faceToward(player);
    if (this.tooCloseForColoredProjectile(distance)) this.attackStyle = 'lunge';
    if (distance <= this.attackSettings().triggerRange && this.hasClearShot(player, world)) {
      this.beginWindup();
      return;
    }
    this.navigateTo(player, this.tier.moveSpeed * dt, this.radius + player.radius, world);
  }

  beginWindup({ feint = false } = {}) {
    const variation = this.attackType === 'normal' ? 0 : this.brain?.profile.neutralVariation ?? 0;
    const windup = this.tier.windups[this.attackType] + (Random.next() * 2 - 1) * variation;
    this.state = 'windup';
    this.windupStartedAt = this.time;
    this.aimLocked = false;
    this.hitAt = this.time + windup;
    this.feintCancelAt = feint ? this.brain.feint.cancelTime(this, windup) : null;
    this.cuePlayed = false;
    this.lungeStart = null;
    this.lungeEnd = null;
  }

  forceAttack(player, type, style) {
    if (!['idle', 'returning', 'chasing'].includes(this.state)) return false;
    this.attackType = type;
    this.attackStyle = style;
    this.faceToward(player);
    this.beginWindup();
    return true;
  }

  tooCloseForColoredProjectile(distance) {
    return this.attackStyle === 'projectile'
      && this.attackType !== 'normal'
      && distance < this.behavior.projectile.minColoredRange;
  }

  planAttack() {
    this.attackStyle = this.brain ? null : this.chooseStyle();
    this.attackType = this.chooseType();
    this.brain?.resetPlan();
  }

  attackSettings() {
    return this.behavior[this.attackStyle];
  }

  chooseStyle() {
    const styles = this.tier.attackStyles;
    return styles[Math.floor(Random.next() * styles.length)];
  }

  chooseType() {
    const entries = Object.entries(this.tier.attackTypeWeights);
    const total = entries.reduce((sum, [, weight]) => sum + weight, 0);
    let roll = Random.next() * total;
    for (const [type, weight] of entries) {
      roll -= weight;
      if (roll < 0) return type;
    }
    return entries[entries.length - 1][0];
  }

  aimLockTime() {
    if (this.brain) return this.brain.aimLockTime();
    const lead = this.attackType === 'normal' ? this.behavior.aimLockBeforeHit : CONFIG.combat.flashDuration;
    return this.hitAt - lead;
  }

  updateWindup(clock, world, dt) {
    if (this.feintCancelAt !== null && this.time >= this.feintCancelAt - CONFIG.loop.timeEpsilon) {
      this.cancelFeint();
      return;
    }
    if (!this.cuePlayed && this.isFlashing()) {
      this.cuePlayed = true;
      world.events.sound(`${this.attackType}Cue`);
    }
    if (this.time < this.aimLockTime() - CONFIG.loop.timeEpsilon) this.trackTarget(world.targetOf(this), dt);
    else if (!this.aimLocked) {
      this.aimLocked = true;
      this.brain?.markAimLock(world.targetOf(this));
    }
    if (this.attackStyle === 'lunge' && this.feintCancelAt === null && this.time >= this.lungeTravelStart() - CONFIG.loop.timeEpsilon) this.advanceLunge(world);
    if (this.time < this.hitAt - CONFIG.loop.timeEpsilon) return;

    if (this.attackStyle === 'lunge') this.lunge(clock, world);
    if (this.attackStyle === 'projectile') this.fireProjectile(world);
    if (this.attackStyle === 'slash') this.slash(clock, world);
    if (this.state === 'windup') this.startRecovery();
  }

  trackTarget(player, dt) {
    const point = this.brain ? this.brain.aimPoint(player) : player;
    if (this.brain) this.brain.turnFacing(point, dt);
    else this.faceToward(point);
    if (this.attackStyle !== 'lunge') return;
    const distance = Math.hypot(point.x - this.x, point.y - this.y);
    const travel = Math.min(Math.max(distance - this.radius, 0), this.attackSettings().maxDistance);
    this.lungeEnd = {
      x: this.x + Math.cos(this.angle) * travel,
      y: this.y + Math.sin(this.angle) * travel,
    };
  }

  lungeTravelStart() {
    return this.hitAt - this.attackSettings().travelDuration;
  }

  advanceLunge(world) {
    if (!this.lungeStart) {
      this.lungeStart = { x: this.x, y: this.y };
      const scale = world.water.lungeMultiplier(this);
      this.lungeEnd = { x: this.x + (this.lungeEnd.x - this.x) * scale, y: this.y + (this.lungeEnd.y - this.y) * scale };
    }
    const progress = Math.min(1, (this.time - this.lungeTravelStart()) / this.attackSettings().travelDuration);
    this.x = this.lungeStart.x + (this.lungeEnd.x - this.lungeStart.x) * progress;
    this.y = this.lungeStart.y + (this.lungeEnd.y - this.lungeStart.y) * progress;
  }

  lunge(clock, world) {
    world.targetsFor(this).forEach((player) => {
      if (player.alive && CombatSystem.circlesOverlap(this, player)) {
        const direction = { x: Math.cos(this.angle), y: Math.sin(this.angle) };
        CombatSystem.resolveHit(this, player, { attackType: this.attackType, clock, world, direction });
        return;
      }
      CombatSystem.resolveMiss(this.attackType, player, { clock, world });
    });
  }

  fireProjectile(world) {
    const { radius, range } = this.attackSettings();
    const speed = this.projectileSpeed();
    world.projectiles.push(new Projectile({
      x: this.x + Math.cos(this.angle) * this.radius,
      y: this.y + Math.sin(this.angle) * this.radius,
      angle: this.angle,
      speed,
      radius,
      lifetime: range / speed,
      owner: this,
      hits: 'player',
      color: this.tier.color,
      attackType: this.attackType,
    }));
  }

  slash(clock, world) {
    const settings = this.attackSettings();
    const { radius, arcDegrees, visualDuration } = settings;
    this.lastSlash = { settings, angle: this.angle };
    this.slashShownUntil = this.time + visualDuration;
    world.targetsFor(this).forEach((player) => {
      if (player.alive && CombatSystem.circleInArc(this, this.angle, radius, arcDegrees, player)) {
        CombatSystem.resolveHit(this, player, { attackType: this.attackType, clock, world });
        return;
      }
      CombatSystem.resolveMiss(this.attackType, player, { clock, world });
    });
  }

  applyStagger(clock, duration, { type = null } = {}) {
    this.startStun(duration, type);
    this.planAttack();
  }

  applyKnockback(direction, settings) {
    this.knockback = { from: { x: this.x, y: this.y }, direction, ...settings, startedAt: this.time, traveled: 0 };
  }

  updateKnockback(world) {
    const move = this.knockback;
    if (!move) return;
    const progress = Math.min(1, Math.max(0, (this.time - move.startedAt) / move.duration));
    const target = move.distance * (1 - (1 - progress) ** move.easePower);
    const step = CONFIG.feel.forcedMoveProbeStep;
    let blocked = false;
    while (move.traveled < target) {
      const next = Math.min(target, move.traveled + step);
      const point = { x: move.from.x + move.direction.x * next, y: move.from.y + move.direction.y * next, radius: this.radius };
      if (world.map.blocksEntity(point)) {
        blocked = true;
        break;
      }
      move.traveled = next;
    }
    this.x = move.from.x + move.direction.x * move.traveled;
    this.y = move.from.y + move.direction.y * move.traveled;
    if (blocked || progress >= 1) this.knockback = null;
  }

  startStun(duration, type = null) {
    const { colors } = CONFIG.combat.stun;
    this.feintCancelAt = null;
    this.brain?.heavyDodge.cancel();
    this.state = 'staggered';
    this.staggerEndsAt = this.time + duration;
    this.staggerDuration = duration;
    this.staggerColor = colors[type] ?? colors.enemy;
  }

  applyParryStagger() {
    this.startStun(CONFIG.combat.parryEnemyStagger);
    this.planAttack();
  }

  startRecovery() {
    this.state = 'recovery';
    this.recoveryEndsAt = this.time + this.tier.recovery;
    this.planAttack();
    this.brain?.afterAttack();
  }

  cancelAttack() {
    this.feintCancelAt = null;
    this.lungeStart = null;
    this.state = 'chasing';
    this.planAttack();
  }

  cancelFeint() {
    this.state = 'recovery';
    this.feintCancelAt = null;
    this.recoveryEndsAt = this.time + this.brain.feint.recovery();
    this.brain.feint.onCancelled();
  }

  faceToward(point) {
    this.angle = Math.atan2(point.y - this.y, point.x - this.x);
  }

  moveToward(point, step, stopDistance = 0) {
    const dx = point.x - this.x;
    const dy = point.y - this.y;
    const distance = Math.hypot(dx, dy);
    if (distance === 0) return 0;
    const travel = Math.max(0, Math.min(step, distance - stopDistance));
    this.angle = Math.atan2(dy, dx);
    this.x += (dx / distance) * travel;
    this.y += (dy / distance) * travel;
    return distance - travel;
  }
}
