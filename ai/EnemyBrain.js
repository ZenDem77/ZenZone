import { CONFIG } from '../data/config.js';
import { ENEMY_AI } from '../data/enemies.js';
import { AttackSelector } from './AttackSelector.js';
import { ApproachBehavior } from './behaviors/ApproachBehavior.js';
import { StrafeBehavior } from './behaviors/StrafeBehavior.js';
import { RetreatBehavior } from './behaviors/RetreatBehavior.js';
import { HoldBehavior } from './behaviors/HoldBehavior.js';
import { FlankBehavior } from './behaviors/FlankBehavior.js';
import { FeintBehavior } from './behaviors/FeintBehavior.js';
import { HeavyDodgeBehavior } from './behaviors/HeavyDodgeBehavior.js';

const TAU = Math.PI * 2;
const DEGREES = Math.PI / 180;
const ATTACK_STYLES = new Set(['lunge', 'projectile', 'slash', 'blast', 'burrow']);

export class EnemyBrain {
  constructor(enemy, profile, settings = ENEMY_AI) {
    this.enemy = enemy;
    this.profile = profile;
    this.settings = settings;
    this.selector = new AttackSelector(profile);
    this.approach = new ApproachBehavior(this);
    this.feint = new FeintBehavior(this);
    this.heavyDodge = new HeavyDodgeBehavior(this);
    this.behaviors = {
      strafe: new StrafeBehavior(this),
      retreat: new RetreatBehavior(this),
      hold: new HoldBehavior(this),
      flank: new FlankBehavior(this),
      advance: this.approach,
    };
    this.lastAttackStyle = null;
    this.planStartedAt = 0;
    this.history = [];
    this.mode = 'idle';
    this.steerSide = Math.random() < 0.5 ? 1 : -1;
    this.wobblePhase = Math.random() * TAU;
    this.lastKnown = null;
    this.lockMarker = null;
    this.searchEndsAt = 0;
    this.movedAt = -Infinity;
    this.resetPlan();
  }

  get feintChance() {
    return this.profile.feintChance ?? 0;
  }

