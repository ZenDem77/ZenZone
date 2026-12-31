import { CONFIG } from '../data/config.js';
import { CombatSystem } from '../systems/CombatSystem.js';
import { CueRing } from '../ui/CueRing.js';

export class Projectile {
  constructor({ x, y, angle, speed, radius, lifetime, owner, hits, color, attackType = 'normal', moveId = null }) {
    this.x = x;
    this.y = y;
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.radius = radius;
    this.lifetime = lifetime;
    this.age = 0;
    this.owner = owner;
    this.hits = hits;
    this.color = color;
    this.attackType = attackType;
    this.moveId = moveId;
    this.multiplier = 1;
    this.flashing = false;
    this.cueRemaining = Infinity;
    this.passedThrough = new Set();
    this.dodgeResolved = false;
    this.cueShown = false;
    this.alive = true;
  }

  get telegraphed() {
    return this.attackType !== 'normal';
  }

  targetsIn(world) {
    return this.hits === 'enemies' ? world.enemies : [world.player];
  }

  timeToReach(target) {
    const dx = target.x - this.x;
    const dy = target.y - this.y;
    const distance = Math.hypot(dx, dy);
    if (distance === 0) return 0;
    const closingSpeed = (this.vx * dx + this.vy * dy) / distance;
    if (closingSpeed <= 0) return Infinity;
    return Math.max(0, distance - this.radius - target.radius) / closingSpeed;
  }

  multiplierFor() {
    return this.multiplier;
  }

  goldHitIn(player) {
    if (this.hits !== 'player' || this.attackType !== 'gold' || this.passedThrough.has(player)) return Infinity;
    return this.timeToReach(player);
  }

  update(dt, clock, world) {
    const timeScale = this.hits === 'player' ? world.timeScale(clock) : 1;
    dt *= timeScale;
    const previous = { x: this.x, y: this.y };
    this.advance(dt);

    const blocked = this.isBlocked(world.map);
    if (this.age >= this.lifetime - CONFIG.loop.timeEpsilon || blocked) {
      this.alive = false;
      this.onExpire(world, blocked);
      world.water?.splash('plop', this, world);
      return;
    }

    for (const target of this.targetsIn(world)) {
      if (!target.alive || this.passedThrough.has(target) || !this.sweptOverlap(previous, target)) continue;
      const direction = CombatSystem.directionBetween({ x: 0, y: 0 }, { x: this.vx, y: this.vy });
      const result = CombatSystem.resolveHit(this.owner, target, { attackType: this.attackType, clock, world, direction, multiplier: this.multiplierFor(target), shot: this });
      if (target.isBody) {
        this.passedThrough.add(target);
        continue;
      }
      if (result.outcome === 'avoided' || (result.outcome === 'defended' && target.skillConfig?.letsAttackPass)) {
        this.passedThrough.add(target);
        this.dodgeResolved = true;
        continue;
      }
      if (this.onHit(world, target, result, clock)) {
        this.passedThrough.add(target);
        continue;
      }
      this.alive = false;
      return;
    }

    this.cueRemaining = this.timeToReach(world.player);
    this.flashing = this.telegraphed && this.hits === 'player' && world.player.alive && !this.passedThrough.has(world.player)
      && this.cueRemaining <= CONFIG.combat.flashDuration + CONFIG.loop.timeEpsilon;
    if (this.flashing && !this.cueShown) {
      world.sound(`${this.attackType}Cue`, { at: this });
      world.onCueStart?.(this);
    }
    if (this.flashing) this.cueShown = true;
    if (this.cueShown && this.cueRemaining === Infinity && !this.dodgeResolved) {
      this.dodgeResolved = true;
      this.onMissed(clock, world);
    }
  }

  isBlocked(map) {
    return map.blocksCircle(this);
  }

  onMissed(clock, world) {
    return CombatSystem.resolveMiss(this.attackType, world.player, { clock, world, reaches: (spot) => this.flewAt(spot) });
  }

  flewAt({ x, y, radius }) {
    const speed = Math.hypot(this.vx, this.vy);
    if (speed === 0) return Math.hypot(x - this.x, y - this.y) < this.radius + radius;
    const [dx, dy] = [x - this.x, y - this.y];
    const along = (dx * this.vx + dy * this.vy) / speed;
    const aside = Math.abs(dx * this.vy - dy * this.vx) / speed;
    const reach = speed * (CONFIG.combat.flashDuration + CONFIG.feel.dodgeWindow) + this.radius + radius;
    return aside < this.radius + radius && Math.abs(along) < reach;
  }

  sweptOverlap(previous, target) {
    if (target.parts) return target.parts.some((part) => this.sweptOverlap(previous, part));
    const dx = this.x - previous.x;
    const dy = this.y - previous.y;
    const lengthSquared = dx * dx + dy * dy;
    const along = lengthSquared === 0 ? 0 : Math.min(1, Math.max(0, ((target.x - previous.x) * dx + (target.y - previous.y) * dy) / lengthSquared));
    const closestX = previous.x + dx * along;
    const closestY = previous.y + dy * along;
    return Math.hypot(target.x - closestX, target.y - closestY) < this.radius + target.radius;
  }

  advance(dt) {
    this.age += dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
  }

  onHit() {
    return false;
  }

  onExpire(world, blocked) {
    if (blocked) world.sound(this.owner?.voices?.chip ?? 'shotBreak', { at: this });
  }

  render(ctx) {
    ctx.fillStyle = this.color;
    ctx.strokeStyle = CONFIG.theme.outline;
    ctx.lineWidth = CONFIG.enemyView.projectileOutline;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    this.renderCue(ctx);
  }

  renderCue(ctx) {
    if (this.flashing) CueRing.render(ctx, this.x, this.y, this.radius, CONFIG.theme.telegraph[this.attackType], this.cueRemaining);
  }
}
