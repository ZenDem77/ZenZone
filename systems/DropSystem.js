import { CONFIG } from '../data/config.js';
import { getItem, materialsFor, UPGRADE_CRYSTAL } from '../data/items.js';
import { PICKUP_COMBO } from '../data/sounds.js';
import { ITEM_DROPS } from '../data/usableItems.js';
import { BondSystem } from './BondSystem.js';
import { ItemDrop } from '../entities/ItemDrop.js';

export class DropSystem {
  constructor() {
    this.clear();
  }

  clear() {
    this.drops = [];
    this.combo = { count: 0, at: -Infinity };
  }

  static split(exp, difficulty) {
    const materials = materialsFor(difficulty);
    const result = [];
    let left = exp;
    for (const item of materials) {
      const count = Math.floor(left / item.exp + CONFIG.itemDrops.splitEpsilon);
      if (count <= 0) continue;
      result.push({ item, count });
      left -= count * item.exp;
    }
    const smallest = materials[materials.length - 1];
    if (left > 0 && Math.random() < left / smallest.exp) {
      const entry = result.find((part) => part.item === smallest);
      if (entry) entry.count++;
      else result.push({ item: smallest, count: 1 });
    }
    return result;
  }

  spawnFor(enemy, difficulty) {
    for (const { item, count } of DropSystem.split(enemy.exp, difficulty)) {
      for (let i = 0; i < count; i++) this.add(new ItemDrop(item, enemy.x, enemy.y));
    }
  }

  rollCrystal(enemy, run) {
    const { tier, chance, guaranteedAt } = UPGRADE_CRYSTAL.drop;
    if (enemy.tierId !== tier) return false;
    run.legendsSinceCrystal++;
    if (run.legendsSinceCrystal < guaranteedAt && Math.random() >= chance) return false;
    run.legendsSinceCrystal = 0;
    this.add(new ItemDrop(UPGRADE_CRYSTAL, enemy.x, enemy.y));
    return true;
  }

  rollItems(source, point) {
    ITEM_DROPS[source].filter(({ chance }) => Math.random() < chance).forEach(({ item }) => this.add(new ItemDrop(getItem(item), point.x, point.y)));
  }

  rollKill(enemy, difficulty) {
    ITEM_DROPS.kills
      .filter(({ tier, difficulties, chance }) => tier === enemy.tierId && difficulties.includes(difficulty) && Math.random() < chance)
      .forEach(({ item }) => this.add(new ItemDrop(getItem(item), enemy.x, enemy.y)));
  }

  permanentSpots() {
    const { radius } = CONFIG.itemDrops.permanentGlow;
    return this.drops.filter((drop) => drop.alive && drop.item.permanent).map(({ x, y }) => ({ x, y, radius }));
  }

  collectAll(player) {
    this.collectPermanent(player, () => true);
    this.drops = [];
  }

  collectPermanent(player, wanted = (drop) => drop.item.permanent) {
    for (const drop of this.drops) {
      if (!drop.alive || !wanted(drop)) continue;
      player.inventory.add(drop.item.id, drop.count);
      drop.collected = true;
    }
  }

  scatter(exp, point, difficulty, maxPieces) {
    const parts = DropSystem.split(exp, difficulty);
    const perPart = Math.max(1, Math.floor(maxPieces / Math.max(1, parts.length)));
    for (const { item, count } of parts) {
      const pieces = Math.min(count, perPart);
      for (let i = 0; i < pieces; i++) this.add(new ItemDrop(item, point.x, point.y, Math.floor(count / pieces) + (i < count % pieces ? 1 : 0)));
    }
  }

  add(drop) {
    this.drops.push(drop);
    this.enforceCap();
  }

  enforceCap() {
    while (this.drops.length > CONFIG.itemDrops.maxOnScreen) {
      const index = this.drops.findIndex((drop) => !drop.item.permanent);
      if (index === -1) return;
      const [oldest] = this.drops.splice(index, 1);
      const twin = this.nearestTwin(oldest);
      if (twin) twin.absorb(oldest);
    }
  }

  nearestTwin(drop) {
    let best = null;
    let bestDistance = Infinity;
    for (const other of this.drops) {
      if (other === drop || !other.alive || other.item !== drop.item) continue;
      const distance = Math.hypot(other.x - drop.x, other.y - drop.y);
      if (distance < bestDistance) {
        best = other;
        bestDistance = distance;
      }
    }
    return best;
  }

  update(dt, player, world) {
    this.drops.forEach((drop) => this.updateDrop(drop, dt, world));
    if (player?.alive) this.collect(dt, player, world);
    this.merge();
    this.drops = this.drops.filter((drop) => drop.alive);
  }

  updateDrop(drop, dt, world) {
    const fresh = drop.age === 0;
    const wasLanded = drop.landed;
    drop.update(dt, world.map);
    if (fresh) world.sound('dropPop', { at: drop });
    if (drop.landed && !wasLanded && !world.water?.splash('drop', drop, world)) world.sound('dropLand', { at: drop });
  }

  playPickup(item, world) {
    const { clock } = world.game;
    const { window, steps } = PICKUP_COMBO;
    const count = clock - this.combo.at <= window ? this.combo.count + 1 : 0;
    this.combo = { count, at: clock };
    world.sound(item.sound, { pitch: steps[Math.min(count, steps.length - 1)] });
  }

  static worth(item) {
    return item.permanent ? Infinity : item.exp;
  }

  collect(dt, player, world) {
    const { pickupPadding } = CONFIG.itemDrops;
    const range = BondSystem.pickupRange(world.game.run);
    let best = null;
    for (const drop of this.drops) {
      if (drop.popping || !drop.alive) continue;
      const hasSpace = player.inventory.space(drop.item.id) > 0;
      if (!hasSpace) {
        drop.magnetized = false;
        continue;
      }
      if (Math.hypot(player.x - drop.x, player.y - drop.y) <= range) drop.magnetized = true;
      if (!drop.magnetized) continue;
      drop.pullToward(player, dt);
      if (Math.hypot(player.x - drop.x, player.y - drop.y) > player.radius + pickupPadding) continue;
      const added = player.inventory.add(drop.item.id, drop.count);
      if (added > 0 && (!best || DropSystem.worth(drop.item) > DropSystem.worth(best))) best = drop.item;
      drop.count -= added;
      player.counters.pickups += added;
      if (drop.count <= 0) drop.collected = true;
    }
    if (best) this.playPickup(best, world);
  }

  merge() {
    const { mergeRadius } = CONFIG.itemDrops;
    for (let i = 0; i < this.drops.length; i++) {
      const drop = this.drops[i];
      if (!drop.mergeable) continue;
      for (let j = i + 1; j < this.drops.length; j++) {
        const other = this.drops[j];
        if (!other.mergeable || other.item !== drop.item) continue;
        if (Math.hypot(other.x - drop.x, other.y - drop.y) <= mergeRadius) drop.absorb(other);
      }
    }
  }

  render(ctx) {
    this.drops.forEach((drop) => drop.render(ctx));
  }
}
