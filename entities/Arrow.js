import { CONFIG } from '../data/config.js';
import { PICKUP_COMBO } from '../data/sounds.js';
import { Projectile } from './Projectile.js';
import { GlowLineEffect } from '../effects/GlowLineEffect.js';
import { CalloutText } from '../effects/CalloutText.js';

export class Arrow extends Projectile {
  constructor({ x, y, angle, owner, color, heavy = null, heavySettings = CONFIG.classHeavy.ranged, pierce = null }) {
    const settings = CONFIG.classAttacks.ranged.arrow;
    const flight = heavy ? Arrow.heavyFlight(heavySettings) : Arrow.normalFlight();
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
    this.pierceLeft = pierce?.count ?? 0;
    this.pierceDamage = pierce?.damage ?? 1;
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
    this.glow = null;
    this.pierceText = null;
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
    const { travelRing, glowLine } = this.heavySettings.arrow;
    if (!this.glow) {
      this.glow = world.effects.add(new GlowLineEffect(this.heavySettings.color, glowLine));
      this.glow.addPoint(this.origin.x, this.origin.y);
    }
    this.glow.addPoint(this.x, this.y);
    const ring = { ...travelRing, endRadius: travelRing.startRadius + (travelRing.endRadius - travelRing.startRadius) * this.strength };
    while (this.traveled >= this.nextRingAt) {
      const point = { x: this.origin.x + Math.cos(this.angle) * this.nextRingAt, y: this.origin.y + Math.sin(this.angle) * this.nextRingAt };
      world.effects.ring(point.x, point.y, this.heavySettings.color, ring);
      this.nextRingAt += travelRing.spacing;
    }
  }

  onExpire(world, blocked) {
    if (this.heavy) this.finishHeavy(world);
    else if (blocked) world.sound('arrowStick', { at: this });
  }

  finishHeavy(world) {
    if (this.finished) return;
    this.finished = true;
    world.sound('arrowBurst', { at: this });
    this.glow?.addPoint(this.x, this.y);
    this.glow?.finish();
    const { end } = this.heavySettings.arrow;
    const strength = this.strength;
    world.effects.sparks(this.x, this.y, this.heavySettings.color, { ...end.sparks, count: Math.max(1, Math.round(end.sparks.count * strength)) });
    world.effects.ring(this.x, this.y, this.heavySettings.color, { ...end.ring, endRadius: end.ring.startRadius + (end.ring.endRadius - end.ring.startRadius) * strength });
  }

  static normalFlight() {
    const { launchSpeed, deceleration, cruiseDistance, arrowMaxRange } = CONFIG.classAttacks.ranged.arrow;
    return { launchSpeed, deceleration, cruiseDistance, maxRange: arrowMaxRange };
  }

