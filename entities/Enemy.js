import { CONFIG } from '../data/config.js';
import { ENEMY_BEHAVIOR } from '../data/enemies.js';
import { CombatSystem } from '../systems/CombatSystem.js';
import { Projectile } from './Projectile.js';
import { CueRing } from '../ui/CueRing.js';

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
    this.maxHp = tier.hp.base + tier.hp.perLevel * (level - 1);
    this.hp = this.maxHp;
    this.damageValue = tier.damage.base + tier.damage.perLevel * (level - 1);
    this.exp = tier.exp;
    this.alive = true;

    this.time = 0;
    this.timeScale = 1;
    this.state = 'idle';
    this.angle = Math.random() * Math.PI * 2;
    this.planAttack();
    this.hitAt = 0;
    this.lungeStart = null;
    this.lungeEnd = null;
    this.recoveryEndsAt = 0;
    this.staggerEndsAt = 0;
    this.slashShownUntil = -Infinity;
    this.lastSlash = null;
    this.hitFlashUntil = -Infinity;
    this.dormantUntil = -Infinity;
  }

  stat(key) {
    if (key === 'damage') return this.damageValue;
    if (key === 'defense') return this.tier.defense;
    return 0;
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
    return Math.max(0, (this.hitAt - this.time) / this.timeScale);
  }

  update(dt, clock, world) {
    if (clock < this.dormantUntil - CONFIG.loop.timeEpsilon) return;
    this.timeScale = world.timeScale(clock);
    this.time += dt * this.timeScale;
    dt *= this.timeScale;
    const { player } = world;
    const distance = Math.hypot(player.x - this.x, player.y - this.y);
    const detects = player.alive && distance <= this.tier.detectionRange;

    switch (this.state) {
      case 'idle':
        if (detects) this.state = 'chasing';
        break;
      case 'returning':
        if (detects) {
          this.state = 'chasing';
        } else if (this.moveToward(this.home, this.tier.moveSpeed * dt) <= this.behavior.homeTolerance) {
          this.state = 'idle';
        }
        break;
      case 'chasing':
        this.updateChase(dt, player, distance);
        break;
      case 'windup':
        this.updateWindup(clock, world);
        break;
      case 'staggered':
        if (this.time >= this.staggerEndsAt - CONFIG.loop.timeEpsilon) this.state = 'chasing';
        break;
      case 'recovery':
        if (this.time >= this.recoveryEndsAt - CONFIG.loop.timeEpsilon) this.state = 'chasing';
        break;
    }

    world.map.resolveCircle(this);
  }

  updateChase(dt, player, distance) {
    if (!player.alive || distance > this.tier.detectionRange * this.behavior.leashMultiplier) {
      this.state = 'returning';
      return;
    }
    this.faceToward(player);
    if (this.tooCloseForColoredProjectile(distance)) this.attackStyle = 'lunge';
    if (distance <= this.attackSettings().triggerRange) {
      this.beginWindup();
      return;
    }
    this.moveToward(player, this.tier.moveSpeed * dt, this.radius + player.radius);
  }

  beginWindup() {
    this.state = 'windup';
    this.hitAt = this.time + this.tier.windups[this.attackType];
    this.cuePlayed = false;
    this.lungeStart = null;
    this.lungeEnd = null;
  }

  tooCloseForColoredProjectile(distance) {
    return this.attackStyle === 'projectile'
      && this.attackType !== 'normal'
      && distance < this.behavior.projectile.minColoredRange;
  }

  planAttack() {
    this.attackStyle = this.chooseStyle();
    this.attackType = this.chooseType();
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

  aimLockTime() {
    const lead = this.attackType === 'normal' ? this.behavior.aimLockBeforeHit : CONFIG.combat.flashDuration;
    return this.hitAt - lead;
  }

  updateWindup(clock, world) {
    if (!this.cuePlayed && this.isFlashing()) {
      this.cuePlayed = true;
      world.sound(`${this.attackType}Cue`);
    }
    if (this.time < this.aimLockTime() - CONFIG.loop.timeEpsilon) this.trackTarget(world.player);
    if (this.attackStyle === 'lunge' && this.time >= this.lungeTravelStart() - CONFIG.loop.timeEpsilon) this.advanceLunge();
    if (this.time < this.hitAt - CONFIG.loop.timeEpsilon) return;

    if (this.attackStyle === 'lunge') this.lunge(clock, world);
    if (this.attackStyle === 'projectile') this.fireProjectile(world);
    if (this.attackStyle === 'slash') this.slash(clock, world);
    if (this.state === 'windup') this.startRecovery();
  }

  trackTarget(player) {
    this.faceToward(player);
    if (this.attackStyle !== 'lunge') return;
    const distance = Math.hypot(player.x - this.x, player.y - this.y);
    const travel = Math.min(Math.max(distance - this.radius, 0), this.attackSettings().maxDistance);
    this.lungeEnd = {
      x: this.x + Math.cos(this.angle) * travel,
      y: this.y + Math.sin(this.angle) * travel,
    };
  }

  lungeTravelStart() {
    return this.hitAt - this.attackSettings().travelDuration;
  }

  advanceLunge() {
    if (!this.lungeStart) this.lungeStart = { x: this.x, y: this.y };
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
    CombatSystem.resolveMiss(this.attackType, player, { clock, world });
  }

  fireProjectile(world) {
    const { radius, range } = this.attackSettings();
    const speed = this.attackSettings().speed[this.attackType];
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
    this.lastSlash = { settings, angle: this.angle };
    this.slashShownUntil = this.time + visualDuration;
    if (player.alive && CombatSystem.circleInArc(this, this.angle, radius, arcDegrees, player)) {
      CombatSystem.resolveHit(this, player, { attackType: this.attackType, clock, world });
      return;
    }
    CombatSystem.resolveMiss(this.attackType, player, { clock, world });
  }

  applyParryStagger() {
    this.state = 'staggered';
    this.staggerEndsAt = this.time + CONFIG.combat.parryEnemyStagger;
    this.planAttack();
  }

  startRecovery() {
    this.state = 'recovery';
    this.recoveryEndsAt = this.time + this.tier.recovery;
    this.planAttack();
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

  bodyColor(clock) {
    if (clock < this.hitFlashUntil) return CONFIG.theme.hitFlash;
    return this.tier.color;
  }

  render(ctx, clock) {
    const { theme } = CONFIG;
    if (this.isFlashing()) this.renderTelegraphArea(ctx);
    this.renderSlashSweep(ctx);
    this.renderSlash(ctx);

    ctx.fillStyle = this.bodyColor(clock);
    ctx.strokeStyle = theme.outline;
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let i = 0; i < this.tier.sides; i++) {
      const vertexAngle = this.angle + (i * Math.PI * 2) / this.tier.sides;
      const vx = this.x + Math.cos(vertexAngle) * this.radius;
      const vy = this.y + Math.sin(vertexAngle) * this.radius;
      if (i === 0) ctx.moveTo(vx, vy);
      else ctx.lineTo(vx, vy);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (this.state === 'staggered') this.renderStagger(ctx);
    if (this.isFlashing()) {
      CueRing.render(ctx, this.x, this.y, this.radius, CONFIG.theme.telegraph[this.attackType], this.cueRemaining());
    }

    ctx.fillStyle = theme.text;
    ctx.font = `bold 13px ${theme.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`Lv ${this.level}`, this.x, this.y - this.radius - 12);

    if (this.hp < this.maxHp) {
      const barWidth = this.radius * 2;
      const barY = this.y + this.radius + 8;
      ctx.fillStyle = theme.healthBarBack;
      ctx.fillRect(this.x - barWidth / 2, barY, barWidth, 6);
      ctx.fillStyle = theme.healthBar;
      ctx.fillRect(this.x - barWidth / 2, barY, barWidth * Math.max(0, this.hp / this.maxHp), 6);
    }
  }

  renderStagger(ctx) {
    ctx.save();
    ctx.strokeStyle = CONFIG.theme.stagger;
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 6]);
    ctx.lineDashOffset = -this.time * 60;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius + 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  renderTelegraphArea(ctx) {
    const color = CONFIG.theme.telegraph[this.attackType];
    ctx.save();
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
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
    ctx.globalAlpha = 0.2;
    ctx.fill();
    ctx.globalAlpha = 0.8;
    ctx.stroke();
    ctx.restore();
  }

  renderSlashSweep(ctx) {
    if (this.state !== 'windup' || this.attackStyle !== 'slash') return;
    const { radius, arcDegrees, sweepDuration } = this.attackSettings();
    const progress = (this.time - (this.hitAt - sweepDuration)) / sweepDuration;
    if (progress <= 0) return;
    const halfArc = (arcDegrees * Math.PI) / 360;
    const start = this.angle - halfArc;
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = CONFIG.theme.slashEffect;
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);
    ctx.arc(this.x, this.y, radius, start, start + halfArc * 2 * Math.min(1, progress));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  renderSlash(ctx) {
    if (!this.lastSlash || this.time >= this.slashShownUntil) return;
    const { settings, angle } = this.lastSlash;
    const { radius, arcDegrees, visualDuration } = settings;
    const halfArc = (arcDegrees * Math.PI) / 360;
    ctx.save();
    ctx.globalAlpha = 0.5 * ((this.slashShownUntil - this.time) / visualDuration);
    ctx.fillStyle = CONFIG.theme.slashEffect;
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);
    ctx.arc(this.x, this.y, radius, angle - halfArc, angle + halfArc);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}
