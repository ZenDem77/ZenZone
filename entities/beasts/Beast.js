import { CONFIG } from '../../data/config.js';
import { BEASTS, BEAST_RULES } from '../../data/beasts.js';
import { CombatSystem } from '../../systems/CombatSystem.js';

export class Beast {
  constructor(kind, { x, y, angle = 0, endsAt = Infinity }) {
    this.kind = kind;
    this.settings = BEASTS[kind];
    this.radius = this.settings.radius;
    this.x = x;
    this.y = y;
    this.angle = angle;
    this.endsAt = endsAt;
    this.opacity = 0;
    this.stride = 0;
    this.stuckFor = 0;
    this.nextStrikeAt = -Infinity;
    this.strike = null;
    this.leap = null;
    this.path = null;
    this.repathAt = -Infinity;
    this.smoke = [];
  }

  get speed() {
    return this.settings.speed;
  }

  isDone(clock) {
    return !this.leap && clock >= this.endsAt - CONFIG.loop.timeEpsilon;
  }

  update(dt, clock, world, pack) {
    if (this.leap) {
      this.updateLeap(clock, world);
      return;
    }
    this.updateStrike(clock, world, pack);
    if (pack.prey) this.hunt(pack.prey, dt, clock, world, pack);
    else this.follow(dt, clock, world, pack);
    const { player } = pack;
    const lost = Math.hypot(player.x - this.x, player.y - this.y) > BEAST_RULES.leash || this.stuckFor > BEAST_RULES.stuckAfter;
    if (lost) pack.recall(this, world);
  }

  leapTo(point, clock, { time, height }, onLand) {
    this.strike = null;
    this.leap = { from: { x: this.x, y: this.y }, to: { x: point.x, y: point.y }, startedAt: clock, time, height, onLand };
    if (Math.hypot(point.x - this.x, point.y - this.y) > 1) this.angle = Math.atan2(point.y - this.y, point.x - this.x);
  }

  updateLeap(clock, world) {
    const { from, to, startedAt, time, onLand } = this.leap;
    const share = Math.min(1, (clock - startedAt) / time);
    this.stride += Math.hypot(to.x - from.x, to.y - from.y) * 0.02;
    this.x = from.x + (to.x - from.x) * share;
    this.y = from.y + (to.y - from.y) * share;
    if (share < 1 - CONFIG.loop.timeEpsilon) return;
    this.leap = null;
    this.path = null;
    world.map.resolveCircle(this);
    onLand(clock, world);
  }

  lift(clock) {
    if (!this.leap) return 0;
    const share = Math.min(1, Math.max(0, (clock - this.leap.startedAt) / this.leap.time));
    return Math.sin(share * Math.PI) * this.leap.height;
  }

  touch(prey) {
    return prey.radius + this.radius + this.settings.strike.reach;
  }

  hunt(prey, dt, clock, world, pack) {
    const distance = Math.hypot(prey.x - this.x, prey.y - this.y);
    const touch = this.touch(prey, pack);
    this.turnTo(Math.atan2(prey.y - this.y, prey.x - this.x), dt);
    if (distance > touch) this.travel(prey, dt, world, touch - this.settings.strike.reach * 0.6);
    else this.stuckFor = 0;
    if (distance <= touch && clock >= this.nextStrikeAt - CONFIG.loop.timeEpsilon) this.beginStrike(prey, clock, pack);
  }

  beginStrike(prey, clock, pack) {
    const { windup } = this.settings.strike;
    this.nextStrikeAt = clock + this.every(pack);
    this.strike = { prey, startedAt: clock, hitsAt: clock + windup, landed: false };
  }

  every(pack) {
    return (pack.pace[this.kind] ?? this.settings.strike.every) / pack.boost.haste;
  }

  updateStrike(clock, world, pack) {
    const { strike } = this;
    if (!strike) return;
    if (!strike.landed && clock >= strike.hitsAt - CONFIG.loop.timeEpsilon) {
      strike.landed = true;
      this.land(strike.prey, clock, world, pack);
    }
    if (clock - strike.startedAt >= this.settings.strike.duration) this.strike = null;
  }

