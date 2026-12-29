import { MOONGLASS_VIEW } from '../data/arena.js';
import { RESIDENT_RULES } from '../data/settlements.js';
import { MoonglassRenderer } from '../render/MoonglassRenderer.js';
import { ArenaRoster } from './ArenaRoster.js';

const DEPTH = 60;

export class MoonglassSystem {
  constructor(landscape) {
    this.landscape = landscape;
    this.place = landscape.moonglass;
    this.view = new MoonglassRenderer(landscape);
    this.log = null;
    this.clear();
  }

  static between([least, most]) {
    return least + Math.random() * (most - least);
  }

  clear() {
    this.near = false;
    this.time = 0;
    this.trail = [];
    this.rings = [];
    this.sight = null;
    this.glimpse = null;
    this.glimpseIn = MoonglassSystem.between(MOONGLASS_VIEW.glimpse.every);
  }

  reset(world) {
    this.clear();
    this.log = world.game.run.arena;
    this.landscape.props.filter(({ kind }) => kind === 'moonstone').forEach((stone) => {
      const marks = this.log.record(stone.boss).stars.map((earned) => (earned ? 1 : 0)).join('');
      stone.variant = [stone.sign, stone.color, marks];
    });
  }

  inView({ left, right, top, bottom }) {
    const { place } = this;
    const nearest = { x: Math.min(right, Math.max(left, place.x)), y: Math.min(bottom, Math.max(top, place.y)) };
    return place.distance(nearest) < place.pool - DEPTH;
  }

  waitsToBeSeen(world) {
    return !this.log?.seen && !world.veil && !world.isFighting() && this.inView(world.camera.visibleBounds());
  }

  update(dt, { player }) {
    this.time += dt;
    this.standHere(player);
    this.trail.push({ x: player.x, y: player.y, time: this.time });
    while (this.trail.length > 1 && this.trail[1].time <= this.time - MOONGLASS_VIEW.late) this.trail.shift();
    this.age(dt);
    this.updateGlimpse(dt, player);
  }

  age(dt) {
    this.rings.forEach((ring) => { ring.age += dt; });
    this.rings = this.rings.filter(({ age }) => age < MOONGLASS_VIEW.rings.time);
  }

  updateGlimpse(dt, player) {
    const { every, time } = MOONGLASS_VIEW.glimpse;
    if (this.glimpse) {
      this.glimpse.age += dt;
      if (this.glimpse.age >= time) this.glimpse = null;
      return;
    }
    if (this.place.distance(player) > MOONGLASS_VIEW.hum) return;
    this.glimpseIn -= dt;
    if (this.glimpseIn > 0) return;
    this.glimpseIn = MoonglassSystem.between(every);
    const shown = ArenaRoster.shown();
    if (shown.length) this.pass(shown[Math.floor(Math.random() * shown.length)], Math.random() * Math.PI * 2);
  }

  standHere(player) {
    this.near = this.place.distance(player) < this.place.reach;
  }

  pass(entry, angle) {
    this.glimpse = { entry, angle, age: 0 };
  }

  get late() {
    return this.trail[0] ?? null;
  }

  step(player, world) {
    if (!this.place.onWater(player)) return false;
    this.rings.push({ x: player.x, y: player.y + player.radius * 0.7, age: 0 });
    world.sound('moonglassStep');
    return true;
  }

  open(input, world) {
    if (!this.near || world.isFighting() || !input.wasPressed(RESIDENT_RULES.key)) return false;
    world.openBossList();
    return true;
  }

  render(ctx, world) {
    if (this.seen(world)) this.view.render(ctx, this, world);
  }

  renderFront(ctx, world) {
    if (this.seen(world)) this.view.renderLight(ctx, world.map.visuals.time, this.sight?.dimming ?? 0);
  }

  seen({ camera }) {
    const { left, right, top, bottom } = camera.visibleBounds();
    const { path, x, y } = this.place;
    const { margin, light } = MOONGLASS_VIEW;
    return right > Math.min(x, ...path.map(([px]) => px)) - margin && left < Math.max(x, ...path.map(([px]) => px)) + margin && bottom > y - light.height && top < path[0][1] + margin;
  }

  renderLabels(ctx, world, simple) {
    if (this.near && !world.isFighting()) MoonglassRenderer.label(ctx, world.player, simple);
  }
}
