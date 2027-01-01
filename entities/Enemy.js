import { StunIndicator } from '../effects/StunIndicator.js';
import { CONFIG } from '../data/config.js';
import { ATTACK_SUFFIX, TIER_PITCH, WINDUP_SOUNDS } from '../data/sounds.js';
import { HealAura } from '../effects/HealAura.js';
import { ENEMY_BEHAVIOR, ENEMY_PROFILES } from '../data/enemies.js';
import { EnemyBrain } from '../ai/EnemyBrain.js';
import { Foresight } from '../ai/Foresight.js';
import { AiDebugView } from '../ai/AiDebugView.js';
import { CombatSystem } from '../systems/CombatSystem.js';
import { Projectile } from './Projectile.js';
import { WoundSystem } from '../systems/WoundSystem.js';
import { Surge } from './Surge.js';
import { LungeRush } from './LungeRush.js';
import { SurgeRing } from '../ui/SurgeRing.js';
import { EnemyExpression } from '../ai/EnemyExpression.js';
import { COMBAT_FACES } from '../data/expressions.js';
import { FaceRenderer } from '../render/FaceRenderer.js';
import { MoodRenderer } from '../render/MoodRenderer.js';
import { CueRing } from '../ui/CueRing.js';
import { AlertMark } from '../ui/AlertMark.js';
import { WindupAnimator } from '../animation/WindupAnimator.js';
import { AttackPreview } from '../effects/AttackPreview.js';
import { OutlinedText } from '../ui/OutlinedText.js';

