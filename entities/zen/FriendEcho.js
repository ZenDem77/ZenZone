import { DUNGEON_TIERS } from '../../data/enemies.js';
import { FriendArt } from '../../render/zen/FriendArt.js';
import { DungeonSpawner } from '../../systems/DungeonSpawner.js';

const TAU = Math.PI * 2;
const SPOTS = 24;
const DONE = ['recovery', 'staggered'];

export class FriendEcho {
  constructor(boss, call, settings, world) {
    this.settings = settings;
    this.from = call.from;
    this.move = call.move;
    this.age = 0;
    this.performed = false;
    this.struckAt = null;
    this.friend = DungeonSpawner.create(call.id, FriendEcho.spotFor(call, settings, boss, world), boss.level, world.game.run);
    this.friend.answerTo(boss);
    this.friend.faceToward(world.player);
  }

  static spotFor({ id, distance }, { margin, clearance }, boss, { player, map }) {
    const { radius } = DUNGEON_TIERS[id];
    const room = { side: radius + margin.side, top: radius + margin.top, bottom: radius + margin.bottom };
    const from = Math.random() * TAU;
    const spots = Array.from({ length: SPOTS }, (_, index) => {
      const angle = from + (index / SPOTS) * TAU;
      return map.inset({ x: player.x + Math.cos(angle) * distance, y: player.y + Math.sin(angle) * distance }, room);
    });
    const score = (spot) => Math.min(clearance, Math.hypot(spot.x - boss.x, spot.y - boss.y)) + Math.min(distance, Math.hypot(spot.x - player.x, spot.y - player.y));
    return spots.reduce((best, spot) => (score(spot) > score(best) ? spot : best));
  }

  get landed() {
    return this.struckAt !== null && this.friend.hazards.every((hazard) => hazard.landed !== false);
  }

  get alive() {
    return this.struckAt === null || this.age < this.struckAt + this.settings.fade || this.friend.hazards.length > 0;
  }

  get arrival() {
    return this.age / this.settings.appear;
  }

  get parting() {
    return this.struckAt === null ? 0 : (this.age - this.struckAt) / this.settings.fade;
  }

  get presence() {
    return Math.max(0, Math.min(1, this.arrival ** 2, 1 - this.parting));
  }

  goldHitIn(player) {
    return this.friend.goldHitIn(player);
  }

  update(step, clock, world) {
    const { friend } = this;
    const scale = world.timeScale(clock);
    this.age += step;
    if (this.struckAt !== null) this.linger(step, clock, world);
    else if (this.performed) {
      friend.update(step / scale, clock, world);
      if (DONE.includes(friend.state)) this.struckAt = this.age;
    } else this.arrive(step, world);
    friend.presence = this.presence;
  }

  arrive(step, world) {
    const { friend } = this;
    friend.time += step;
    friend.faceToward(world.player);
    friend.expression.update(world.player);
    if (this.age < this.settings.appear) return;
    this.performed = true;
    friend.brain.sense(world.player);
    friend.perform(this.move, 0, world);
  }

  linger(step, clock, world) {
    const { friend } = this;
    friend.time += step;
    friend.hazards.forEach((hazard) => hazard.update(step, clock, world));
    friend.hazards = friend.hazards.filter((hazard) => hazard.alive);
  }

  render(ctx, clock) {
    const { friend, from, arrival, parting } = this;
    if (this.presence > 0) friend.render(ctx, clock);
    else friend.hazards.forEach((hazard) => hazard.render(ctx, clock));
    if (arrival < 1) FriendArt.flight(ctx, from, friend, arrival);
    if (parting > 0) FriendArt.farewell(ctx, friend, parting);
  }

  renderLabels(ctx) {
    FriendArt.name(ctx, this.friend, this.presence);
  }
}