  static heavyFlight(settings = CONFIG.classHeavy.ranged) {
    const { launchSpeed, deceleration, cruiseDistance, range } = settings;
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

  multiplierFor(target) {
    return this.multiplier * (this.owner.passive?.arrowDamage(this.origin, target) ?? 1);
  }

  onHit(world, target, result, clock) {
    if (result.outcome === 'hit') this.owner.passive?.onArrowHit(this.origin, target, world);
    if (result.outcome === 'blocked') return false;
    if (!this.heavy) {
      world.effects.sparks(this.x, this.y, this.color, this.settings.hitSparks);
      if (this.pierceLeft <= 0) return false;
      this.pierceLeft -= 1;
      this.multiplier *= this.pierceDamage;
      world.sound('pierce', { at: target });
      return true;
    }
    const { arrow, heavyArrowPierceFalloff, heavyArrowMaxPierce } = this.heavySettings;
    const { hit } = arrow;
    this.pierced += 1;
    world.sound('pierce', { at: target, pitch: PICKUP_COMBO.steps[Math.min(this.pierced, PICKUP_COMBO.steps.length) - 1] });
    this.multiplier = this.baseMultiplier * Math.max(0, 1 - heavyArrowPierceFalloff) ** this.pierced;
    const boost = 1 + Math.min(hit.pierceBoost.max, hit.pierceBoost.perEnemy * (this.pierced - 1));
    const power = this.strength * boost;
    const color = this.heavySettings.color;
    const direction = { x: Math.cos(this.angle), y: Math.sin(this.angle) };
    const hitStop = Math.min(hit.maxHitStop - this.hitStopUsed, hit.hitStop * power);
    this.hitStopUsed += Math.max(0, hitStop);
    this.shakeUsed = Math.min(hit.shake.maxMagnitude, this.shakeUsed + hit.shake.magnitude * power);
    world.playHeavyImpact({ hitStop: hitStop > 0 ? hitStop : 0, stackHitStop: true, shake: { ...hit.shake, magnitude: this.shakeUsed } });
    world.effects.ring(target.x, target.y, color, { ...hit.ring, endRadius: hit.ring.startRadius + (hit.ring.endRadius - hit.ring.startRadius) * power });
    world.effects.fanSparks(target.x, target.y, this.angle, color, { ...hit.sparks, count: Math.max(1, Math.round(hit.sparks.count * power)) });
    target.hitFlashUntil = clock + hit.flashDuration;
    target.startSquash?.(this.angle, { ...hit.squash, along: 1 - (1 - hit.squash.along) * power, across: 1 + (hit.squash.across - 1) * power });
    if (target.alive) target.applyKnockback?.(direction, hit.knockback);
    this.popAt = this.age;
    if (this.pierced >= arrow.pierceText.fromCount) {
      this.pierceText?.dismiss();
      this.pierceText = world.effects.add(new CalloutText(this.owner, `PIERCE x${this.pierced}`, arrow.pierceText));
    }
    if (this.pierced >= heavyArrowMaxPierce) {
      this.finishHeavy(world);
      return false;
    }
    return true;
  }

  get opacity() {
    if (this.heavy) return 1;
    return Math.min(1, Math.max(0, (this.lifetime - this.age) / this.settings.fadeDuration));
  }

  get trail() {
    if (!this.heavy) {
      const { trailSegments, trailDuration, trailWidth } = this.settings;
      return { segments: trailSegments, duration: trailDuration, width: trailWidth, color: this.color };
    }
    const { trail } = this.heavySettings.arrow;
    return { ...trail, width: trail.width * this.strength, color: this.heavySettings.color };
  }

  render(ctx) {
    const alpha = this.opacity;
    if (alpha <= 0) return;
    this.renderTrail(ctx, alpha);
    const shape = this.heavy ? this.heavyShape() : { along: 1, across: 1 };
    Arrow.drawShape(ctx, this.x, this.y, this.angle, alpha, this.scale, shape.along, shape.across);
  }

  heavyShape() {
    const { stretch, piercePop } = this.heavySettings.arrow;
    let along = 1;
    if (this.age < stretch.settleTime) {
      const omega = 2 * Math.PI * stretch.frequency;
      const damped = omega * Math.sqrt(1 - stretch.damping ** 2);
      along += stretch.amount * this.strength * Math.exp(-stretch.damping * omega * this.age) * Math.cos(damped * this.age);
    }
    let pop = 1;
    if (this.popAt !== null && this.age - this.popAt < piercePop.duration) {
      const progress = (this.age - this.popAt) / piercePop.duration;
      const overshoot = CONFIG.easing.backOvershoot;
      const eased = 1 + (overshoot + 1) * (progress - 1) ** 3 + overshoot * (progress - 1) ** 2;
      pop = piercePop.scale + (1 - piercePop.scale) * eased;
    }
    return { along: along * pop, across: pop };
  }

  renderTrail(ctx, alpha) {
    const { segments, duration, width, color, colorTo } = this.trail;
    const step = duration / segments;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    for (let i = 0; i < segments; i++) {
      if (colorTo) ctx.strokeStyle = Arrow.mixColor(color, colorTo, i / Math.max(1, segments - 1));
      const from = this.pointAt(Math.max(0, this.age - i * step));
      const to = this.pointAt(Math.max(0, this.age - (i + 1) * step));
      const strength = 1 - i / segments;
      ctx.globalAlpha = alpha * strength * 0.6;
      ctx.lineWidth = width * strength;
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  static mixColor(from, to, amount) {
    const parse = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    const a = parse(from);
    const b = parse(to);
    const mixed = a.map((value, i) => Math.round(value + (b[i] - value) * amount));
    return `#${mixed.map((value) => value.toString(16).padStart(2, '0')).join('')}`;
  }

  static get tailOffset() {
    return Arrow.tailOffsetFor(1);
  }

  static tailOffsetFor(scale) {
    const { headLength, shaftLength } = CONFIG.classAttacks.ranged.arrow;
    return (headLength / 2 + shaftLength) * scale;
  }

  static drawShape(ctx, x, y, angle, alpha = 1, scale = 1, along = 1, across = 1) {
    const settings = CONFIG.classAttacks.ranged.arrow;
    const { shaftLength, shaftWidth, headLength, headWidth, headBarb, fletchLength, fletchWidth, fletchSweep, nockLength, outlineColor, outlineWidth, shaftColors, steelColors } = settings;
    const half = shaftWidth / 2;
    const headBase = -headLength / 2;
    const tail = headBase - shaftLength;
    const tip = headLength / 2;
    const fletches = [-1, 1].map((side) => [
      [tail + fletchLength, side * half],
      [tail + fletchLength * fletchSweep, side * (half + fletchWidth)],
      [tail - nockLength, side * (half + fletchWidth)],
      [tail, side * half],
    ]);
    const head = [[tip, 0], [headBase, -headWidth / 2], [headBase + headLength * headBarb, 0], [headBase, headWidth / 2]];
    const shaft = [[tail - nockLength, -half], [headBase + headLength * headBarb, -half], [headBase + headLength * headBarb, half], [tail - nockLength, half]];
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scale * along, scale * across);
    ctx.lineJoin = 'round';
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = (outlineWidth * 2) / scale;
    [shaft, ...fletches, head].forEach((points) => {
      Arrow.tracePolygon(ctx, points);
      ctx.stroke();
    });
    Arrow.tracePolygon(ctx, shaft);
    ctx.fillStyle = shaftColors.bottom;
    ctx.fill();
    ctx.fillStyle = shaftColors.top;
    ctx.fillRect(tail - nockLength, -half, shaftLength + nockLength + headLength * headBarb, half);
    fletches.forEach((points, index) => {
      Arrow.tracePolygon(ctx, points);
      ctx.fillStyle = steelColors.fill;
      ctx.fill();
      const side = index === 0 ? -1 : 1;
      ctx.fillStyle = steelColors.highlight;
      Arrow.tracePolygon(ctx, [
        [tail + fletchLength * 0.72, side * half],
        [tail + fletchLength * fletchSweep * 0.9, side * (half + fletchWidth * 0.8)],
        [tail + fletchLength * 0.2, side * (half + fletchWidth * 0.8)],
        [tail + fletchLength * 0.4, side * half],
      ]);
      ctx.fill();
    });
    Arrow.tracePolygon(ctx, head);
    ctx.fillStyle = steelColors.fill;
    ctx.fill();
    ctx.fillStyle = steelColors.highlight;
    Arrow.tracePolygon(ctx, [[tip, 0], [headBase + headLength * 0.15, -headWidth * 0.3], [headBase + headLength * 0.45, 0]]);
    ctx.fill();
    ctx.restore();
  }

  static tracePolygon(ctx, points) {
    ctx.beginPath();
    points.forEach(([px, py], index) => {
      if (index === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
  }
}
