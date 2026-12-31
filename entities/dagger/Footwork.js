import { CONFIG } from '../../data/config.js';
import { DAGGER_ATTACK } from '../../data/dagger/combat.js';

const EPSILON = CONFIG.loop.timeEpsilon;
const RADIANS = Math.PI / 180;
const { gap, side: SIDE, turns: TURNS, probe: PROBE } = DAGGER_ATTACK.stand;

export class Footwork {
  static standoff(player, target) {
    return target.radius + player.radius + gap;
  }

  static front(player, target) {
    return Math.atan2(player.y - target.y, player.x - target.x);
  }

  static free(player, spot, world, wades = false, from = null) {
    const body = { x: spot.x, y: spot.y, radius: player.radius };
    if (world.map.blocksEntity(body)) return false;
    if (!wades && world.water.inWater(body)) return false;
    return !(world.map.sanctuaries ?? []).some((zone) => Footwork.enters(body, zone, from));
  }

  static enters(body, zone, from) {
    const away = Footwork.away(body, zone);
    if (away >= body.radius) return false;
    return !from || away < Math.min(body.radius, Footwork.away(from, zone)) - EPSILON || away === 0;
  }

  static away({ x, y }, zone) {
    const closestX = Math.min(Math.max(x, zone.x), zone.x + zone.width);
    const closestY = Math.min(Math.max(y, zone.y), zone.y + zone.height);
    return Math.hypot(x - closestX, y - closestY);
  }

  static wades(player, target, world) {
    return world.water.inWater(player) || Boolean(target && world.water.inWater(target));
  }

  static along(player, goal, world, wades) {
    const distance = Math.hypot(goal.x - player.x, goal.y - player.y);
    let reached = { x: player.x, y: player.y };
    for (let done = Math.min(PROBE, distance); distance > 0; done = Math.min(distance, done + PROBE)) {
      const spot = { x: player.x + ((goal.x - player.x) / distance) * done, y: player.y + ((goal.y - player.y) / distance) * done };
      if (!Footwork.free(player, spot, world, wades, player)) return { spot: reached, whole: false };
      reached = spot;
      if (done >= distance) break;
    }
    return { spot: reached, whole: true };
  }

  static land(player, target, angle, world) {
    const reach = Footwork.standoff(player, target);
    const wades = Footwork.wades(player, target, world);
    for (const turn of TURNS) {
      const at = angle + turn * RADIANS;
      const spot = { x: target.x + Math.cos(at) * reach, y: target.y + Math.sin(at) * reach };
      if (Footwork.along(player, spot, world, wades).whole) return spot;
    }
    return null;
  }

  static beside(player, target, side, world, front = Footwork.front(player, target)) {
    return Footwork.land(player, target, front - side * SIDE * RADIANS, world);
  }

  static behind(player, target, world) {
    const back = Number.isFinite(target.angle) ? target.angle + Math.PI : Footwork.front(player, target) + Math.PI;
    return Footwork.land(player, target, back, world);
  }

  static toward(player, target, most, world) {
    const front = Footwork.front(player, target);
    const distance = Math.min(most, Math.max(0, Math.hypot(target.x - player.x, target.y - player.y) - Footwork.standoff(player, target)));
    return Footwork.ahead(player, front + Math.PI, distance, world, Footwork.wades(player, target, world));
  }

  static ahead(player, angle, distance, world, wades = world.water.inWater(player)) {
    return Footwork.along(player, { x: player.x + Math.cos(angle) * distance, y: player.y + Math.sin(angle) * distance }, world, wades).spot;
  }
}