const SIDE_HITS = ['beast', 'burst'];
const UNAWARE = ['idle', 'returning'];
const COMMITTED = ['windup', 'busy'];
const WARNED = ['red', 'gold'];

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
    this.weakestHit = tier.weakestHit;
    this.showsHpBar = true;
    this.alive = true;

    this.time = 0;
    this.timeScale = 1;
    this.state = 'idle';
    this.alertStartedAt = 0;
    this.alertEndsAt = 0;
    this.angle = Math.random() * Math.PI * 2;
    this.windupStartedAt = 0;
    this.feintCancelAt = null;
    this.surge = null;
    this.surgesBroken = 0;
    this.cutLine = null;
    this.fellApart = false;
    this.split = null;
    this.hitsLanded = 0;
    this.brain = this.createBrain();
    this.foresight = new Foresight(this);
    this.provoked = false;
    this.cowering = false;
    this.cowersSince = 0;
    this.panic = null;
    this.wound = null;
    this.hunts = false;
    this.aimedAt = null;
    this.fooledBy = null;
    this.holder = null;
    this.planAttack();
    this.hitAt = 0;
    this.rush = null;
    this.lungeStart = null;
    this.lungeEnd = null;
    this.recoveryEndsAt = 0;
    this.staggerEndsAt = 0;
    this.staggerDuration = 0;
    this.staggerColor = CONFIG.combat.stun.colors.enemy;
    this.slashShownUntil = -Infinity;
    this.lastSlash = null;
    this.hitFlashUntil = -Infinity;
    this.recoilHit = null;
    this.invincibleUntil = -Infinity;
    this.dormantUntil = -Infinity;
    this.slow = { amount: 0, until: -Infinity };
    this.vulnerable = { bonus: 0, until: -Infinity };
    this.knockback = null;
    this.called = false;
    this.pursuit = null;
    this.squash = null;
    this.regenGlow = 0;
    this.regenerating = false;
    this.healAura = new HealAura();
    this.path = null;
    this.pathGoal = null;
    this.repathAt = -Infinity;
    this.animator = new WindupAnimator();
    this.camp = null;
    this.activity = null;
    this.meal = null;
    this.strayed = false;
    this.expression = new EnemyExpression(this);
  }

  get ownMultipliers() {
    return this.tier.multipliers;
  }

  get comesApart() {
    return CONFIG.deathEffects.tiers[this.tierId] !== 'explosion';
  }

  createBrain() {
    const profile = ENEMY_PROFILES[this.tierId];
    return profile ? new EnemyBrain(this, profile) : null;
  }

  get immune() {
    return false;
  }

  get controlShare() {
    return 1;
  }

  get fearless() {
    return false;
  }

  get foolable() {
    return !this.hunts && this.attackType !== 'blue' && !UNAWARE.includes(this.state);
  }

  quarry(world) {
    return this.aimedAt ?? this.pickQuarry(world);
  }

  pickQuarry(world) {
    return (this.foolable && world.player.decoyFor?.(this)) || world.player;
  }

  markQuarry(world) {
    this.aimedAt = COMMITTED.includes(this.state) ? this.quarry(world) : null;
  }

  sense(quarry, player) {
    const clone = quarry === player ? null : quarry;
    if (clone === this.fooledBy) this.brain?.sense(quarry);
    else this.brain?.refocus(quarry);
    this.fooledBy = clone;
  }

  get hitShare() {
    return 1;
  }

  get surgeSettings() {
    return CONFIG.combat.blue;
  }

  createSurge() {
    return new Surge(this, this.surgeSettings);
  }

  applySlow(amount, duration) {
    this.slow = { amount: amount * this.controlShare, until: this.time + duration };
  }

  applyVulnerable(bonus, duration) {
    this.vulnerable = { bonus: bonus * this.controlShare, until: this.time + duration };
  }

  get vulnerableBonus() {
    return this.time < this.vulnerable.until ? this.vulnerable.bonus : 0;
  }

  terrainSpeed(world) {
    const slowed = this.time < this.slow.until ? 1 - this.slow.amount : 1;
    return world.water.speedMultiplier(this) * slowed;
  }

  get isAsleep() {
    return this.state === 'idle' && this.activity?.asleep === true;
  }

  get isOffGuard() {
    return this.isAsleep || (this.state === 'idle' && this.meal !== null);
  }

  stat(key) {
    if (key === 'damage') return this.damageValue;
    if (key === 'defense') return this.tier.defense;
    return 0;
  }

  startSquash(angle, settings) {
    this.squash = { at: this.time, angle, ...settings };
  }

  squashScale() {
    const squash = this.squash;
    if (!squash) return null;
    const elapsed = this.time - squash.at;
    if (elapsed >= squash.hold + squash.release) {
      this.squash = null;
      return null;
    }
    let amount = 1;
    if (elapsed > squash.hold) {
      const progress = (elapsed - squash.hold) / squash.release;
      const overshoot = CONFIG.easing.backOvershoot;
      amount = 1 - (1 + (overshoot + 1) * (progress - 1) ** 3 + overshoot * (progress - 1) ** 2);
    }
    return { angle: squash.angle, along: 1 + (squash.along - 1) * amount, across: 1 + (squash.across - 1) * amount };
  }

  isInvincible(clock) {
    return clock < this.invincibleUntil - CONFIG.loop.timeEpsilon;
  }

  takeDamage(amount, clock) {
    this.hp -= amount;
    this.hitFlashUntil = clock + CONFIG.combat.hitFlashDuration;
    if (this.hp <= 0) this.alive = false;
    this.expression.react(COMBAT_FACES.hurt, CONFIG.enemyView.face.hurtTime);
    if (['idle', 'returning', 'alerted'].includes(this.state)) this.state = 'chasing';
  }

  voice(name, world) {
    world.sound(name, { at: this, pitch: TIER_PITCH[this.tierId] });
  }

  attackVoice(name, world) {
    this.voice(`${name}${ATTACK_SUFFIX[this.attackType]}`, world);
  }

  windupVoice(world) {
    this.voice(WINDUP_SOUNDS[this.attackStyle], world);
  }

  lungeVoice(world) {
    this.voice('enemyLunge', world);
  }

  landHit(world) {
    this.hitsLanded++;
    this.impactVoice(world);
  }

  impactVoice() {}

  startAlert(target, world) {
    const duration = this.behavior.alertDuration ?? 0;
    this.state = duration > 0 ? 'alerted' : 'chasing';
    if (duration <= 0) return;
    this.faceToward(target);
    this.alertStartedAt = this.time;
    this.alertEndsAt = this.time + duration;
    this.startSquash(this.angle, CONFIG.alertMark.startle);
    this.voice('enemyAlert', world);
  }

  get groundLight() {
    return this.alive ? this.tier.light : null;
  }

  get viewMargin() {
    const { calm, margin } = CONFIG.enemyView.offScreen;
    return calm.includes(this.state) && this.time >= this.slashShownUntil ? this.radius + margin : Infinity;
  }

  get outsider() {
    return true;
  }

  get outlineColor() {
    return this.tier.outline ?? CONFIG.enemyView.outlineColor;
  }

  isFlashing() {
    return this.state === 'windup'
      && !this.rush?.spent
      && this.attackType !== 'normal'
      && this.attackType !== 'blue'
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

  get held() {
    return this.holder !== null;
  }

  pin(holder, clock, world) {
    if (this.state === 'windup' && this.surge) this.breakSurge(clock, world);
    else if (COMMITTED.includes(this.state)) this.cancelAttack();
    this.foresight.drop();
    this.brain?.heavyDodge.cancel();
    this.knockback = null;
    this.cowering = false;
    this.holder = holder;
  }

  unpin(holder) {
    if (this.holder === holder) this.holder = null;
  }

  tick(dt, clock, world) {
    if (this.held) this.endure(dt, clock, world);
    else this.update(dt, clock, world);
  }

  endure(dt, clock, world) {
    if (!this.alive || clock < this.dormantUntil - CONFIG.loop.timeEpsilon) return;
    this.timeScale = world.timeScale(clock);
    const step = dt * this.timeScale;
    this.time += step;
    const { timeEpsilon } = CONFIG.loop;
    const stunOver = this.state === 'staggered' && this.time >= this.staggerEndsAt - timeEpsilon;
    const alertOver = this.state === 'alerted' && this.time >= this.alertEndsAt - timeEpsilon;
    if (stunOver || alertOver) this.state = 'chasing';
    this.regenerating = false;
    this.regenGlow = Math.max(0, this.regenGlow - step / CONFIG.regenGlow.fadeTime);
    this.healAura.update(step, this.regenGlow);
    this.animator.track(this, world.map);
    this.expression.update(world.player);
  }

  update(dt, clock, world) {
    if (!this.alive) return;
    if (clock < this.dormantUntil - CONFIG.loop.timeEpsilon) return;
    this.timeScale = world.timeScale(clock);
    this.time += dt * this.timeScale;
    dt *= this.timeScale;
    this.updateKnockback(world);
    this.regenerating = false;
    const { player } = world;
    this.markQuarry(world);
    const quarry = this.quarry(world);
    this.sense(quarry, player);
    const seen = this.brain ? this.brain.perceived() : quarry;
    const distance = Math.hypot(seen.x - this.x, seen.y - this.y);
    const detects = seen.alive && !player.hidesFrom(this) && distance <= this.tier.detectionRange * (this.state === 'idle' ? (this.activity?.awareness ?? 1) * (player.title?.noticeScale() ?? 1) : 1);

    this.foresight.update(world);
    const terror = this.terrorOf(player, detects, world);
    if (terror) terror.cower(this, dt, world);
    else this.cowering = false;
    if (!terror && !this.brain?.heavyDodge.update(dt, clock, world)) {
      switch (this.state) {
        case 'idle':
          if (detects) this.startAlert(seen, world);
          else {
            this.regenerate(dt);
            if (this.meal) this.meal.update(dt, this, world);
            else this.activity?.update(dt, this, world);
          }
          break;
        case 'returning':
          this.regenerate(dt);
          if (detects) {
            this.startAlert(seen, world);
          } else if (this.returnHome(dt, world) <= this.behavior.homeTolerance) {
            this.state = 'idle';
            this.provoked = false;
            this.strayed = false;
          }
          break;
        case 'alerted':
          this.faceToward(seen);
          if (this.time >= this.alertEndsAt - CONFIG.loop.timeEpsilon) this.state = 'chasing';
          break;
        case 'chasing':
          if (this.startAction(world)) break;
          if (this.brain) this.brain.update(dt, world);
          else this.updateChase(dt * this.terrainSpeed(world), quarry, distance, world);
          break;
        case 'busy':
          this.updateAction(dt, world);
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
    if (this.healAura.update(dt, this.regenGlow) && world.isOnScreen?.(this)) world.sound('healSparkleEnemy', { at: this });
    world.lair?.fear.keepOut(this);
    world.map.resolveCircle(this);
    this.markQuarry(world);
    this.animator.track(this, world.map);
    this.expression.update(player);
  }

  terrorOf(player, detects, { lair }) {
    if (lair?.fear.holds(this, player, detects)) return lair.fear;
    return detects && player.dread?.holds(this) ? player.dread : null;
  }

  hasClearShot(player, world) {
    return world.pathfinding?.clearPath(this, player, CONFIG.pathfinding.attackClearance) ?? true;
  }

  returnHome(dt, world) {
    if (this.brain) return this.brain.returnHome(dt, world);
    return this.navigateTo(this.home, this.tier.moveSpeed * this.terrainSpeed(world) * dt, 0, world);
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
      this.repathAt = this.time + settings.repathInterval + Math.random() * settings.repathJitter;
    }
    while (this.path?.length && Math.hypot(this.path[0].x - this.x, this.path[0].y - this.y) <= settings.waypointTolerance) this.path.shift();
    return this.path?.length ? this.path[0] : target;
  }

  regenerate(dt) {
    if (WoundSystem.stopsHealing(this)) return;
    if (this.hp < this.maxHp) this.regenerating = true;
    this.hp = Math.min(this.maxHp, this.hp + this.maxHp * this.behavior.returnHealPerSecond * dt);
  }

  get leash() {
    return this.pursuit ?? this.tier.detectionRange * this.behavior.leashMultiplier;
  }

  updateChase(dt, player, distance, world) {
    if (!player.alive || distance > this.leash) {
      this.state = 'returning';
      return;
    }
    this.faceToward(player);
    if (this.tooCloseForColoredProjectile(distance)) this.attackStyle = 'lunge';
    if (distance <= this.attackSettings().triggerRange && this.hasClearShot(player, world)) {
      if (!this.foresight.waiting) this.foresight.begin(world, () => this.beginWindup());
      return;
    }
    this.navigateTo(player, this.tier.moveSpeed * dt, this.radius + player.radius, world);
  }

  beginWindup({ feint = false } = {}) {
    const variation = this.attackType === 'normal' ? 0 : this.brain?.profile.neutralVariation ?? 0;
    const surging = this.attackType === 'blue';
    const windup = surging ? this.surgeSettings.windup + this.surgeSettings.still : this.windupTime() + (Math.random() * 2 - 1) * variation;
    this.surge = surging ? this.createSurge() : null;
    this.state = 'windup';
    this.windupStartedAt = this.time;
    this.aimLocked = false;
    this.hitAt = this.time + windup;
    this.feintCancelAt = feint ? this.brain.feint.cancelTime(this, windup) : null;
    this.cuePlayed = false;
    this.windupHeard = false;
    this.lungeStart = null;
    this.lungeEnd = null;
    this.rush = this.rushSettings ? new LungeRush(this, this.rushSettings) : null;
  }

  get rushSettings() {
    return this.attackStyle === 'lunge' && this.attackType === 'red' ? this.attackSettings().rush : undefined;
  }

  get rushProbe() {
    return 0;
  }

  get passing() {
    return this.state === 'windup' && this.rush?.spent === true;
  }

  windupTime() {
    return this.tier.windups[this.attackType];
  }

  get omen() {
    return this.attackType;
  }

  forceAttack(world, type, style) {
    if (this.foresight.waiting || !['idle', 'returning', 'alerted', 'chasing'].includes(this.state)) return false;
    this.attackType = type;
    this.attackStyle = style;
    this.faceToward(this.quarry(world));
    this.foresight.begin(world, () => this.beginWindup());
    return true;
  }

  tooCloseForColoredProjectile(distance) {
    return this.attackStyle === 'projectile'
      && this.attackType !== 'normal'
      && distance < this.behavior.projectile.minColoredRange;
  }

  planAttack() {
    this.foresight?.drop();
    this.attackStyle = this.brain ? null : this.chooseStyle();
    this.attackType = this.chooseType();
    this.brain?.resetPlan();
  }

  attackSettings() {
    return this.behavior[this.attackStyle];
  }

  chooseStyle() {
    const styles = this.tier.attackStyles;
    return styles[Math.floor(Math.random() * styles.length)];
  }

  chooseType() {
    const entries = Object.entries(this.tier.attackTypeWeights);
    const total = entries.reduce((sum, [, weight]) => sum + weight, 0);
    let roll = Math.random() * total;
    for (const [type, weight] of entries) {
      roll -= weight;
      if (roll < 0) return type;
    }
    return entries[entries.length - 1][0];
  }

  get keepsAim() {
    return WARNED.includes(this.attackType) && this.attackStyle !== 'projectile';
  }

  aimLockTime() {
    const warned = this.hitAt - CONFIG.combat.flashDuration;
    if (this.brain) return this.keepsAim ? Math.min(warned, this.brain.aimLockTime()) : this.brain.aimLockTime();
    return this.attackType === 'normal' ? this.hitAt - this.behavior.aimLockBeforeHit : warned;
  }

  updateWindup(clock, world, dt) {
    if (!this.windupHeard) {
      this.windupHeard = true;
      this.windupVoice(world);
    }
    if (this.feintCancelAt !== null && this.time >= this.feintCancelAt - CONFIG.loop.timeEpsilon) {
      this.cancelFeint();
      this.voice('enemyFeint', world);
      return;
    }
    if (!this.cuePlayed && this.isFlashing()) {
      this.cuePlayed = true;
      world.sound(`${this.attackType}Cue`, { at: this });
      world.onCueStart?.(this);
    }
    if (this.time < this.aimLockTime() - CONFIG.loop.timeEpsilon) this.trackTarget(this.quarry(world), dt, world);
    else if (!this.aimLocked) {
      this.aimLocked = true;
      this.brain?.markAimLock(this.quarry(world));
    }
    if (this.attackStyle === 'lunge' && this.feintCancelAt === null && this.time >= this.lungeTravelStart() - CONFIG.loop.timeEpsilon) this.advanceLunge(world, clock);
    if (this.rush || this.state !== 'windup') return;
    if (this.time < this.hitAt - CONFIG.loop.timeEpsilon) return;

    this.strike(clock, world);
    if (this.state === 'windup') this.startRecovery();
  }

  struck(attackType, clock, world, countsAs) {
    if (this.state === 'windup' && this.surge && !SIDE_HITS.includes(attackType)) this.strikeSurge(attackType, clock, world, countsAs);
  }

  strikeSurge(attackType, clock, world, countsAs) {
    if (this.surge.strike(attackType, countsAs)) this.breakSurge(clock, world);
  }

  breakSurge(clock, world) {
    const { stun, shatter, ring } = this.surge.settings;
    const color = CONFIG.theme.telegraph.blue;
    this.surge = null;
    this.surgesBroken++;
    world.sound('blueBreak', { at: this });
    world.effects.sparks(this.x, this.y, ring.light, shatter.sparks);
    world.effects.ring(this.x, this.y, color, shatter.ring);
    world.camera.shake(shatter.shake);
    this.startStun(stun, 'blue');
    this.planAttack();
    this.onSurgeBroken(clock, world);
  }

  onSurgeBroken() {}

  onSurgeHit() {}

  surgeVoice(world) {
    world.sound('blueBlast', { at: this });
  }

  releaseSurge(clock, world) {
    const { blast } = CONFIG.combat.blue;
    const { player } = world;
    this.surge = null;
    this.surgeVoice(world);
    world.effects.ring(this.x, this.y, CONFIG.theme.telegraph.blue, blast.ring);
    world.camera.shake(blast.shake);
    if (!player.alive) return;
    const { outcome } = CombatSystem.resolveHit(this, player, { attackType: 'blue', clock, world, multiplier: this.hitShare });
    if (outcome === 'immune') return;
    player.drainDashes(clock);
    if (outcome === 'hit' && player.alive) this.onSurgeHit(clock, world);
  }

  strike(clock, world) {
    if (this.attackStyle === 'surge') this.releaseSurge(clock, world);
    if (this.attackStyle === 'lunge') this.lunge(clock, world);
    if (this.attackStyle === 'projectile') {
      this.attackVoice('enemyShot', world);
      this.fireProjectile(world);
    }
    if (this.attackStyle === 'slash') this.slash(clock, world);
  }

  startAction() {
    return false;
  }

  updateAction() {}

  onDefeated() {}

  get intangible() {
    return false;
  }

  trackTarget(player, dt, world) {
    const point = this.brain ? this.brain.aimPoint(player) : player;
    if (this.brain) this.brain.turnFacing(point, dt);
    else this.faceToward(point);
    if (this.attackStyle !== 'lunge') return;
    const distance = Math.hypot(point.x - this.x, point.y - this.y);
    if (this.rush) {
      this.lungeEnd = this.rush.aim(distance - this.radius - (player.radius ?? 0), world);
      return;
    }
    const travel = Math.min(Math.max(distance - this.radius, 0), this.attackSettings().maxDistance);
    this.lungeEnd = {
      x: this.x + Math.cos(this.angle) * travel,
      y: this.y + Math.sin(this.angle) * travel,
    };
  }

  lungeTravelStart() {
    return this.rush ? this.rush.startsAt : this.hitAt - this.attackSettings().travelDuration;
  }

  advanceLunge(world, clock) {
    if (this.rush) {
      this.rush.advance(world, clock);
      return;
    }
    if (!this.lungeStart) {
      this.lungeStart = { x: this.x, y: this.y };
      this.lungeVoice(world);
      const scale = world.water.lungeMultiplier(this);
      this.lungeEnd = { x: this.x + (this.lungeEnd.x - this.x) * scale, y: this.y + (this.lungeEnd.y - this.y) * scale };
    }
    const progress = Math.min(1, (this.time - this.lungeTravelStart()) / this.attackSettings().travelDuration);
    this.x = this.lungeStart.x + (this.lungeEnd.x - this.lungeStart.x) * progress;
    this.y = this.lungeStart.y + (this.lungeEnd.y - this.lungeStart.y) * progress;
  }

  lunge(clock, world) {
    const { player } = world;
    if (player.alive && CombatSystem.circlesOverlap(this, player)) {
      const direction = { x: Math.cos(this.angle), y: Math.sin(this.angle) };
      CombatSystem.resolveHit(this, player, { attackType: this.attackType, clock, world, direction });
      return;
    }
    CombatSystem.resolveMiss(this.attackType, player, { clock, world, reaches: (spot) => CombatSystem.circlesOverlap(this, spot) });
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
    const { player } = world;
    const settings = this.attackSettings();
    const { radius, arcDegrees, visualDuration } = settings;
    this.lastSlash = { settings, angle: this.angle, attackType: this.attackType };
    this.slashShownUntil = this.time + visualDuration;
    this.attackVoice('enemySlash', world);
    const reaches = (spot) => CombatSystem.circleInArc(this, this.angle, radius, arcDegrees, spot);
    if (player.alive && reaches(player)) {
      CombatSystem.resolveHit(this, player, { attackType: this.attackType, clock, world, multiplier: this.hitShare });
      return;
    }
    CombatSystem.resolveMiss(this.attackType, player, { clock, world, reaches });
  }

  applyStagger(clock, duration, { type = null } = {}) {
    this.startStun(duration, type);
    this.planAttack();
  }

  applyKnockback(direction, settings) {
    if (this.held) return;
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
    this.surge = null;
    this.brain?.heavyDodge.cancel();
    this.state = 'staggered';
    this.staggerEndsAt = this.time + duration;
    this.staggerDuration = duration;
    this.staggerColor = colors[type] ?? colors.enemy;
  }

  applyParryStagger(duration = CONFIG.combat.parryEnemyStagger) {
    this.startStun(duration);
    this.planAttack();
  }

  startRecovery() {
    this.state = 'recovery';
    this.recoveryEndsAt = this.time + (this.brain?.advance() ?? this.tier.recovery);
    this.planAttack();
    this.brain?.afterAttack();
  }

  cancelAttack() {
    this.feintCancelAt = null;
    this.surge = null;
    this.rush = null;
    this.lungeStart = null;
    this.state = 'chasing';
    this.planAttack();
  }

  cancelFeint() {
    this.state = 'recovery';
    this.feintCancelAt = null;
    this.recoveryEndsAt = this.time + this.brain.feint.recovery();
    this.brain.afterFeint();
    this.expression.react(COMBAT_FACES.feint, CONFIG.enemyView.face.smugTime);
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

  recoil(direction, clock) {
    if (CONFIG.combat.hitRecoil.excludeTiers.includes(this.tierId)) return;
    this.recoilHit = { direction, at: clock };
  }

  calm() {
    this.hitFlashUntil = -Infinity;
    this.recoilHit = null;
  }

  trembleOffset() {
    if (!this.cowering) return null;
    const { rate, size } = CONFIG.enemyView.tremble;
    const age = this.time - this.cowersSince;
    return { x: Math.sin(age * rate) * size, y: Math.cos(age * rate * 1.37) * size * 0.5 };
  }

  recoilOffset(clock) {
    if (!this.recoilHit) return null;
    const { distance, peakShare } = CONFIG.combat.hitRecoil;
    const progress = (clock - this.recoilHit.at) / CONFIG.combat.hitFlashDuration;
    if (progress < 0 || progress >= 1) {
      this.recoilHit = null;
      return null;
    }
    const amount = progress < peakShare
      ? 1 - (1 - progress / peakShare) ** 2
      : 0.5 + 0.5 * Math.cos(Math.PI * (progress - peakShare) / (1 - peakShare));
    const { direction } = this.recoilHit;
    return { x: direction.x * distance * amount, y: direction.y * distance * amount };
  }

  bodyColor(clock) {
    if (clock < this.hitFlashUntil) return CONFIG.theme.hitFlash;
    return this.tier.color;
  }

  render(ctx, clock) {
    if (this.isFlashing()) this.renderTelegraphArea(ctx);
    this.renderSlashSweep(ctx);
    this.renderSlash(ctx);

    const pose = this.animator.current(this);
    const body = pose ? this.animator.place(this, pose) : { x: this.x, y: this.y };
    AttackPreview.render(ctx, this, pose, body);
    const mood = this.state === 'idle' && !this.cowering ? this.activity?.pose() : null;
    const squash = this.squashScale();
    const recoil = this.recoilOffset(clock);
    const tremble = this.trembleOffset();
    ctx.save();
    if (recoil) ctx.translate(recoil.x, recoil.y);
    if (tremble) ctx.translate(tremble.x, tremble.y);
    if (mood) {
      ctx.translate(body.x + mood.x, body.y + mood.y);
      ctx.rotate(mood.turn);
      ctx.scale(mood.width, mood.height);
      ctx.translate(-body.x, -body.y);
    }
    if (squash) {
      ctx.translate(body.x, body.y);
      ctx.rotate(squash.angle);
      ctx.scale(squash.along, squash.across);
      ctx.rotate(-squash.angle);
      ctx.translate(-body.x, -body.y);
    }
    const paint = () => this.paintBody(ctx, pose, body, clock);
    if (this.split) this.split.paintBody(ctx, body, this.radius, paint);
    else paint();
    ctx.restore();

    if (mood) MoodRenderer.render(ctx, this, mood);
    else this.renderFace(ctx, clock, { x: body.x + (recoil?.x ?? 0), y: body.y + (recoil?.y ?? 0) });
    this.healAura.render(ctx, this.x, this.y, this.radius, this.regenGlow);
    if (this.state === 'staggered') this.renderStagger(ctx);
    if (this.state === 'alerted') AlertMark.render(ctx, this.x, this.y, this.radius, this.angle, this.time - this.alertStartedAt, this.alertEndsAt - this.alertStartedAt);
    if (this.isFlashing() && !this.rush?.past) {
      CueRing.render(ctx, this.x, this.y, this.radius, CONFIG.theme.telegraph[this.attackType], this.cueRemaining());
    }

    if (this.surge && this.state === 'windup') SurgeRing.render(ctx, this);
    this.renderStatus(ctx);
    this.brain?.heavyDodge.renderText(ctx);
    if (CONFIG.aiDebug && this.brain) AiDebugView.render(ctx, this);
  }

  renderOver() {}

  labelSpot() {
    return { x: this.x, y: this.y - this.radius - CONFIG.enemyView.label.offset };
  }

  renderStatus(ctx) {
    const { theme } = CONFIG;
    const { label, hpBar } = CONFIG.enemyView;
    const spot = this.labelSpot();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    OutlinedText.render(ctx, `Lv ${this.level}`, spot.x, spot.y, label.size);

    if (this.showsHpBar && this.hp < this.maxHp) {
      const barWidth = this.radius * 2;
      const barY = this.y + this.radius + hpBar.offset;
      ctx.fillStyle = theme.healthBarBack;
      ctx.fillRect(this.x - barWidth / 2, barY, barWidth, hpBar.height);
      ctx.fillStyle = theme.enemyHealthBar;
      ctx.fillRect(this.x - barWidth / 2, barY, barWidth * Math.max(0, this.hp / this.maxHp), hpBar.height);
    }
  }

  paintBody(ctx, pose, body, clock) {
    ctx.fillStyle = this.bodyColor(clock);
    ctx.strokeStyle = pose?.outline ? pose.outlineColor : this.outlineColor;
    ctx.lineWidth = pose?.outline ?? CONFIG.enemyView.outlineWidth;
    ctx.beginPath();
    this.animator.vertices(this, pose, body).forEach((point, i) => {
      if (i === 0) ctx.moveTo(point.x, point.y);
      else ctx.lineTo(point.x, point.y);
    });
    ctx.closePath();
    ctx.fill();
    if (pose?.outlineFade !== undefined) {
      ctx.strokeStyle = this.outlineColor;
      ctx.lineWidth = CONFIG.enemyView.outlineWidth;
      ctx.stroke();
      ctx.globalAlpha = pose.outlineFade;
      ctx.strokeStyle = pose.outlineColor;
      ctx.lineWidth = pose.outline;
    }
    if (pose?.telegraphOutline) this.strokeDarkOutline(ctx, ctx.lineWidth);
    ctx.stroke();
  }

  renderFace(ctx, clock, body) {
    const { expression, radius } = this;
    const { combatScale, gaze } = CONFIG.enemyView.face;
    FaceRenderer.render(ctx, expression.id, body.x, body.y, radius * combatScale, {
      time: this.time,
      age: expression.age,
      gaze: { x: Math.cos(this.angle) * radius * gaze, y: Math.sin(this.angle) * radius * gaze },
      intensity: expression.intensity(),
      look: this.tier.face,
      tint: CONFIG.theme.telegraph[this.attackType],
      flash: clock < this.hitFlashUntil,
    });
  }

  strokeDarkOutline(ctx, width) {
    const outline = CONFIG.theme.telegraphOutline;
    const color = ctx.strokeStyle;
    ctx.strokeStyle = outline.color;
    ctx.lineWidth = width + outline.width * 2;
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
  }

  renderStagger(ctx) {
    if (CONFIG.combat.stunIndicatorOnEnemies && this.staggerDuration > 0) {
      const { stun } = CONFIG.combat;
      const remaining = Math.max(0, this.staggerEndsAt - this.time);
      const elapsed = this.staggerDuration - remaining;
      StunIndicator.renderStars(ctx, this.x, this.y, this.radius, stun.stars.count.enemy, this.staggerColor, elapsed, this.staggerDuration);
      const centerY = this.y + this.radius + stun.enemyBar.offset + stun.enemyBar.height / 2;
      StunIndicator.renderBar(ctx, this.x, centerY, stun.enemyBar, remaining / this.staggerDuration, this.staggerColor, remaining);
      return;
    }
    const { staggerRing } = CONFIG.enemyView;
    ctx.save();
    ctx.strokeStyle = CONFIG.theme.stagger;
    ctx.lineWidth = staggerRing.width;
    ctx.setLineDash(staggerRing.dash);
    ctx.lineDashOffset = -this.time * staggerRing.speed;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius + staggerRing.offset, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  renderTelegraphArea(ctx) {
    const color = CONFIG.theme.telegraph[this.attackType];
    const { lineWidth, fillOpacity, lineOpacity } = CONFIG.enemyView.telegraphArea;
    ctx.save();
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.beginPath();
    if (this.attackStyle === 'lunge') {
      const length = Math.hypot(this.lungeEnd.x - this.x, this.lungeEnd.y - this.y);
      ctx.translate(this.x, this.y);
      ctx.rotate(this.angle);
      ctx.roundRect(-this.radius, -this.radius, length + this.radius * 2, this.radius * 2, this.radius);
    } else {
      const { radius, arcDegrees } = this.attackSettings();
      const halfArc = (arcDegrees * Math.PI) / 360;
      ctx.moveTo(this.x, this.y);
      ctx.arc(this.x, this.y, radius, this.angle - halfArc, this.angle + halfArc);
      ctx.closePath();
    }
    ctx.globalAlpha = fillOpacity;
    ctx.fill();
    ctx.globalAlpha = lineOpacity;
    this.strokeDarkOutline(ctx, ctx.lineWidth);
    ctx.stroke();
    ctx.restore();
  }

  slashColor(attackType) {
    return CONFIG.theme.telegraph[attackType] ?? CONFIG.theme.slashEffect;
  }

  renderSlashSweep(ctx) {
    if (this.state !== 'windup' || this.attackStyle !== 'slash') return;
    const { radius, arcDegrees, sweepDuration } = this.attackSettings();
    const progress = (this.time - (this.hitAt - sweepDuration)) / sweepDuration;
    if (progress <= 0) return;
    const halfArc = (arcDegrees * Math.PI) / 360;
    const start = this.angle - halfArc;
    ctx.save();
    ctx.globalAlpha = CONFIG.enemyView.slashOpacity;
    ctx.fillStyle = this.slashColor(this.attackType);
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);
    ctx.arc(this.x, this.y, radius, start, start + halfArc * 2 * Math.min(1, progress));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  renderSlash(ctx) {
    if (!this.lastSlash || this.time >= this.slashShownUntil) return;
    const { settings, angle, attackType } = this.lastSlash;
    const { radius, arcDegrees, visualDuration } = settings;
    const halfArc = (arcDegrees * Math.PI) / 360;
    ctx.save();
    ctx.globalAlpha = CONFIG.enemyView.slashOpacity * ((this.slashShownUntil - this.time) / visualDuration);
    ctx.fillStyle = this.slashColor(attackType);
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);
    ctx.arc(this.x, this.y, radius, angle - halfArc, angle + halfArc);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}
