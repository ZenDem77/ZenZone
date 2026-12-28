import { CONFIG } from '../data/config.js';
import { SeededRandom } from '../render/SeededRandom.js';
import { Bird } from '../entities/Bird.js';
import { Critters } from '../effects/Critters.js';
import { FishLeap } from '../effects/FishLeap.js';

export class WildlifeSystem {
  constructor(map, water) {
    this.map = map;
    this.water = water;
    const { wildlife } = map.landscape;
    const random = new SeededRandom(CONFIG.mapVisuals.mapSeed).fork(this.settings.seed);
    this.colors = this.settings.birds.colors[map.grade];
    this.flocks = this.createFlocks(random, wildlife);
    this.critters = new Critters(wildlife.critters);
    this.lakes = water.ponds.filter((pond) => !pond.flows);
    this.travelers = [];
    this.leaps = [];
    this.travelIn = this.between(this.settings.flyover.every);
    this.leapIn = this.between(this.settings.fish.every);
  }

  get settings() {
    return CONFIG.wildlife;
  }

  between([min, max]) {
    return min + Math.random() * (max - min);
  }

  createFlocks(random, { flocks, birds }) {
    const { spread, edge, tries } = this.settings.flock;
    const { width, height } = this.map;
    const list = [];
    for (let attempt = 0; attempt < flocks * tries && list.length < flocks; attempt++) {
      const spot = { x: random.range(edge, width - edge), y: random.range(edge, height - edge) };
      const open = !this.map.blocksCircle({ ...spot, radius: spread }) && !this.water.ponds.some((pond) => pond.contains(spot, spread));
      const alone = list.every((flock) => Math.hypot(flock.x - spot.x, flock.y - spot.y) > this.settings.flock.gap);
      if (!open || !alone) continue;
      const count = random.int(...birds);
      list.push({ ...spot, away: 0, birds: Array.from({ length: count }, () => new Bird(spot.x + random.range(-spread, spread), spot.y + random.range(-spread, spread) * 0.6, random.pick(this.colors))) });
    }
    return list;
  }

  threat(flock, world) {
    const { playerRadius, enemyRadius } = this.settings.flock;
    const near = (source, radius) => Math.hypot(source.x - flock.x, source.y - flock.y) < radius;
    if (near(world.player, playerRadius)) return world.player;
    return world.nearEnemies().find((enemy) => enemy.state !== 'idle' && near(enemy, enemyRadius)) ?? null;
  }

  update(dt, world) {
    this.flocks.forEach((flock) => this.updateFlock(flock, dt, world));
    this.updateFlyover(dt, world);
    this.updateFish(dt, world);
    const view = world.camera.visibleBounds();
    this.critters.update(dt, view, world.player);
  }

  updateFlock(flock, dt, world) {
    const { returnAfter, returnDistance } = this.settings.flock;
    const distance = Math.hypot(world.player.x - flock.x, world.player.y - flock.y);
    if (flock.away > 0) {
      flock.away += dt;
      if (flock.away < this.settings.flock.airTime) flock.birds.forEach((bird) => bird.update(dt));
      if (flock.away < returnAfter || distance < returnDistance) return;
      flock.away = 0;
      flock.birds.forEach((bird) => bird.settle());
      return;
    }
    if (distance > returnDistance) return;
    flock.birds.forEach((bird) => bird.update(dt));
    const threat = this.threat(flock, world);
    if (threat) this.startle(flock, threat, world);
  }

  startle(flock, threat, world) {
    const { scatter, stagger } = this.settings.flock;
    flock.away = Number.MIN_VALUE;
    const angle = Math.atan2(flock.y - threat.y, flock.x - threat.x);
    flock.birds.forEach((bird) => bird.takeOff(angle + (Math.random() - 0.5) * scatter, Math.random() * stagger));
    world.sound('birdFlutter', { at: flock });
    world.sound('birdStartle', { at: flock });
  }

