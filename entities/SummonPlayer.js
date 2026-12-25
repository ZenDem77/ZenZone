import { BEASTS } from '../data/beasts.js';
import { CONFIG } from '../data/config.js';
import { DustPuff } from '../effects/DustPuff.js';
import { BeastSystem } from '../systems/BeastSystem.js';
import { CombatSystem } from '../systems/CombatSystem.js';
import { BellBolt } from './BellBolt.js';
import { ClawWave } from './ClawWave.js';
import { EvadePlayer } from './EvadePlayer.js';
import { Staff } from './Staff.js';

const TAU = Math.PI * 2;

export class SummonPlayer extends EvadePlayer {
  constructor(classDef, x, y) {
    super(classDef, x, y);
    this.staff = new Staff();
    this.beasts = new BeastSystem(this);
    this.landing = null;
    this.clawSide = 1;
  }

  get attackConfig() {
    return this.classDef.attack;
  }

  get shotReach() {
    if (this.heavy.charging) return null;
    const { range, cruiseDistance, radius, start } = this.attackConfig.bolt;
    return { range, cruise: cruiseDistance, radius, start, spawn: this.boltSpawn() };
  }

  get claws() {
    return this.beasts.boost.claws ?? null;
  }

  wearWeapon(style) {
    this.staff.wear(style);
  }

  boltSpawn() {
    const { start } = this.attackConfig.bolt;
    return { x: this.x + Math.cos(this.aimAngle) * start, y: this.y + Math.sin(this.aimAngle) * start };
  }

  update(dt, clock, input, aimPoint, world) {
    super.update(dt, clock, input, aimPoint, world);
    this.beasts.update(dt, clock, world);
  }

  updateWeapon(clock) {
    this.staff.charge = this.heavy.charging ? this.heavy.fraction(clock) : 0;
  }

  fireAttack(clock, world) {
    super.fireAttack(clock, world);
    if (this.claws) this.nextAttackAt = clock + (this.stat('attackSpeed') / this.classDef.stats.attackSpeed) * this.claws.every;
  }

  attack(clock, world) {
    this.beasts.note(clock);
    this.staff.strike(clock);
    if (this.claws) {
      world.sound('clawWave');
      world.projectiles.push(new ClawWave({ ...this.boltSpawn(), angle: this.aimAngle, owner: this, color: this.accent, settings: this.claws, flip: this.clawSide *= -1 }));
      return;
    }
    world.sound('bellBolt');
    const { bolt } = this.attackConfig;
    world.projectiles.push(new BellBolt({ ...this.boltSpawn(), angle: this.aimAngle, owner: this, color: this.accent, settings: this.captor ? { ...bolt, range: bolt.heldRange } : bolt }));
  }

  onBoltHit(target, outcome, clock, world) {
    if (target.alive) this.beasts.mark(target);
    if (outcome === 'hit') this.passive?.onBoltHit(target, clock, world);
  }

  landingPoint(world) {
    const direction = { x: Math.cos(this.aimAngle), y: Math.sin(this.aimAngle) };
    const distance = this.freeDistance(direction, this.heavyTargetDistance(), world);
    return { x: this.x + direction.x * distance, y: this.y + direction.y * distance };
  }

  heavyShape(world) {
    this.landing = this.landingPoint(world);
    return { length: Math.hypot(this.landing.x - this.x, this.landing.y - this.y), landing: { radius: this.heavy.settings.radius } };
  }

  onHeavyRelease(clock, world, release) {
    const heavy = this.heavy.settings;
    this.beasts.note(clock);
    this.staff.strike(clock);
    this.nextAttackAt = Math.max(this.nextAttackAt, clock + heavy.heavyRecovery);
    world.camera.kick({ x: Math.cos(this.aimAngle), y: Math.sin(this.aimAngle) }, heavy.kick);
    world.sound('beastCall', CombatSystem.strengthSound(release.fraction));
    const { landing } = this;
    this.sendBeast(clock, release, world).leapTo(landing, clock, heavy.leap, (now, area) => this.pounce(landing, release, now, area));
  }