  static angleDiff(to, from) {
    return ((((to - from + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
  }

  static rotateToward(from, to, maxStep) {
    const diff = EnemyBrain.angleDiff(to, from);
    if (Math.abs(diff) <= maxStep) return from + diff;
    return from + Math.sign(diff) * maxStep;
  }

  resetPlan() {
    this.used = new Set();
    this.queued = null;
    this.active = null;
    this.heading = this.enemy.angle;
  }

  observe() {}

  interrupted() {}

  advance() {
    const { tier, fearless, foresight } = this.enemy;
    return fearless ? Math.max(0, tier.recovery - foresight.lead) : tier.recovery;
  }

  sense(player) {
    const now = this.enemy.time;
    this.history.push({ t: now, x: player.x, y: player.y, alive: player.alive && !player.sheltered });
    const keepFrom = now - Math.max(this.profile.reactionDelay, this.settings.velocityWindow) - this.settings.historyPadding;
    while (this.history.length > 2 && this.history[1].t <= keepFrom) this.history.shift();
  }

  refocus(player) {
    this.history.length = 0;
    this.sense(player);
  }

  sampleAt(time) {
    let sample = this.history[0];
    for (const entry of this.history) {
      if (entry.t > time + CONFIG.loop.timeEpsilon) break;
      sample = entry;
    }
    return sample;
  }

  perceived() {
    return this.sampleAt(this.enemy.time - this.profile.reactionDelay);
  }

  playerVelocity() {
    const latest = this.history[this.history.length - 1];
    const earlier = this.sampleAt(latest.t - this.settings.velocityWindow);
    const span = latest.t - earlier.t;
    if (span <= 0) return { x: 0, y: 0 };
    return { x: (latest.x - earlier.x) / span, y: (latest.y - earlier.y) / span };
  }

  update(dt, world) {
    const { enemy } = this;
    const seen = this.perceived();
    const distance = Math.hypot(seen.x - enemy.x, seen.y - enemy.y);
    this.keepSpacing(world);
    if (this.searchEndsAt) {
      if (seen.alive && distance <= enemy.tier.detectionRange) this.searchEndsAt = 0;
      else return this.search(dt, world);
    } else if (!seen.alive || distance > enemy.leash) {
      this.searchEndsAt = enemy.time + this.settings.searchDuration;
      return this.search(dt, world);
    }
    this.lastKnown = { x: seen.x, y: seen.y };
    this.engage(dt, seen, distance, world);
  }

  search(dt, world) {
    const { enemy } = this;
    if (!this.lastKnown || enemy.time >= this.searchEndsAt - CONFIG.loop.timeEpsilon) {
      this.stopSearch();
      enemy.state = 'returning';
      return;
    }
    this.mode = 'search';
    this.travelTo(this.lastKnown, this.moveSpeed(world, 1), dt, world, { stopDistance: enemy.radius });
    this.turnFacing({ x: enemy.x + Math.cos(this.heading), y: enemy.y + Math.sin(this.heading) }, dt);
  }

  stopSearch() {
    this.searchEndsAt = 0;
    this.lastKnown = null;
  }

  returnHome(dt, world) {
    const { enemy } = this;
    this.mode = 'return';
    const remaining = this.travelTo(enemy.home, this.moveSpeed(world, 1), dt, world, { avoidPonds: true });
    this.turnFacing({ x: enemy.x + Math.cos(this.heading), y: enemy.y + Math.sin(this.heading) }, dt);
    return remaining;
  }

  engage(dt, seen, distance, world) {
    const { enemy } = this;
    this.turnFacing(seen, dt);
    if (enemy.foresight.waiting) {
      this.linger(dt, seen, distance, world);
      return;
    }
    if (this.active) {
      if (!this.active.update(dt, seen, distance, world)) return;
      this.active = null;
    }
    if (this.queued && this.runQueued(dt, seen, distance, world)) return;
    if (!enemy.attackStyle && !this.choose(dt, seen, distance, world)) return;
    if (enemy.attackStyle === 'projectile') this.engageProjectile(dt, seen, distance, world);
    else this.engageMelee(dt, seen, distance, world);
  }

  choose(dt, seen, distance, world) {
    const { enemy, profile } = this;
    const choice = enemy.choosePlan ? enemy.choosePlan(distance) : this.selector.pick(distance);
    if (ATTACK_STYLES.has(choice)) {
      enemy.attackStyle = choice;
      this.planStartedAt = enemy.time;
      return true;
    }
    if (choice === 'reposition') this.start('strafe', { duration: profile.reposition.duration }, dt, seen, distance, world);
    else if (Math.random() < profile.advance.flankChance) this.start('flank', profile.flank, dt, seen, distance, world);
    else this.start('advance', profile.advance, dt, seen, distance, world);
    return false;
  }

  runQueued(dt, seen, distance, world) {
    const { enemy } = this;
    const queued = this.queued;
    if (enemy.time < queued.at - CONFIG.loop.timeEpsilon) {
      this.start('hold', { until: queued.at }, dt, seen, distance, world);
      return true;
    }
    this.queued = null;
    enemy.attackStyle = queued.style;
    enemy.attackType = queued.type;
    this.planStartedAt = enemy.time;
    if (!queued.force) return false;
    this.attack(world, true);
    return true;
  }

  afterAttack() {
    const { followUp } = this.profile;
    const { enemy } = this;
    if (!followUp || this.lastAttackStyle !== followUp.after || Math.random() >= followUp.chance) return;
    this.queued = { style: followUp.style, type: enemy.attackType, at: enemy.recoveryEndsAt + followUp.delay, force: false };
  }

  afterFeint() {
    const { enemy } = this;
    const { followChance, followDelay } = this.settings.feint;
    if (Math.random() >= followChance) {
      enemy.planAttack();
      return;
    }
    const { attackStyle: style, attackType: type } = enemy;
    this.resetPlan();
    this.queued = { style, type, at: enemy.time + followDelay, force: true };
  }

  repositionExpired() {
    const limit = this.profile.repositionLimit;
    return limit !== undefined && this.enemy.time - this.planStartedAt >= limit - CONFIG.loop.timeEpsilon;
  }

  backOff(dt, seen, world) {
    const { enemy } = this;
    this.mode = 'reposition';
    const away = Math.atan2(enemy.y - seen.y, enemy.x - seen.x);
    this.steer(away, this.moveSpeed(world, this.settings.retreatSpeed), dt, world, { avoidPonds: true });
  }

  engageProjectile(dt, seen, distance, world) {
    const { enemy, profile } = this;
    const [near, far] = profile.ranges.projectile;
    const { retreat } = profile;
    if (retreat?.before === 'projectile' && distance < retreat.within && !this.used.has('retreat')) {
      const until = Math.max(retreat.until, enemy.attackType === 'normal' ? 0 : enemy.behavior.projectile.minColoredRange);
      this.start('retreat', { until, maxTime: retreat.maxTime }, dt, seen, distance, world);
      return;
    }
    if (!this.repositionExpired()) {
      if (profile.holdsProjectileRange && distance < near) {
        this.backOff(dt, seen, world);
        return;
      }
      if (distance > far || !enemy.hasClearShot(seen, world)) {
        this.approach.step(dt, seen, enemy.radius, world);
        return;
      }
    }
    if (enemy.tooCloseForColoredProjectile(distance)) {
      enemy.attackStyle = 'lunge';
      this.used.add('strafe');
      this.engageMelee(dt, seen, distance, world);
      return;
    }
    this.attack(world);
  }

  engageMelee(dt, seen, distance, world) {
    const { enemy, profile } = this;
    if (!this.repositionExpired() && (distance > profile.ranges[enemy.attackStyle] || !enemy.hasClearShot(seen, world))) {
      this.approach.step(dt, seen, enemy.radius, world);
      return;
    }
    const { strafe } = profile;
    if (strafe?.before === 'lunge' && distance >= strafe.range[0] && distance <= strafe.range[1] && !this.used.has('strafe')) {
      this.start('strafe', { duration: strafe.duration }, dt, seen, distance, world);
      return;
    }
    this.attack(world);
  }

  start(name, options, dt, seen, distance, world) {
    this.used.add(name);
    this.active = this.behaviors[name];
    this.active.enter(options);
    if (this.active.update(dt, seen, distance, world)) this.active = null;
  }

  attack(world, force = false) {
    if (this.heavyDodge.pendingAt !== null) return;
    if (this.feint.roll(force)) this.commit(true);
    else this.enemy.foresight.begin(world, () => this.commit(false));
  }

  commit(feint) {
    this.mode = feint ? 'feint' : 'attack';
    if (!feint) this.lastAttackStyle = this.enemy.attackStyle;
    this.enemy.beginWindup({ feint });
  }

  linger(dt, seen, distance, world) {
    const { enemy, profile } = this;
    const reach = [profile.ranges?.[enemy.attackStyle]].flat().at(-1);
    if (distance > reach) {
      this.approach.step(dt, seen, enemy.radius, world);
      return;
    }
    this.mode = 'reposition';
    const side = Math.atan2(seen.y - enemy.y, seen.x - enemy.x) + (this.steerSide * Math.PI) / 2;
    this.steer(side, this.moveSpeed(world, this.settings.strafeSpeed), dt, world, { avoidPonds: true });
  }

  moveSpeed(world, factor) {
    return this.enemy.tier.moveSpeed * factor * this.enemy.terrainSpeed(world);
  }

  chaseSpeed(world) {
    const wobble = this.profile.speedWobble;
    const factor = wobble ? 1 + wobble.amount * Math.sin((TAU * this.enemy.time) / wobble.period + this.wobblePhase) : 1;
    return this.moveSpeed(world, factor);
  }

  travelTo(target, speed, dt, world, { stopDistance = 0, avoidPonds = false } = {}) {
    const { enemy } = this;
    const remaining = Math.hypot(target.x - enemy.x, target.y - enemy.y) - stopDistance;
    if (remaining <= 0) return remaining + stopDistance;
    const waypoint = enemy.waypointToward(target, world);
    const reach = Math.hypot(waypoint.x - enemy.x, waypoint.y - enemy.y);
    this.steer(Math.atan2(waypoint.y - enemy.y, waypoint.x - enemy.x), speed, dt, world, { avoidPonds, reach, maxStep: remaining });
    return Math.hypot(target.x - enemy.x, target.y - enemy.y);
  }

  steer(angle, speed, dt, world, { avoidPonds = false, reach = Infinity, maxStep = Infinity } = {}) {
    const { enemy } = this;
    const desired = this.feel(angle, Math.min(reach, this.settings.feelers.length), world, avoidPonds);
    const standing = enemy.time - this.movedAt > this.settings.standstillTime;
    this.heading = standing ? desired : EnemyBrain.rotateToward(this.heading, desired, this.profile.turnRate * DEGREES * dt);
    const align = Math.max(0, Math.cos(EnemyBrain.angleDiff(desired, this.heading)));
    const step = Math.min(speed * dt * align, maxStep);
    enemy.x += Math.cos(this.heading) * step;
    enemy.y += Math.sin(this.heading) * step;
    if (step > 0) this.movedAt = enemy.time;
  }

  feel(angle, length, world, avoidPonds) {
    if (this.rayClear(angle, length, world, avoidPonds)) return angle;
    const spread = this.settings.feelers.spreadDegrees * DEGREES;
    for (const side of [this.steerSide, -this.steerSide]) {
      if (this.rayClear(angle + side * spread, length, world, avoidPonds)) {
        this.steerSide = side;
        return angle + side * spread;
      }
    }
    return angle + this.steerSide * (Math.PI / 2);
  }

  rayClear(angle, length, world, avoidPonds) {
    const { enemy } = this;
    const { map } = world;
    const r = enemy.radius;
    const end = { x: enemy.x + Math.cos(angle) * length, y: enemy.y + Math.sin(angle) * length };
    if (end.x < r || end.y < r || end.x > map.width - r || end.y > map.height - r) return false;
    if (world.pathfinding && !world.pathfinding.clearPath(enemy, end, r)) return false;
    if (!avoidPonds || !world.water) return true;
    if (this.nearPond(enemy, world)) return !this.nearPond(end, world);
    const samples = this.settings.feelers.pondSamples;
    for (let i = 1; i <= samples; i++) {
      const t = i / samples;
      if (this.nearPond({ x: enemy.x + (end.x - enemy.x) * t, y: enemy.y + (end.y - enemy.y) * t }, world)) return false;
    }
    return true;
  }

  nearPond(point, world) {
    return world.water.ponds.some((pond) => !pond.flows && pond.contains(point, this.enemy.radius));
  }

  keepSpacing(world) {
    const { enemy } = this;
    for (const other of world.enemies) {
      if (other === enemy || !other.alive || other.swims) continue;
      const dx = enemy.x - other.x;
      const dy = enemy.y - other.y;
      const minimum = enemy.radius + other.radius + this.settings.spacing;
      if (dx >= minimum || dy >= minimum || -dx >= minimum || -dy >= minimum) continue;
      const distance = Math.hypot(dx, dy);
      if (distance >= minimum || distance === 0) continue;
      const share = other.brain && other.state === 'chasing' ? 0.5 : 1;
      const push = (minimum - distance) * share;
      enemy.x += (dx / distance) * push;
      enemy.y += (dy / distance) * push;
    }
  }

  turnFacing(point, dt) {
    const { enemy } = this;
    const target = Math.atan2(point.y - enemy.y, point.x - enemy.x);
    enemy.angle = EnemyBrain.rotateToward(enemy.angle, target, this.profile.turnRate * DEGREES * dt);
  }

  aimPoint(player) {
    const lead = this.profile.aimLead;
    if (!lead) return player;
    const velocity = this.playerVelocity();
    const time = this.timeToImpact(player);
    return { x: player.x + velocity.x * time * lead, y: player.y + velocity.y * time * lead };
  }

  timeToImpact(player) {
    const { enemy } = this;
    const untilHit = Math.max(0, enemy.hitAt - enemy.time);
    if (enemy.attackStyle !== 'projectile') return untilHit;
    const gap = Math.hypot(player.x - enemy.x, player.y - enemy.y) - enemy.radius - enemy.attackSettings().radius - player.radius;
    return untilHit + Math.max(0, gap) / enemy.projectileSpeed();
  }

  markAimLock(player) {
    const { enemy } = this;
    if (enemy.attackStyle === 'lunge' && enemy.lungeEnd) {
      this.lockMarker = { x: enemy.lungeEnd.x, y: enemy.lungeEnd.y, at: enemy.time };
      return;
    }
    const reach = Math.hypot(player.x - enemy.x, player.y - enemy.y);
    this.lockMarker = { x: enemy.x + Math.cos(enemy.angle) * reach, y: enemy.y + Math.sin(enemy.angle) * reach, at: enemy.time };
  }

  aimLockTime() {
    const { enemy } = this;
    return enemy.windupStartedAt + (enemy.hitAt - enemy.windupStartedAt) * this.settings.aimLockFraction;
  }
}
