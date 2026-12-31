import { CONFIG } from '../../data/config.js';
import { DAGGER_SHADOWS } from '../../data/dagger/combat.js';
import { DaggerArt } from '../../effects/dagger/DaggerArt.js';
import { CombatSystem } from '../../systems/CombatSystem.js';
import { TargetLock } from '../../systems/TargetLock.js';

export class BurntShadows {
  constructor(player) {
    this.player = player;
    this.list = [];
    this.poses = [];
  }

  record(id, time, from, target) {
    const angle = target ? Math.atan2(from.y - target.y, from.x - target.x) : this.player.aimAngle + Math.PI;
    this.poses = [...this.poses, { id, time, angle }].slice(-DAGGER_SHADOWS.kept);
  }

  clear() {
    this.list.forEach(({ print }) => print?.burn());
    this.list = [];
    this.poses = [];
  }

  leave({ id, multiplier }, from, target, clock, repeats = 1) {
    const { after, share, most } = DAGGER_SHADOWS;
    const shadow = { id, x: from.x, y: from.y, target, multiplier: multiplier * share, at: clock + after, left: repeats, print: null };
    this.list.slice(0, Math.max(0, this.list.length + 1 - most)).forEach(({ print }) => print?.burn());
    this.list = [...this.list, shadow].slice(-most);
    return shadow;
  }

  update(clock, world) {
    for (const shadow of this.list) {
      if (clock < shadow.at - CONFIG.loop.timeEpsilon) continue;
      shadow.left--;
      shadow.at = clock + DAGGER_SHADOWS.after;
      if (!this.strike(shadow, clock, world) && shadow.left <= 0) shadow.print?.burn();
    }
    this.list = this.list.filter(({ left }) => left > 0);
  }

  strike(shadow, clock, world) {
    const { player } = this;
    const { target, multiplier } = shadow;
    if (!target || !TargetLock.canTake(target) || !world.enemies.includes(target)) return false;
    if (TargetLock.gap(shadow, target) > player.radius + DAGGER_SHADOWS.reach) return false;
    DaggerArt.shadowCut(player, shadow, world);
    const { outcome } = CombatSystem.resolveHit(player, target, { attackType: 'burst', clock, world, multiplier, direction: CombatSystem.directionBetween(shadow, target) });
    if (outcome === 'hit') {
      const links = player.charge('shadow', target, clock, world);
      player.scroll?.onShadow(links);
    }
    return true;
  }
}
