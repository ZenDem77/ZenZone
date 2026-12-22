import { CONFIG } from '../data/config.js';
import { WaterRipple } from '../effects/WaterRipple.js';
import { WaterWake } from '../effects/WaterWake.js';
import { WaterDroplet } from '../effects/WaterDroplet.js';
import { WetMark } from '../effects/WetMark.js';

export class WaterInteraction {
  constructor(water) {
    this.water = water;
    this.clear();
  }

  get settings() {
    return CONFIG.water.interaction;
  }

  clear() {
    this.surface = [];
    this.droplets = [];
    this.marks = [];
    this.nextDrop = null;
  }

  static between([min, max]) {
    return min + Math.random() * (max - min);
  }

  addSurface(effect) {
    this.surface.push(effect);
    const { maxSurface } = this.settings;
    if (this.surface.length > maxSurface) this.surface.splice(0, this.surface.length - maxSurface);
  }

  ripple(point, pond, scale = 1, delay = 0) {
    this.addSurface(new WaterRipple(point.x, point.y, pond, this.settings.ripple, { scale, delay }));
  }

  soundPitch(radius) {
    const { referenceRadius, minPitch, maxPitch } = this.settings;
    return Math.min(maxPitch, Math.max(minPitch, Math.sqrt(referenceRadius / radius)));
  }

  spray(point, count, scale, angle = null, arc = Math.PI * 2) {
    const { droplets, maxDroplets } = this.settings;
    for (let i = 0; i < count && this.droplets.length < maxDroplets; i++) {
      const direction = angle === null ? (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.6 : angle + (Math.random() - 0.5) * arc;
      this.droplets.push(new WaterDroplet(point.x, point.y, direction, droplets, scale));
    }
  }

  splash(kind, point, world, radius = this.settings.referenceRadius) {
    const pond = this.water.pondAt(point);
    if (!pond) return false;
    const { rings, ringGap, droplets, scale, sound } = this.settings.splashes[kind];
    const size = scale * Math.sqrt(radius / this.settings.referenceRadius);
    for (let ring = 0; ring < rings; ring++) this.ripple(point, pond, size * (1 - ring * 0.2), ring * ringGap);
    this.spray(point, droplets, size);
    world?.sound(sound, { at: point, pitch: this.soundPitch(radius) });
    return true;
  }

  enter(entity, state, world) {
    this.splash(state.speed >= this.settings.rushSpeed ? 'plunge' : 'enter', entity, world, entity.radius);
    state.rushing = state.speed >= this.settings.rushSpeed;
    state.wake = 0;
    state.idle = 0;
  }

  leave(entity, state, world) {
    this.spray(entity, this.settings.leaveDroplets, 1, state.angle, Math.PI);
    state.wet = 1;
    state.marked = 0;
    world?.sound('waterExit', { at: entity, pitch: this.soundPitch(entity.radius) });
  }

  track(entity, state, dt) {
    const from = state.last ?? entity;
    const dx = entity.x - from.x;
    const dy = entity.y - from.y;
    const moved = Math.hypot(dx, dy);
    state.last = { x: entity.x, y: entity.y };
    state.moved = moved > this.settings.maxStep ? 0 : moved;
    state.speed = dt > 0 ? state.moved / dt : 0;
    if (state.moved > 0) state.angle = Math.atan2(dy, dx);
  }

  wade(entity, state, dt, world) {
    const { wake, rushSpeed, rushDroplets, idleEvery, idleScale, walkSpeed, enemyStride } = this.settings;
    const rushing = state.speed >= rushSpeed;
    if (rushing && !state.rushing) world?.sound('waterRush', { at: entity, pitch: this.soundPitch(entity.radius) });
    state.rushing = rushing;
    const pond = this.water.pondAt(entity);
    if (state.speed < walkSpeed) {
      state.idle -= dt;
      if (state.idle > 0) return;
      state.idle = idleEvery;
      this.ripple(entity, pond, idleScale * Math.sqrt(entity.radius / this.settings.referenceRadius));
      return;
    }
    state.wake += state.moved;
    state.stride = (state.stride ?? 0) + state.moved;
    if (entity !== world?.player && state.stride >= enemyStride) {
      state.stride = 0;
      world?.sound('stepWater', { at: entity, pitch: this.soundPitch(entity.radius) });
    }
    if (state.wake < wake.every) return;
    state.wake = 0;
    this.addSurface(new WaterWake(entity.x, entity.y, pond, state.angle, entity.radius, rushing ? wake.rushStrength : 1, wake));
    if (rushing) this.spray(entity, rushDroplets, 1, state.angle + Math.PI, Math.PI);
  }

  drip(entity, state, dt) {
    const { wet } = this.settings;
    state.wet = Math.max(0, state.wet - dt / wet.time);
    state.marked += state.moved;
    if (state.marked < wet.every || state.wet <= 0) return;
    state.marked = 0;
    state.foot = -(state.foot ?? 1);
    const side = state.angle + (Math.PI / 2) * state.foot;
    this.marks.push(new WetMark(entity.x + Math.cos(side) * wet.stance, entity.y + Math.sin(side) * wet.stance, state.angle, state.wet, wet.mark));
  }

  skim(projectile, dt) {
    const pond = this.water.pondAt(projectile);
    if (!pond) return;
    const { skim } = this.settings;
    projectile.skimmed = (projectile.skimmed ?? skim.every) + Math.hypot(projectile.vx, projectile.vy) * dt;
    if (projectile.skimmed < skim.every) return;
    projectile.skimmed = 0;
    this.ripple(projectile, pond, skim.scale);
  }

  updateAmbient(realDt, world) {
    const { every, range, scale } = this.settings.pondDrop;
    this.nextDrop ??= WaterInteraction.between(every);
    this.nextDrop -= realDt;
    if (this.nextDrop > 0) return;
    this.nextDrop = null;
    const { player } = world;
    const pond = this.water.ponds.find((entry) => Math.hypot(entry.x - player.x, entry.y - player.y) < range);
    if (!pond) return;
    const angle = Math.random() * Math.PI * 2;
    const distance = Math.sqrt(Math.random()) * pond.minRadius * 0.8;
    const point = { x: pond.x + Math.cos(angle) * distance, y: pond.y + Math.sin(angle) * distance };
    this.ripple(point, pond, scale);
    world.sound('pondDrop', { at: point });
  }

  updateEffects(realDt) {
    [...this.surface, ...this.droplets, ...this.marks].forEach((effect) => effect.update(realDt));
    for (const droplet of this.droplets) {
      if (droplet.alive) continue;
      const pond = this.water.pondAt(droplet.landing);
      if (pond) this.ripple(droplet.landing, pond, this.settings.landScale);
    }
    this.surface = this.surface.filter((effect) => effect.alive);
    this.droplets = this.droplets.filter((effect) => effect.alive);
    this.marks = this.marks.filter((effect) => effect.alive);
  }

  renderSurface(ctx) {
    for (const pond of new Set(this.surface.map((effect) => effect.pond))) {
      ctx.save();
      pond.trace(ctx, 0);
      ctx.clip();
      this.surface.filter((effect) => effect.pond === pond).forEach((effect) => effect.render(ctx));
      ctx.restore();
    }
  }

  renderMarks(ctx) {
    ctx.save();
    this.marks.forEach((mark) => mark.render(ctx));
    ctx.restore();
  }

  renderSpray(ctx) {
    this.droplets.forEach((droplet) => droplet.render(ctx));
  }
}
