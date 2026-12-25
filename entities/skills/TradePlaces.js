import { ClassSkill } from './ClassSkill.js';

export class TradePlaces extends ClassSkill {
  activate(clock, world, moveDirection) {
    const { player, settings } = this;
    const { beasts } = player;
    const from = { x: player.x, y: player.y };
    beasts.note(clock);
    player.heavy.cancel();
    player.forcedMove = null;
    player.dashEndsAt = clock;
    const merged = beasts.boost.merged;
    if (merged) this.slide(moveDirection, world);
    else this.swap(beasts.guardian ?? player.callGuardian(world), from, world);
    player.guard(clock, settings.invincibility);
    this.trail(from, world);
    this.slam(merged ? { x: player.x, y: player.y } : from, clock, world);
    world.sound('tradePlaces');
  }

  slide(moveDirection, world) {
    const { player, settings } = this;
    const direction = player.chooseDashDirection(moveDirection, player.aimPoint);
    player.move(direction, player.freeDistance(direction, settings.distance, world));
  }

  swap(bear, from, world) {
    const { player, settings } = this;
    if (!this.reachable(from, bear, world)) player.beasts.recall(bear, world);
    const gap = Math.hypot(bear.x - from.x, bear.y - from.y);
    const direction = gap > 1 ? { x: (bear.x - from.x) / gap, y: (bear.y - from.y) / gap } : { x: Math.cos(player.aimAngle), y: Math.sin(player.aimAngle) };
    if (gap >= settings.distance && !world.map.blocksEntity({ x: bear.x, y: bear.y, radius: player.radius })) Object.assign(player, { x: bear.x, y: bear.y });
    else player.move(direction, player.freeDistance(direction, Math.max(gap, settings.distance), world));
    bear.moveTo(from);
    bear.angle = player.aimAngle;
    world.map.resolveCircle(bear);
  }

  reachable(from, bear, world) {
    const paths = world.footpaths;
    if (!paths) return true;
    return paths.clearPath(from, bear, bear.radius) || paths.findPath(from, bear, bear.radius) !== null;
  }

  trail(from, world) {
    const { player, settings } = this;
    const { ghosts, color, ring } = settings;
    for (let index = 0; index < ghosts.count; index++) {
      const share = index / ghosts.count;
      world.effects.ghost(from.x + (player.x - from.x) * share, from.y + (player.y - from.y) * share, player.radius, color, ghosts);
    }
    world.effects.ring(player.x, player.y, color, ring);
  }

  slam(point, clock, world) {
    const { radius, multiplier, stun, landing } = this.settings;
    const stunned = (enemy) => enemy.applyStagger(clock, stun * enemy.controlShare);
    const hit = this.player.strikeCircle(point, radius, { attackType: 'skill', multiplier }, clock, world, stunned);
    this.player.markFrom(hit);
    this.player.playLanding(point, landing, 1, hit.length > 0, world);
  }
}
