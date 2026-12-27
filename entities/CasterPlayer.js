import { CONFIG } from '../data/config.js';
import { DustPuff } from '../effects/DustPuff.js';
import { CombatSystem } from '../systems/CombatSystem.js';
import { EvadePlayer } from './EvadePlayer.js';

const TAU = Math.PI * 2;

export class CasterPlayer extends EvadePlayer {
  constructor(classDef, x, y) {
    super(classDef, x, y);
    this.landing = null;
  }

  get attackConfig() {
    return this.classDef.attack;
  }

  get shotReach() {
    if (this.heavy.charging) return null;
    const { range, cruiseDistance, radius, start } = this.attackConfig.bolt;
    return { range, cruise: cruiseDistance, radius, start, spawn: this.boltSpawn() };
  }

  get shot() {
    const { bolt } = this.attackConfig;
    return this.captor ? { ...bolt, range: bolt.heldRange } : bolt;
  }

  get extraReach() {
    const { bolt } = this.attackConfig;
    return this.shot.range + this.shot.radius - bolt.range - bolt.radius;
  }

  shotTime(distance) {
    const { range, speed } = this.shot;
    return Math.min(range, Math.max(0, distance - this.attackConfig.bolt.start)) / speed;
  }

  castPoint(castRange, world) {
    return this.pointAhead(Math.min(castRange, Math.hypot(this.aimPoint.x - this.x, this.aimPoint.y - this.y)), world);
  }

  boltSpawn() {
    const { start } = this.attackConfig.bolt;
    return { x: this.x + Math.cos(this.aimAngle) * start, y: this.y + Math.sin(this.aimAngle) * start };
  }

  pointAhead(distance, world) {
    const direction = { x: Math.cos(this.aimAngle), y: Math.sin(this.aimAngle) };
    const free = this.freeDistance(direction, distance, world);
    return { x: this.x + direction.x * free, y: this.y + direction.y * free };
  }

  landingPoint(world) {
    return this.pointAhead(this.heavyTargetDistance(), world);
  }

  heavyShape(world) {
    this.landing = this.landingPoint(world);
    return { length: Math.hypot(this.landing.x - this.x, this.landing.y - this.y), landing: { radius: this.heavy.settings.radius } };
  }

  strikeCircle(point, radius, hit, clock, world, onHit = null) {
    const near = world.enemies.filter((enemy) => enemy.alive && Math.hypot(enemy.x - point.x, enemy.y - point.y) < radius + enemy.radius);
    return near.filter((enemy) => {
      const { outcome } = CombatSystem.resolveHit(this, enemy, { ...(typeof hit === 'function' ? hit(enemy) : hit), clock, world, direction: CombatSystem.directionBetween(point, enemy) });
      if (outcome === 'hit' && enemy.alive) onHit?.(enemy);
      return outcome === 'hit';
    });
  }

  playLanding(point, { ring, dust, sparks, shake, hitStop }, strength, struck, world) {
    const { color } = this.heavy.settings;
    world.effects.ring(point.x, point.y, color, { ...ring, endRadius: ring.startRadius + (ring.endRadius - ring.startRadius) * strength });
    for (let index = 0; index < dust.count; index++) world.effects.add(new DustPuff(point.x, point.y, (index / dust.count) * TAU, CONFIG.combat.knockback.dust, dust.scale * strength));
    if (struck) world.effects.sparks(point.x, point.y, color, { ...sparks, count: Math.round(sparks.count * strength) });
    world.playHeavyImpact({ hitStop: struck ? hitStop * strength : 0, shake: { ...shake, magnitude: shake.magnitude * strength } });
  }

  renderHeavyPreview(ctx, clock, world) {
    super.renderHeavyPreview(ctx, clock, world);
    if (!this.heavy.charging) return;
    const { radius, preview, color } = this.heavy.settings;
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
}
