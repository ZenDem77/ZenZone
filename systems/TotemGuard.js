import { TOTEM, TOTEM_BREAK } from '../data/items.js';
import { TotemBreak } from '../effects/TotemBreak.js';
import { TitleEffect } from './TitleEffect.js';

export class TotemGuard {
  constructor(player) {
    this.player = player;
    this.readyAt = -Infinity;
    this.off = false;
  }

  get held() {
    return this.player.inventory.count(TOTEM.id);
  }

  canBreak(clock, world) {
    if (this.off || this.held === 0) return false;
    return world?.boss ? !world.boss.totemSpent : clock >= this.readyAt;
  }

  survive(amount, clock, world) {
    if (amount < this.player.hp || !this.canBreak(clock, world)) return amount;
    this.shatter(clock, world);
    return 0;
  }

  shatter(clock, world) {
    const { player } = this;
    const { share, guard, rest, color, ring, sparks, shake, stop } = TOTEM_BREAK;
    player.inventory.remove(TOTEM.id);
    this.readyAt = clock + rest;
    if (world?.boss) world.boss.totemSpent = true;
    player.hp = player.maxHp * share;
    player.guard(clock, guard);
    player.showFeedback(TOTEM.name, color, clock);
    if (!world) return;
    this.push(world);
    world.sound('totemBreak');
    world.effects.ring(player.x, player.y, color, ring);
    world.effects.sparks(player.x, player.y, color, sparks);
    world.effects.add(new TotemBreak(player));
    world.camera?.shake(shake);
    world.game?.time?.play([{ type: 'stop', duration: stop }]);
  }

  push({ enemies }) {
    const { player } = this;
    const { reach, knockback } = TOTEM_BREAK;
    for (const enemy of enemies ?? []) {
      const gap = Math.hypot(enemy.x - player.x, enemy.y - player.y);
      if (!enemy.alive || TitleEffect.isBoss(enemy) || gap > reach + enemy.radius) continue;
      enemy.applyKnockback(gap > 0 ? { x: (enemy.x - player.x) / gap, y: (enemy.y - player.y) / gap } : { x: 1, y: 0 }, knockback);
    }
  }

  status(clock, world) {
    if (this.off || this.held === 0) return null;
    if (this.canBreak(clock, world)) return { id: 'totem', values: { count: this.held, totemSharePct: Math.round(TOTEM_BREAK.share * 100) } };
    if (world?.boss) return null;
    return { id: 'totemRest', remaining: this.readyAt - clock, duration: TOTEM_BREAK.rest };
  }
}
