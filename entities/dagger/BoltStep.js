import { DOMAIN_STEP } from '../../data/dagger/domain.js';
import { Footwork } from './Footwork.js';

const RADIANS = Math.PI / 180;

export class BoltStep {
  static standoff(player, target) {
    return target.radius + player.radius + DOMAIN_STEP.past;
  }

  static covers({ center, settings }, { radius }, { x, y }) {
    return Math.hypot(x - center.x, y - center.y) <= settings.radius - radius;
  }

  static across(player, target, domain, world, bend = DOMAIN_STEP.turn) {
    const reach = BoltStep.standoff(player, target);
    const wades = Footwork.wades(player, target, world);
    const through = Footwork.front(player, target) + Math.PI + bend * RADIANS;
    for (const turn of DOMAIN_STEP.turns) {
      const angle = through + turn * RADIANS;
      const spot = { x: target.x + Math.cos(angle) * reach, y: target.y + Math.sin(angle) * reach };
      if (BoltStep.covers(domain, player, spot) && Footwork.along(player, spot, world, wades).whole) return spot;
    }
    return null;
  }

  static beyond(player, target) {
    const angle = Footwork.front(player, target) + Math.PI;
    const reach = BoltStep.standoff(player, target);
    return { x: target.x + Math.cos(angle) * reach, y: target.y + Math.sin(angle) * reach };
  }
}
