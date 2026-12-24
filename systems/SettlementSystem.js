import { RESIDENTS } from '../data/residents.js';
import { RESIDENT_RULES, SETTLEMENT_RULES } from '../data/settlements.js';
import { Resident } from '../entities/Resident.js';

const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export class SettlementSystem {
  constructor(settlements) {
    this.settlements = settlements;
    this.quests = null;
    this.everyone = settlements.flatMap((settlement) => RESIDENTS.filter(({ home }) => home === settlement.id).map((spec) => new Resident(spec, settlement)));
    this.current = null;
    this.listener = null;
  }

  get residents() {
    return this.everyone.filter(({ spec }) => !spec.after || this.quests?.finished.includes(spec.after));
  }

  at(point) {
    return this.settlements.find((settlement) => settlement.contains(point)) ?? null;
  }

  reset(quests = null) {
    this.quests = quests;
    this.current = null;
    this.listener = null;
  }

  nearby(point, range = SETTLEMENT_RULES.activeRange) {
    return this.residents.filter((resident) => distance(resident, point) < range);
  }

  closest(point, range) {
    return this.nearby(point, range).sort((a, b) => distance(a, point) - distance(b, point))[0] ?? null;
  }

  residentAt(point, player) {
    return this.nearby(player, RESIDENT_RULES.clickReach).find((resident) => distance(resident, point) < resident.radius * 1.4) ?? null;
  }

  update(dt, world) {
    const { player } = world;
    const inside = this.at(player);
    player.sheltered = inside !== null;
    if (inside && inside !== this.current && inside.depth(player) > SETTLEMENT_RULES.enterDepth) {
      this.current = inside;
      world.onSettlementEntered(inside);
    }
    if (!inside) this.current = null;
    this.listener = inside ? this.closest(player, RESIDENT_RULES.reach) : null;
    this.nearby(player).forEach((resident) => resident.update(dt, world, resident === this.listener));
    if (!this.settlements.length) return;
    for (const projectile of world.projectiles) if (projectile.hits === 'player' && this.at(projectile)) projectile.alive = false;
  }
}
