import { Meal } from '../ai/Meal.js';
import { BAIT, ITEM_TEXT } from '../data/usableItems.js';
import { MeatBait } from '../entities/MeatBait.js';

const CALM = ['idle', 'returning'];
const TAU = Math.PI * 2;
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export class BaitSystem {
  constructor() {
    this.meat = null;
    this.guests = [];
    this.called = false;
  }

  get busy() {
    return this.meat !== null && this.meat.goneFor === null;
  }

  reset() {
    this.guests.forEach((enemy) => this.sendHome(enemy));
    this.meat = null;
    this.guests = [];
    this.called = false;
  }

  static spot({ player, map, water }) {
    const points = BAIT.tries.map((turn) => ({ x: player.x + Math.cos(player.aimAngle + turn) * BAIT.ahead, y: player.y + Math.sin(player.aimAngle + turn) * BAIT.ahead, radius: BAIT.clearance }));
    return points.find((point) => !map.blocksEntity(point) && !water.inWater(point)) ?? null;
  }

  place(world) {
    this.reset();
    this.meat = new MeatBait(world.player, BaitSystem.spot(world));
    world.sound('baitThrow');
    world.announce(ITEM_TEXT.bait.down);
  }

  static comes(enemy, meat, world) {
    return enemy.alive && BAIT.tiers.includes(enemy.tierId) && CALM.includes(enemy.state) && enemy.brain !== null
      && ![enemy.isAsleep, enemy.quest, enemy.called, enemy.cowering, enemy.meal].some(Boolean)
      && distance(enemy, meat) <= BAIT.range
      && (world.pathfinding.clearPath(enemy, meat, enemy.radius) || world.pathfinding.findPath(enemy, meat, enemy.radius) !== null);
  }

  call(world) {
    const { meat } = this;
    this.called = true;
    const near = world.enemies.filter((enemy) => distance(enemy, meat) <= BAIT.range).sort((a, b) => distance(a, meat) - distance(b, meat));
    for (const enemy of near) {
      if (this.guests.length === BAIT.most) break;
      if (BaitSystem.comes(enemy, meat, world)) this.guests.push(enemy);
    }
    const angles = this.guests.map((enemy) => Math.atan2(enemy.y - meat.y, enemy.x - meat.x));
    const order = this.guests.map((_, index) => index).sort((a, b) => angles[a] - angles[b]);
    order.forEach((guest, seat) => {
      const enemy = this.guests[guest];
      enemy.strayed = true;
      new Meal(enemy, meat, angles[order[0]] + (seat / order.length) * TAU, guest * BAIT.stagger);
    });
  }

  update(dt, world) {
    const { meat } = this;
    if (!meat) return;
    const airborne = !meat.landed;
    meat.update(dt);
    if (meat.gone) {
      this.meat = null;
      return;
    }
    if (airborne && meat.landed) this.land(world);
    if (!this.busy || meat.rested < BAIT.notice) return;
    if (!this.called) this.call(world);
    if (this.guests.some((enemy) => enemy.meal.disturbedBy(enemy))) this.startle(world);
    else this.dine(dt, world);
  }

  land(world) {
    const { meat } = this;
    world.sound('baitLand', { at: meat });
    world.effects.ring(meat.x, meat.y, BAIT.puff.color, BAIT.puff);
  }

  dine(dt, world) {
    const { meat, guests } = this;
    if (meat.eaten > 0 || guests.some(({ meal }) => meal.eating)) meat.eaten += dt;
    if (meat.eaten >= BAIT.eat) this.finish();
    else if (meat.eaten === 0 && (meat.rested >= BAIT.waits || guests.length === 0)) this.waste(world);
  }

  finish() {
    const { face, time } = BAIT.pleased;
    this.guests.forEach((enemy) => {
      enemy.expression.react(face, time);
      this.sendHome(enemy);
    });
    this.guests = [];
    this.meat.remove();
  }

  waste(world) {
    if (this.meat.rested < BAIT.waits) return;
    this.finish();
    world.announce(ITEM_TEXT.bait.alone);
  }

  startle(world) {
    const { player } = world;
    const { guests } = this;
    this.guests = [];
    this.meat.remove();
    for (const enemy of guests) {
      enemy.meal?.end(enemy);
      if (!enemy.alive || !CALM.includes(enemy.state)) continue;
      if (player.alive && !player.unseen?.hides(enemy) && !player.dread?.holds(enemy)) enemy.startAlert(player, world);
      else enemy.state = 'returning';
    }
  }

  sendHome(enemy) {
    enemy.meal?.end(enemy);
    if (enemy.alive && enemy.state === 'idle') enemy.state = 'returning';
  }

  render(ctx) {
    this.meat?.render(ctx);
  }
}
