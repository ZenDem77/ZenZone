import { ARENA_FLOOR, MOONGLASS_SIGHT, MOONGLASS_VIEW } from '../data/arena.js';
import { GlowDisc } from '../effects/GlowDisc.js';
import { FloorMist } from './FloorMist.js';
import { GiantShade } from './GiantShade.js';
import { MoonglassRenderer } from './MoonglassRenderer.js';
import { SeededRandom } from './SeededRandom.js';
import { Smoothness } from '../systems/Smoothness.js';

const TAU = Math.PI * 2;
const PLAIN = { deep: '#0b1026', glow: '#6d7fbf', mist: '#cfe0ff' };

export class MirrorFloor {
  constructor(map) {
    this.map = map;
    this.time = 0;
    this.look = PLAIN;
    this.calm = 0;
    this.clock = 0;
    this.staged = null;
    this.rings = [];
    this.haze = new FloorMist(map.floor);
    this.grass = { hasPlantNear: () => false, pinwheelNear: () => null };
    const random = new SeededRandom(ARENA_FLOOR.seed);
    this.stars = Array.from({ length: ARENA_FLOOR.stars.count }, () => {
      const angle = random.next() * TAU;
      const reach = Math.sqrt(random.next()) * map.floor * 1.3;
      return { x: Math.cos(angle) * reach, y: Math.sin(angle) * reach, size: random.range(0.8, 2.4), phase: random.next() * TAU };
    });
  }

  get mist() {
    return this.look.drifts ? this.haze : null;
  }

  step(player, world) {
    this.rings.push({ x: player.x, y: player.y + player.radius * 0.7, age: 0 });
    world.sound('moonglassStep');
    return true;
  }

  update(dt) {
    this.time += dt;
    this.mist?.update(dt);
    this.rings.forEach((ring) => { ring.age += dt; });
    this.rings = this.rings.filter(({ age }) => age < MOONGLASS_VIEW.rings.time);
  }

