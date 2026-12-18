import { CONFIG } from '../data/config.js';
import { materialsFor } from '../data/items.js';
import { ItemDrop } from '../entities/ItemDrop.js';

export class DropSystem {
  constructor() {
    this.drops = [];
  }

  clear() {
    this.drops = [];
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

  add(drop) {
    this.drops.push(drop);
    this.enforceCap();
  }

  enforceCap() {
    while (this.drops.length > CONFIG.itemDrops.maxOnScreen) {
      const oldest = this.drops.shift();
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
    this.drops.forEach((drop) => drop.update(dt, world.map));
    if (player?.alive) this.collect(dt, player, world);
    this.merge();
    this.drops = this.drops.filter((drop) => drop.alive);
  }

  collect(dt, player, world) {
    const { magnetRadius, pickupPadding } = CONFIG.itemDrops;
    let picked = false;
    for (const drop of this.drops) {
      if (drop.popping || !drop.alive) continue;
      const hasSpace = player.inventory.space(drop.item.id) > 0;
      if (!hasSpace) {
        drop.magnetized = false;
        continue;
      }
      if (Math.hypot(player.x - drop.x, player.y - drop.y) <= magnetRadius) drop.magnetized = true;
      if (!drop.magnetized) continue;
      drop.pullToward(player, dt);
      if (Math.hypot(player.x - drop.x, player.y - drop.y) > player.radius + pickupPadding) continue;
      const added = player.inventory.add(drop.item.id, drop.count);
      drop.count -= added;
      player.counters.pickups += added;
      if (drop.count <= 0) drop.collected = true;
      picked = true;
    }
    if (picked) world.sound('pickup');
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
