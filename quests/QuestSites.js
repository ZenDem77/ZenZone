import { CONFIG } from '../data/config.js';
import { ENEMY_SPAWNS } from '../data/enemies.js';
import { QUEST_RULES } from '../data/quests.js';
import { GateSystem } from '../systems/GateSystem.js';

const TAU = Math.PI * 2;
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export class QuestSites {
  static isOpen(world, point, radius) {
    const { map, settlements } = world;
    if (point.x < radius || point.y < radius || point.x > map.width - radius || point.y > map.height - radius) return false;
    if (settlements?.at(point) || map.ponds.some((pond) => pond.contains(point, pond.shoreWidth + radius))) return false;
    return !map.blocksCircle({ ...point, radius });
  }

  static isClear(world, point) {
    return QuestSites.isOpen(world, point, QUEST_RULES.site.clearance) && !GateSystem.isHidden(point, world.map.landscape.props);
  }

  static isFree(world, point) {
    const { gateGap, campGap, legendGap, questGap } = QUEST_RULES.site;
    const { gates, quests } = world.game.run;
    if (!QuestSites.isClear(world, point) || world.spawner.isReserved(point)) return false;
    if (world.camps.camps.some((camp) => distance(camp, point) < campGap)) return false;
    if (gates.open.some((gate) => distance(gate, point) < gateGap)) return false;
    if (quests.active.some(({ site }) => site && distance(site, point) < questGap)) return false;
    if (world.spawner.corners().some((corner) => distance(corner, point) < legendGap)) return false;
    return distance(world.entrance, point) >= ENEMY_SPAWNS.bossEntranceExclusion;
  }

  static far(world, origin, [min, max] = QUEST_RULES.site.distance) {
    for (let attempt = 0; attempt < QUEST_RULES.site.attempts; attempt++) {
      const angle = Math.random() * TAU;
      const reach = min + Math.random() * (max - min);
      const point = { x: Math.round(origin.x + Math.cos(angle) * reach), y: Math.round(origin.y + Math.sin(angle) * reach) };
      if (QuestSites.isFree(world, point)) return point;
    }
    const { clearance } = QUEST_RULES.site;
    return world.spawner.findOpenPosition({ radius: clearance }, world.player, 0) ?? { ...world.map.center };
  }

  static near(world, center, [min, max], radius, angle = Math.random() * TAU, spread = Math.PI) {
    const pad = radius + CONFIG.pathfinding.attackClearance;
    for (let attempt = 0; attempt < QUEST_RULES.tries; attempt++) {
      const direction = angle + (Math.random() * 2 - 1) * spread;
      const reach = min + Math.random() * (max - min);
      const point = { x: center.x + Math.cos(direction) * reach, y: center.y + Math.sin(direction) * reach };
      if (QuestSites.isOpen(world, point, pad)) return point;
    }
    return { x: center.x + Math.cos(angle) * min, y: center.y + Math.sin(angle) * min };
  }
}