  render(ctx, camera, actors) {
    const { center, floor } = this.map;
    const view = camera.visibleBounds();
    const eye = { x: (view.left + view.right) / 2 - center.x, y: (view.top + view.bottom) / 2 - center.y };
    ctx.save();
    ctx.translate(center.x, center.y);
    this.renderAround(ctx, eye, { left: view.left - center.x, right: view.right - center.x, top: view.top - center.y, bottom: view.bottom - center.y });
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, floor, 0, TAU);
    ctx.clip();
    this.renderDepth(ctx, eye);
    this.renderReflections(ctx, actors);
    this.mist?.render(ctx, this.look.mist);
    this.renderRings(ctx);
    ctx.restore();
    this.renderRim(ctx);
    ctx.restore();
  }

  renderAround(ctx, eye, view) {
    ctx.fillStyle = '#04060f';
    ctx.fillRect(view.left, view.top, view.right - view.left, view.bottom - view.top);
    this.renderGiants(ctx);
    GlowDisc.render(ctx, 0, 0, this.map.floor * 1.25, this.look.glow, 0.5);
  }

  settle() {}

  rouse() {}

  warm() {}

  carve() {}

  renderCanopy() {}

  renderGiants(ctx) {
    const { angles, reach, tall, opacity } = ARENA_FLOOR.giants;
    const { edge, eye } = MOONGLASS_SIGHT.giants;
    angles.forEach((angle, index) => {
      ctx.save();
      ctx.translate(Math.cos(angle) * (this.map.floor + reach), Math.sin(angle) * (this.map.floor + reach) + tall * 0.3);
      GiantShade.draw(ctx, tall, { color: this.look.deep, edge, eye, opacity, fade: { from: -0.55, to: 0 }, gaze: 0.35 + 0.25 * Math.sin(this.time * 0.5 + index * 1.7) });
      ctx.restore();
    });
  }

  renderDepth(ctx, eye) {
    const { look, calm } = this;
    const { floor } = this.map;
    const { moon, stars } = ARENA_FLOOR;
    const depth = ctx.createRadialGradient(0, 0, floor * 0.1, 0, 0, floor);
    depth.addColorStop(0, look.glow);
    depth.addColorStop(1, look.deep);
    ctx.fillStyle = look.deep;
    ctx.fillRect(-floor, -floor, floor * 2, floor * 2);
    ctx.save();
    ctx.globalAlpha = 0.42;
    ctx.fillStyle = depth;
    ctx.fillRect(-floor, -floor, floor * 2, floor * 2);
    ctx.fillStyle = MOONGLASS_VIEW.colors.star;
    for (const { x, y, size, phase } of this.stars.slice(0, Math.ceil(stars.count * Smoothness.look.sparks))) {
      ctx.globalAlpha = 0.35 + 0.25 * Math.sin(this.time * 0.8 + phase);
      ctx.fillRect(x + eye.x * stars.depth, y + eye.y * stars.depth, size, size);
    }
    ctx.restore();
    const at = { x: eye.x * moon.depth, y: eye.y * moon.depth };
    GlowDisc.render(ctx, at.x, at.y, moon.radius * 1.7, look.mist, 0.22 + calm * 0.2);
    ctx.save();
    ctx.globalAlpha = moon.opacity * (0.75 + calm * 0.25);
    ctx.translate(at.x, at.y);
    this.renderMoon(ctx);
    ctx.restore();
    if (calm <= 0) return;
    ctx.save();
    ctx.globalAlpha = calm * ARENA_FLOOR.calm;
    ctx.fillStyle = look.mist;
    ctx.fillRect(-floor, -floor, floor * 2, floor * 2);
    ctx.restore();
  }

  renderMoon(ctx) {
    const { radius, edge, mark } = ARENA_FLOOR.moon;
    const { moon } = MOONGLASS_VIEW;
    const { mist, deep } = this.look;
    const face = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
    face.addColorStop(0, mist);
    face.addColorStop(edge, `${mist}d0`);
    face.addColorStop(1, `${mist}00`);
    ctx.fillStyle = face;
    ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
    ctx.globalAlpha *= mark / ARENA_FLOOR.moon.opacity;
    ctx.fillStyle = deep;
    moon.craters.forEach(([x, y, size]) => {
      ctx.beginPath();
      ctx.arc((x / moon.radius) * radius, (y / moon.radius) * radius, (size / moon.radius) * radius, 0, TAU);
      ctx.fill();
    });
  }

  renderReflections(ctx, actors) {
    if (this.staged || !Smoothness.look.glitter) return;
    const { center } = this.map;
    ctx.save();
    ctx.translate(-center.x, -center.y);
    actors.filter((actor) => actor.alive && actor.radius).forEach((actor) => {
      const place = { x: actor.x, y: actor.y + actor.radius * 1.9 };
      if (actor.renderSilhouette) MoonglassRenderer.mirrored(ctx, actor, this.clock, place, ARENA_FLOOR.reflection);
      else if (actor.paintBody) this.mirrorFoe(ctx, actor, place);
    });
    ctx.restore();
  }

  mirrorFoe(ctx, foe, { x, y }) {
    const other = foe.reflection?.(this.clock);
    if (other?.hidden) return;
    const pose = foe.animator.current(foe);
    const body = pose ? foe.animator.place(foe, pose) : { x: foe.x, y: foe.y };
    ctx.save();
    ctx.globalAlpha = ARENA_FLOOR.reflection;
    ctx.translate(x + (other?.x ?? 0), y + (other?.y ?? 0));
    ctx.scale(1, -1);
    ctx.translate(-foe.x, -foe.y);
    if (other) {
      ctx.globalAlpha = 1;
      foe.paintReflection(ctx, other, body, this.clock);
    } else foe.paintBody(ctx, pose, body, this.clock);
    ctx.restore();
  }

  renderRings(ctx) {
    const { center } = this.map;
    ctx.save();
    ctx.globalAlpha = 1 - this.calm;
    MoonglassRenderer.ripples(ctx, this.rings, center, this.look.mist);
    ctx.restore();
  }

  renderRim(ctx) {
    const { rim } = ARENA_FLOOR;
    const { floor } = this.map;
    const glow = ctx.createRadialGradient(0, 0, floor - rim.glow, 0, 0, floor);
    glow.addColorStop(0, `${this.look.mist}00`);
    glow.addColorStop(1, this.look.mist);
    ctx.save();
    ctx.globalAlpha = 0.3 + 0.06 * Math.sin(this.time);
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, floor, 0, TAU);
    ctx.arc(0, 0, floor - rim.glow, 0, TAU, true);
    ctx.fill();
    ctx.globalAlpha = 0.85;
    ctx.strokeStyle = this.look.mist;
    ctx.lineWidth = rim.width;
    ctx.beginPath();
    ctx.arc(0, 0, floor, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }
}
