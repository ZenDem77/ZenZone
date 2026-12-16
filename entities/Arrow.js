import { CONFIG } from '../data/config.js';
import { Projectile } from './Projectile.js';

export class Arrow extends Projectile {
  constructor({ x, y, angle, owner, color }) {
    const settings = CONFIG.classAttacks.ranged.arrow;
    super({ x, y, angle, speed: settings.launchSpeed, radius: settings.radius, lifetime: Arrow.lifetime(), owner, hits: 'enemies', color });
    this.settings = settings;
    this.origin = { x, y };
    this.angle = angle;
  }

  static endSpeed() {
    const { launchSpeed, deceleration, arrowMaxRange, cruiseDistance } = CONFIG.classAttacks.ranged.arrow;
    return Math.sqrt(Math.max(0, launchSpeed ** 2 - 2 * deceleration * (arrowMaxRange - cruiseDistance)));
  }

  static lifetime() {
    const { launchSpeed, deceleration, cruiseDistance } = CONFIG.classAttacks.ranged.arrow;
    return cruiseDistance / launchSpeed + (launchSpeed - Arrow.endSpeed()) / deceleration;
  }

  static distanceAt(age) {
    const { launchSpeed, deceleration, cruiseDistance, arrowMaxRange } = CONFIG.classAttacks.ranged.arrow;
    const cruiseTime = cruiseDistance / launchSpeed;
    if (age <= cruiseTime) return launchSpeed * Math.max(0, age);
    const braking = Math.min(age, Arrow.lifetime()) - cruiseTime;
    return Math.min(arrowMaxRange, cruiseDistance + launchSpeed * braking - 0.5 * deceleration * braking ** 2);
  }

  static speedAt(age) {
    const { launchSpeed, deceleration, cruiseDistance } = CONFIG.classAttacks.ranged.arrow;
    const cruiseTime = cruiseDistance / launchSpeed;
    if (age <= cruiseTime) return launchSpeed;
    return Math.max(Arrow.endSpeed(), launchSpeed - deceleration * (age - cruiseTime));
  }

  pointAt(age) {
    const distance = Arrow.distanceAt(age);
    return { x: this.origin.x + Math.cos(this.angle) * distance, y: this.origin.y + Math.sin(this.angle) * distance };
  }

  get traveled() {
    return Arrow.distanceAt(this.age);
  }

  advance(dt) {
    this.age += dt;
    const point = this.pointAt(this.age);
    const speed = Arrow.speedAt(this.age);
    this.x = point.x;
    this.y = point.y;
    this.vx = Math.cos(this.angle) * speed;
    this.vy = Math.sin(this.angle) * speed;
  }

  onHit(world) {
    world.effects.sparks(this.x, this.y, this.color, this.settings.hitSparks);
  }

  get opacity() {
    return Math.min(1, Math.max(0, (this.lifetime - this.age) / this.settings.fadeDuration));
  }

  render(ctx) {
    const alpha = this.opacity;
    if (alpha <= 0) return;
    this.renderTrail(ctx, alpha);
    Arrow.drawShape(ctx, this.x, this.y, this.angle, this.color, alpha);
  }

  renderTrail(ctx, alpha) {
    const { trailSegments, trailDuration, trailWidth } = this.settings;
    const step = trailDuration / trailSegments;
    ctx.save();
    ctx.strokeStyle = this.color;
    ctx.lineCap = 'round';
    for (let i = 0; i < trailSegments; i++) {
      const from = this.pointAt(Math.max(0, this.age - i * step));
      const to = this.pointAt(Math.max(0, this.age - (i + 1) * step));
      const strength = 1 - i / trailSegments;
      ctx.globalAlpha = alpha * strength * 0.6;
      ctx.lineWidth = trailWidth * strength;
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  static get tailOffset() {
    const { headLength, shaftLength } = CONFIG.classAttacks.ranged.arrow;
    return headLength / 2 + shaftLength;
  }

  static drawShape(ctx, x, y, angle, fletchColor, alpha = 1) {
    const { shaftLength, shaftWidth, headLength, headWidth, fletchLength, fletchWidth, shaftColor, headColor } = CONFIG.classAttacks.ranged.arrow;
    const headBase = -headLength / 2;
    const tail = headBase - shaftLength;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.strokeStyle = CONFIG.theme.outline;
    ctx.lineWidth = 1.5;

    ctx.fillStyle = fletchColor;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(tail + fletchLength, side * shaftWidth / 2);
      ctx.lineTo(tail, side * (shaftWidth / 2 + fletchWidth));
      ctx.lineTo(tail, side * shaftWidth / 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.fillStyle = shaftColor;
    ctx.fillRect(tail, -shaftWidth / 2, shaftLength, shaftWidth);

    ctx.fillStyle = headColor;
    ctx.beginPath();
    ctx.moveTo(headLength / 2, 0);
    ctx.lineTo(headBase, headWidth / 2);
    ctx.lineTo(headBase, -headWidth / 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}