  land(prey, clock, world, pack) {
    if (!prey.alive || Math.hypot(prey.x - this.x, prey.y - this.y) > this.touch(prey, pack) + BEAST_RULES.slack) return;
    this.hit(prey, this.settings.strike.multiplier, clock, world, pack);
    world.sound(this.settings.strike.sound, { at: this });
  }

  hit(enemy, multiplier, clock, world, pack) {
    return CombatSystem.resolveHit(pack.player, enemy, { attackType: 'beast', clock, world, multiplier: multiplier * pack.boost.damage, source: this, direction: CombatSystem.directionBetween(this, enemy) });
  }

  follow(dt, clock, world, pack) {
    const { settle } = BEAST_RULES.follow;
    const spot = pack.place(this);
    if (Math.hypot(spot.x - this.x, spot.y - this.y) > settle) {
      this.turnTo(Math.atan2(spot.y - this.y, spot.x - this.x), dt);
      this.travel(spot, dt, world, 0);
      return;
    }
    this.stuckFor = 0;
    this.turnTo(pack.player.aimAngle, dt * 0.5);
  }

  travel(goal, dt, world, stop) {
    const point = this.waypoint(goal, world);
    const dx = point.x - this.x;
    const dy = point.y - this.y;
    const distance = Math.hypot(dx, dy);
    const step = Math.min(this.speed * dt, point === goal ? Math.max(0, distance - stop) : distance);
    if (step <= 0 || distance === 0) return;
    const before = { x: this.x, y: this.y };
    this.x += (dx / distance) * step;
    this.y += (dy / distance) * step;
    world.map.resolveCircle(this);
    const moved = Math.hypot(this.x - before.x, this.y - before.y);
    this.stride += moved;
    this.stuckFor = moved < step * 0.3 ? this.stuckFor + dt : 0;
  }

  waypoint(goal, world) {
    const nav = world.footpaths;
    if (!nav || nav.clearPath(this, goal, this.radius)) {
      this.path = null;
      return goal;
    }
    if (!this.path?.length || world.game.clock >= this.repathAt) {
      this.path = nav.findPath(this, goal, this.radius) ?? [];
      this.repathAt = world.game.clock + BEAST_RULES.repath;
    }
    while (this.path.length > 1 && Math.hypot(this.path[0].x - this.x, this.path[0].y - this.y) < this.radius) this.path.shift();
    return this.path[0] ?? goal;
  }

  turnTo(angle, dt) {
    const gap = Math.atan2(Math.sin(angle - this.angle), Math.cos(angle - this.angle));
    this.angle += gap * Math.min(1, dt * BEAST_RULES.turnRate);
  }

  moveTo({ x, y }) {
    this.x = x;
    this.y = y;
    this.path = null;
    this.stuckFor = 0;
    this.strike = null;
    this.opacity = 0;
    this.smoke = [];
  }

  reachOut(clock) {
    if (!this.strike) return 0;
    const { duration, lunge } = this.settings.strike;
    return Math.sin(Math.min(1, (clock - this.strike.startedAt) / duration) * Math.PI) * lunge;
  }

  ride({ x, y, aimAngle }) {
    Object.assign(this, { x, y, angle: aimAngle, strike: null, path: null, stuckFor: 0 });
  }

  renderStrike() {}

  fade(realDt, shown) {
    this.opacity = Math.max(0, Math.min(1, this.opacity + (shown ? realDt / BEAST_RULES.fade.in : -realDt / BEAST_RULES.fade.out)));
    const { count } = BEAST_RULES.smoke;
    this.smoke.forEach((puff) => { puff.age += realDt; });
    if ((this.smoke[0]?.age ?? Infinity) < BEAST_RULES.smoke.gap) return;
    this.smoke.unshift({ x: this.x, y: this.y, age: 0 });
    this.smoke.length = Math.min(this.smoke.length, count);
  }
}