  flee(lake, player, { reach, count, out, spread, stagger, near }, world) {
    this.flocks.filter((flock) => flock.away === 0 && Math.hypot(flock.x - lake.x, flock.y - lake.y) < reach).forEach((flock) => this.startle(flock, lake, world));
    if (Math.hypot(player.x - lake.x, player.y - lake.y) > lake.maxRadius + near) return;
    const side = Math.atan2(player.y - lake.y, player.x - lake.x) + (Math.random() < 0.5 ? -1 : 1) * spread;
    const total = Math.round(this.between(count));
    for (let index = 0; index < total; index++) {
      const at = side + (Math.random() - 0.5) * 0.5;
      const away = lake.radiusAt(at) + out * (1 + Math.random());
      const bird = new Bird(lake.x + Math.cos(at) * away, lake.y + Math.sin(at) * away, this.colors[index % this.colors.length]);
      bird.takeOff(at + (Math.random() - 0.5) * 0.8, Math.random() * stagger);
      this.travelers.push(bird);
    }
    const from = { x: lake.x + Math.cos(side) * lake.radiusAt(side), y: lake.y + Math.sin(side) * lake.radiusAt(side) };
    world.sound('birdFlutter', { at: from });
    world.sound('birdStartle', { at: from });
  }

  updateFlyover(dt, world) {
    const { every, count, gap, height } = this.settings.flyover;
    const view = world.camera.visibleBounds();
    const { margin } = this.settings.flyover;
    this.travelers.forEach((bird) => bird.update(dt));
    this.travelers = this.travelers.filter((bird) => bird.flight.age < this.settings.flyover.lifetime);
    this.travelIn -= dt;
    if (this.travelIn > 0) return;
    this.travelIn = this.between(every);
    const right = Math.random() < 0.5;
    const angle = (right ? 0 : Math.PI) + (Math.random() - 0.5) * 0.7;
    const lead = { x: right ? view.left - margin : view.right + margin, y: view.top + Math.random() * (view.bottom - view.top) + height };
    const color = this.colors[Math.floor(Math.random() * this.colors.length)];
    const total = Math.round(this.between(count));
    for (let index = 0; index < total; index++) {
      const row = Math.ceil(index / 2);
      const bird = new Bird(lead.x - Math.sign(Math.cos(angle)) * row * gap, lead.y + (index % 2 ? 1 : -1) * row * gap * 0.6, color);
      bird.takeOff(angle, 0, height);
      bird.flight.speed = this.settings.flyover.speed;
      this.travelers.push(bird);
    }
  }

  updateFish(dt, world) {
    const { every, near, reach, depth, colors } = this.settings.fish;
    for (const leap of this.leaps) {
      leap.update(dt);
      if (!leap.alive) world.water.splash('fish', leap.to, null);
    }
    this.leaps = this.leaps.filter((leap) => leap.alive);
    this.leapIn -= dt;
    if (this.leapIn > 0) return;
    this.leapIn = this.between(every);
    const { player } = world;
    const lake = this.lakes.find((pond) => Math.hypot(pond.x - player.x, pond.y - player.y) < pond.maxRadius + near);
    if (!lake || (lake.lair && world.lair?.fishDown)) return;
    const random = new SeededRandom(Math.floor(Math.random() * 1e9));
    const from = lake.innerPoint(random, 1, depth);
    const angle = Math.random() * Math.PI * 2;
    const to = { x: from.x + Math.cos(angle) * reach, y: from.y + Math.sin(angle) * reach * 0.5 };
    if (!lake.contains(to, -depth / 2) || Math.hypot(player.x - from.x, player.y - from.y) < reach) return;
    this.leaps.push(new FishLeap(from, to, colors[Math.floor(Math.random() * colors.length)]));
    world.water.splash('fish', from, null);
    world.sound('fishJump', { at: from });
  }

  get grounded() {
    return this.flocks.filter((flock) => flock.away < this.settings.flock.airTime).flatMap((flock) => flock.birds);
  }

  static inView({ x, y, height }, view) {
    return x > view.left - 40 && x < view.right + 40 && y > view.top - 40 && y - height < view.bottom + 40;
  }

  renderGround(ctx, view) {
    this.leaps.forEach((leap) => leap.render(ctx));
    [...this.grounded, ...this.travelers].filter((bird) => WildlifeSystem.inView(bird, view)).forEach((bird) => bird.renderShadow(ctx));
    this.grounded.filter((bird) => !bird.airborne && WildlifeSystem.inView(bird, view)).forEach((bird) => bird.render(ctx));
  }

  renderSky(ctx, view) {
    this.critters.render(ctx, view, this.map);
    [...this.grounded.filter((bird) => bird.airborne), ...this.travelers].filter((bird) => WildlifeSystem.inView(bird, view)).forEach((bird) => bird.render(ctx));
  }
}
