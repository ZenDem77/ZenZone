import { CONFIG } from '../../data/config.js';
import { FireBlast } from '../../effects/mage/FireBlast.js';
import { FireWallArt } from '../../effects/mage/FireWallArt.js';
import { CombatSystem } from '../../systems/CombatSystem.js';
import { ClassSkill } from './ClassSkill.js';

export class Wildfire extends ClassSkill {
  constructor(settings, player) {
    super(settings, player);
    this.reset();
  }

  reset() {
    this.wall = null;
  }

  aimShape(world) {
    const { castRange, length, thickness } = this.settings;
    return { ...this.player.castPoint(castRange, world), length, width: thickness, across: true };
  }

  activate(clock, world) {
    const { player, settings } = this;
    const { x, y } = player.castPoint(settings.castRange, world);
    const angle = player.aimAngle + Math.PI / 2;
    const [far, near] = [1, -1].map((side) => this.reach({ x, y }, angle, side, world));
    this.raise({ x, y, angle, near: -near, far }, clock, settings.duration);
    world.effects.ring(player.x, player.y, settings.color, settings.ring);
    world.playHeavyImpact({ shake: settings.shake });
    world.sound('wildfire', { at: this.wall });
  }

  raise(place, clock, left, wait = 0) {
    this.wall = { ...place, endsAt: clock + left, startedAt: clock + left - this.settings.duration, nextAt: clock + wait, art: new FireWallArt(place, this.settings) };
  }

  reach({ x, y }, angle, side, world) {
    const { length, probe, thickness } = this.settings;
    for (let share = probe; share <= length / 2; share += probe) {
      const point = { x: x + Math.cos(angle) * share * side, y: y + Math.sin(angle) * share * side, radius: thickness / 4 };
      if (world.map.blocksCircle(point)) return share - probe;
    }
    return length / 2;
  }

  distanceTo({ x, y }) {
    const { wall } = this;
    const dx = x - wall.x;
    const dy = y - wall.y;
    const along = Math.min(wall.far, Math.max(wall.near, dx * Math.cos(wall.angle) + dy * Math.sin(wall.angle)));
    return Math.hypot(dx - Math.cos(wall.angle) * along, dy - Math.sin(wall.angle) * along);
  }

  within(world, reach) {
    return world.enemies.filter((enemy) => enemy.alive && CombatSystem.anyPart(enemy, (part) => this.distanceTo(part) < reach + part.radius));
  }

  update(dt, clock, world) {
    const { wall, settings } = this;
    if (!wall) return;
    const { timeEpsilon } = CONFIG.loop;
    while (this.wall === wall && clock >= wall.nextAt - timeEpsilon && wall.nextAt < wall.endsAt - timeEpsilon) {
      wall.nextAt += settings.interval;
      this.within(world, settings.thickness / 2).forEach((enemy) => {
        if (this.strike(enemy, settings.tickMultiplier, clock, world)) this.player.elements.add(enemy, 1, world);
      });
    }
    if (clock >= wall.endsAt - timeEpsilon) this.reset();
  }

  onLightning(point, radius, clock, world) {
    const { wall, settings } = this;
    if (!wall || this.distanceTo(point) > radius + settings.thickness / 2) return;
    const caught = this.within(world, settings.blastRadius);
    const ends = [wall.near, wall.far].map((along) => ({ x: wall.x + Math.cos(wall.angle) * along, y: wall.y + Math.sin(wall.angle) * along }));
    this.wall = null;
    const blasts = Math.max(2, Math.round((wall.far - wall.near) / settings.blastGap));
    for (let index = 0; index <= blasts; index++) {
      const share = index / blasts;
      const spot = { x: ends[0].x + (ends[1].x - ends[0].x) * share, y: ends[0].y + (ends[1].y - ends[0].y) * share };
      world.effects.add(new FireBlast(spot, settings.blastRadius, this.player.elements.rules.colors, Math.abs(share - 0.5) * settings.blastSpread));
    }
    caught.forEach((enemy) => CombatSystem.resolveHit(this.player, enemy, { attackType: 'skill', clock, world, multiplier: settings.blastMultiplier, source: wall, direction: CombatSystem.directionBetween(wall, enemy) }));
    world.playHeavyImpact({ hitStop: caught.length > 0 ? settings.hitStop : 0, shake: settings.blastShake });
    world.sound('wildfireBlast', { at: wall });
  }

  saveBuff(clock) {
    if (!this.wall) return null;
    const { x, y, angle, near, far, endsAt, nextAt } = this.wall;
    return { left: Math.max(0, endsAt - clock), place: { x, y, angle, near, far, wait: Math.max(0, nextAt - clock) } };
  }

  restoreBuff({ left, place: { wait = 0, ...place } }, clock) {
    const half = this.settings.length / 2;
    if (left <= 0 || !['x', 'y', 'angle', 'near', 'far'].every((key) => key in place)) return;
    this.raise({ ...place, near: Math.max(-half, Math.min(0, place.near)), far: Math.min(half, Math.max(0, place.far)) }, clock, Math.min(left, this.settings.duration), Math.min(this.settings.interval, Math.max(0, wait)));
  }

  renderGround(ctx, clock) {
    this.wall?.art.renderGround(ctx, clock - this.wall.startedAt, this.wall.endsAt - clock);
  }

  render(ctx, clock) {
    this.wall?.art.render(ctx, clock - this.wall.startedAt, this.wall.endsAt - clock);
  }
}