  sendBeast(clock, { fraction }, world) {
    if (this.beasts.bonded) return this.beasts.guardian ?? this.callGuardian(world);
    const { life, leap } = this.heavy.settings;
    const side = this.aimAngle + Math.PI / 2;
    const spot = this.beasts.freeSpot(world, 0, this, side, leap.from);
    return this.beasts.call('wolf', { x: spot.x, y: spot.y, angle: this.aimAngle, endsAt: clock + leap.time + life.min + (life.max - life.min) * fraction });
  }

  callGuardian(world) {
    return this.beasts.call('bear', { ...this.beasts.spotBeside(world, BEASTS.bear.radius), angle: this.aimAngle });
  }

  pounce(point, { fraction, multiplier }, clock, world) {
    const { radius, landing } = this.heavy.settings;
    const hit = this.strikeCircle(point, radius, { attackType: 'heavy', multiplier }, clock, world);
    this.markFrom(hit);
    this.playLanding(point, landing, 0.55 + 0.45 * fraction, hit.length > 0, world);
    world.sound(this.beasts.bonded ? 'bearSlam' : 'beastLand', { at: point, ...CombatSystem.strengthSound(fraction) });
  }

  markFrom(hit) {
    if (hit.length > 0 && !this.beasts.marked?.alive) this.beasts.mark(hit.find((enemy) => enemy.alive) ?? null);
  }

  strikeCircle(point, radius, { attackType, multiplier }, clock, world, onHit = null) {
    const near = world.enemies.filter((enemy) => enemy.alive && Math.hypot(enemy.x - point.x, enemy.y - point.y) < radius + enemy.radius);
    return near.filter((enemy) => {
      const { outcome } = CombatSystem.resolveHit(this, enemy, { attackType, clock, world, multiplier, direction: CombatSystem.directionBetween(point, enemy) });
      if (outcome === 'hit' && enemy.alive) onHit?.(enemy);
      return outcome === 'hit';
    });
  }

  playLanding(point, { ring, dust, sparks, shake, hitStop }, strength, struck, world) {
    const { color } = this.classDef.heavy;
    world.effects.ring(point.x, point.y, color, { ...ring, endRadius: ring.startRadius + (ring.endRadius - ring.startRadius) * strength });
    for (let index = 0; index < dust.count; index++) world.effects.add(new DustPuff(point.x, point.y, (index / dust.count) * TAU, CONFIG.combat.knockback.dust, dust.scale * strength));
    if (struck) world.effects.sparks(point.x, point.y, color, { ...sparks, count: Math.round(sparks.count * strength) });
    world.playHeavyImpact({ hitStop: struck ? hitStop * strength : 0, shake: { ...shake, magnitude: shake.magnitude * strength } });
  }

  resetMotion({ fade = false } = {}) {
    super.resetMotion();
    this.staff.reset();
    if (fade) this.beasts.dismiss();
    else this.beasts.clear();
  }

  renderBeasts(ctx, clock) {
    this.beasts.render(ctx, clock);
  }

  renderHeavyPreview(ctx, clock, world) {
    if (!this.heavy.charging) return;
    const { radius, preview, color } = { ...this.heavy.settings, color: this.classDef.heavy.color };
    const point = this.landingPoint(world);
    const share = this.heavy.fraction(clock);
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = preview.line;
    ctx.globalAlpha = preview.link;
    ctx.setLineDash(preview.dash);
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);
    ctx.lineTo(point.x, point.y);
    ctx.stroke();
    ctx.translate(point.x, point.y);
    ctx.globalAlpha = preview.fill;
    ctx.beginPath();
    ctx.arc(0, 0, radius * share, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = preview.opacity * (0.4 + 0.6 * share);
    ctx.beginPath();
    ctx.arc(0, 0, preview.spot, 0, TAU);
    ctx.fill();
    ctx.rotate(this.heavyVisual.time * preview.spin);
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  previewAttack(clock) {
    this.staff.strike(clock);
  }

  renderWeaponFront(ctx, clock) {
    this.staff.render(ctx, this, clock);
  }
}
