import { SeededRandom } from '../../render/SeededRandom.js';
import { ClassSkill } from './ClassSkill.js';

export class Earthsplitter extends ClassSkill {
  constructor(settings, player) {
    super(settings, player);
    this.casts = 0;
    this.reset();
  }

  reset() {
    this.crack = null;
  }

  activate(clock, world) {
    const { player, settings } = this;
    const angle = player.aimAngle;
    player.heavy.cancel();
    player.nextAttackAt = Math.max(player.nextAttackAt, clock + settings.recovery);
    player.slam(clock, angle, settings);
    this.casts++;
    this.crack = {
      x: player.x,
      y: player.y,
      angle,
      length: this.openLength(world, angle),
      startedAt: clock,
      hit: new Set(),
      ...this.shape(new SeededRandom(this.casts)),
    };
    world.effects.ring(player.x + Math.cos(angle) * player.radius, player.y + Math.sin(angle) * player.radius, settings.color, settings.ring);
    world.camera.shake(settings.shake);
    world.sound('earthsplitter');
    this.update(0, clock, world);
  }

  openLength(world, angle) {
    const { length, probe } = this.settings;
    for (let distance = this.player.radius; distance < length; distance += probe.step) {
      if (world.map.blocksCircle({ x: this.player.x + Math.cos(angle) * distance, y: this.player.y + Math.sin(angle) * distance, radius: probe.radius })) return distance;
    }
    return length;
  }

  shape(random) {
    const { crack, rocks, width } = this.settings;
    return {
      points: Array.from({ length: crack.segments + 1 }, (_, index) => ({ at: index / crack.segments, side: index === 0 ? 0 : random.range(-crack.jitter, crack.jitter) })),
      branches: Array.from({ length: crack.branches }, (_, index) => ({
        point: 1 + Math.floor((index / crack.branches) * (crack.segments - 1)),
        lean: random.range(0.5, 1.2) * (index % 2 === 0 ? 1 : -1),
        length: random.range(crack.branchLength.min, crack.branchLength.max),
      })),
      rocks: Array.from({ length: rocks.count }, (_, index) => ({
        at: (index + random.range(0, 1)) / rocks.count,
        side: random.range(-width / 2, width / 2),
        size: random.range(rocks.size.min, rocks.size.max),
        turn: random.range(0, Math.PI * 2),
      })),
    };
  }

  front(clock) {
    return Math.min(this.crack.length, this.player.radius + Math.max(0, clock - this.crack.startedAt) * this.settings.speed);
  }

  update(dt, clock, world) {
    const { crack, settings } = this;
    if (!crack) return;
    const front = this.front(clock);
    const direction = { x: Math.cos(crack.angle), y: Math.sin(crack.angle) };
    for (const enemy of world.enemies) {
      if (!enemy.alive || crack.hit.has(enemy)) continue;
      const along = (enemy.x - crack.x) * direction.x + (enemy.y - crack.y) * direction.y;
      const across = Math.abs((enemy.y - crack.y) * direction.x - (enemy.x - crack.x) * direction.y);
      if (along < -enemy.radius || along > front + enemy.radius || across > settings.width / 2 + enemy.radius) continue;
      crack.hit.add(enemy);
      if (this.strike(enemy, settings.multiplier, clock, world) && enemy.alive) enemy.applyStagger(clock, settings.stun * enemy.controlShare);
    }
    if (clock - crack.startedAt > crack.length / settings.speed + settings.crack.hold + settings.crack.fade) this.crack = null;
  }

  renderGround(ctx, clock) {
    if (!this.crack) return;
    const { settings, crack } = this;
    const age = clock - crack.startedAt;
    const fadeAt = crack.length / settings.speed + settings.crack.hold;
    const alpha = Math.max(0, Math.min(1, 1 - (age - fadeAt) / settings.crack.fade));
    const front = this.front(clock);
    const points = crack.points.map((point) => ({ x: point.at * crack.length, y: point.side })).filter((point) => point.x <= front);
    if (points.length < 2) return;
    ctx.save();
    ctx.translate(crack.x, crack.y);
    ctx.rotate(crack.angle);
    ctx.globalAlpha = alpha;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    this.stroke(ctx, points, settings.crack.dark, settings.crack.width);
    this.stroke(ctx, points, settings.color, settings.crack.glowWidth);
    this.stroke(ctx, points, settings.core, settings.crack.glowWidth * 0.35);
    this.renderRocks(ctx, front, age);
    ctx.restore();
  }

  stroke(ctx, points, color, width) {
    const { branches } = this.crack;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    points.forEach((point, index) => (index === 0 ? ctx.moveTo(point.x, point.y) : ctx.lineTo(point.x, point.y)));
    ctx.stroke();
    ctx.lineWidth = width * 0.5;
    ctx.beginPath();
    for (const branch of branches) {
      const from = points[branch.point];
      if (!from) continue;
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(from.x + Math.cos(branch.lean) * branch.length, from.y + Math.sin(branch.lean) * branch.length);
    }
    ctx.stroke();
  }

  renderRocks(ctx, front, age) {
    const { rocks, speed } = this.settings;
    ctx.fillStyle = rocks.color;
    for (const rock of this.crack.rocks) {
      const x = rock.at * this.crack.length;
      if (x > front) continue;
      const life = Math.min(1, Math.max(0, age - x / speed) / rocks.time);
      const lift = Math.sin(life * Math.PI) * rocks.hop;
      const size = rock.size * (1 + lift / rocks.hop * 0.4);
      ctx.save();
      ctx.translate(x, rock.side * (0.5 + 0.5 * life));
      ctx.rotate(rock.turn + life * 2);
      ctx.fillRect(-size / 2, -size / 2, size, size * 0.8);
      ctx.restore();
    }
  }
}
