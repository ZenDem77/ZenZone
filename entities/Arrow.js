import { CONFIG } from '../data/config.js';
import { Projectile } from './Projectile.js';

export class Arrow extends Projectile {
  constructor({ x, y, angle, owner, color, heavy = null }) {
    const settings = CONFIG.classAttacks.ranged.arrow;
    const flight = heavy ? Arrow.heavyFlight() : Arrow.normalFlight();
    const scale = heavy?.scale ?? 1;
    super({
      x,
      y,
      angle,
      speed: flight.launchSpeed,
      radius: settings.radius * scale,
      lifetime: Arrow.lifetime(flight),
      owner,
      hits: 'enemies',
      color,
      attackType: heavy ? 'heavy' : 'normal',
    });
    this.settings = settings;
    this.flight = flight;
    this.scale = scale;
    this.heavy = heavy;
    this.multiplier = heavy?.multiplier ?? 1;
    this.origin = { x, y };
    this.angle = angle;
    if (heavy) this.initHeavy(heavy);
  }

  get heavySettings() {
    return CONFIG.classHeavy.ranged;
  }

  initHeavy(heavy) {
    this.strength = heavy.strength ?? 1;
    this.baseMultiplier = this.multiplier;
    this.pierced = 0;
    this.hitStopUsed = 0;
    this.shakeUsed = 0;
    this.popAt = null;
    this.nextRingAt = this.heavySettings.arrow.travelRing.spacing;
    this.finished = false;
    this.launched = false;
  }

  update(dt, clock, world) {
    if (this.heavy && !this.launched) {
      this.launched = true;
      return;
    }
    super.update(dt, clock, world);
    if (this.heavy && !this.finished) this.updateHeavyTravel(world);
  }

  updateHeavyTravel(world) {
    const { travelRing } = this.heavySettings.arrow;
    world.events.emit('heavyArrowTravel', { arrow: this });
    while (this.traveled >= this.nextRingAt) {
      const point = { x: this.origin.x + Math.cos(this.angle) * this.nextRingAt, y: this.origin.y + Math.sin(this.angle) * this.nextRingAt };
      world.events.emit('heavyArrowRing', { x: point.x, y: point.y, strength: this.strength });
      this.nextRingAt += travelRing.spacing;
    }
  }

  onExpire(world) {
    if (this.heavy) this.finishHeavy(world);
  }

  finishHeavy(world) {
    if (this.finished) return;
    this.finished = true;
    world.events.emit('heavyArrowEnd', { arrow: this });
  }

  static normalFlight() {
    const { launchSpeed, deceleration, cruiseDistance, arrowMaxRange } = CONFIG.classAttacks.ranged.arrow;
    return { launchSpeed, deceleration, cruiseDistance, maxRange: arrowMaxRange };
  }

  static heavyFlight() {
    const { launchSpeed, deceleration, cruiseDistance, range } = CONFIG.classHeavy.ranged;
    return { launchSpeed, deceleration, cruiseDistance, maxRange: range };
  }

  static endSpeed(flight = Arrow.normalFlight()) {
    const { launchSpeed, deceleration, maxRange, cruiseDistance } = flight;
    return Math.sqrt(Math.max(0, launchSpeed ** 2 - 2 * deceleration * (maxRange - cruiseDistance)));
  }

  static lifetime(flight = Arrow.normalFlight()) {
    const { launchSpeed, deceleration, cruiseDistance } = flight;
    return cruiseDistance / launchSpeed + (launchSpeed - Arrow.endSpeed(flight)) / deceleration;
  }

  static distanceAt(age, flight = Arrow.normalFlight()) {
    const { launchSpeed, deceleration, cruiseDistance, maxRange } = flight;
    const cruiseTime = cruiseDistance / launchSpeed;
    if (age <= cruiseTime) return launchSpeed * Math.max(0, age);
    const braking = Math.min(age, Arrow.lifetime(flight)) - cruiseTime;
    return Math.min(maxRange, cruiseDistance + launchSpeed * braking - 0.5 * deceleration * braking ** 2);
  }

  static speedAt(age, flight = Arrow.normalFlight()) {
    const { launchSpeed, deceleration, cruiseDistance } = flight;
    const cruiseTime = cruiseDistance / launchSpeed;
    if (age <= cruiseTime) return launchSpeed;
    return Math.max(Arrow.endSpeed(flight), launchSpeed - deceleration * (age - cruiseTime));
  }

  pointAt(age) {
    const distance = Arrow.distanceAt(age, this.flight);
    return { x: this.origin.x + Math.cos(this.angle) * distance, y: this.origin.y + Math.sin(this.angle) * distance };
  }

  get traveled() {
    return Arrow.distanceAt(this.age, this.flight);
  }

  advance(dt) {
    this.age += dt;
    const point = this.pointAt(this.age);
    const speed = Arrow.speedAt(this.age, this.flight);
    this.x = point.x;
    this.y = point.y;
    this.vx = Math.cos(this.angle) * speed;
    this.vy = Math.sin(this.angle) * speed;
  }

  onHit(world, target, result, clock) {
    const player = world.isPlayer(target);
    if (player && this.heavy && result.outcome !== 'hit') {
      this.finishHeavy(world);
      return false;
    }
    if (!this.heavy) {
      world.events.emit('arrowHit', { arrow: this });
      return false;
    }
    const { arrow, heavyArrowPierceFalloff, heavyArrowMaxPierce } = this.heavySettings;
    const { hit } = arrow;
    this.pierced += 1;
    this.multiplier = this.baseMultiplier * Math.max(0, 1 - heavyArrowPierceFalloff) ** this.pierced;
    const boost = 1 + Math.min(hit.pierceBoost.max, hit.pierceBoost.perEnemy * (this.pierced - 1));
    const power = this.strength * boost;
    const direction = { x: Math.cos(this.angle), y: Math.sin(this.angle) };
    const hitStop = Math.min(hit.maxHitStop - this.hitStopUsed, hit.hitStop * power);
    this.hitStopUsed += Math.max(0, hitStop);
    this.shakeUsed = Math.min(hit.shake.maxMagnitude, this.shakeUsed + hit.shake.magnitude * power);
    world.events.emit('heavyImpact', { player: this.owner, hitStop: hitStop > 0 ? hitStop : 0, stackHitStop: true, shake: { ...hit.shake, magnitude: this.shakeUsed } });
    world.events.emit('heavyArrowHit', { target, angle: this.angle, power });
    target.hitFlashUntil = clock + hit.flashDuration;
    if (!player) target.startSquash?.(this.angle, { ...hit.squash, along: 1 - (1 - hit.squash.along) * power, across: 1 + (hit.squash.across - 1) * power });
    if (target.alive && !player) target.applyKnockback?.(direction, hit.knockback);
    this.popAt = this.age;
    if (this.pierced >= arrow.pierceText.fromCount) world.events.emit('arrowPierce', { arrow: this });
    if (this.pierced >= heavyArrowMaxPierce) {
      this.finishHeavy(world);
      return false;
    }
    return true;
  }

  static get tailOffset() {
    return Arrow.tailOffsetFor(1);
  }

  static tailOffsetFor(scale) {
    const { headLength, shaftLength } = CONFIG.classAttacks.ranged.arrow;
    return (headLength / 2 + shaftLength) * scale;
  }
}
