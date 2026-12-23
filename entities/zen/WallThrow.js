import { ZEN_THROW } from '../../data/zenSkills.js';
import { DustPuff } from '../../effects/DustPuff.js';
import { CONFIG } from '../../data/config.js';
import { CombatSystem } from '../../systems/CombatSystem.js';

export class WallThrow {
  constructor(boss, player, angle, { attackType, share }) {
    this.boss = boss;
    this.player = player;
    this.angle = angle;
    this.direction = { x: Math.cos(angle), y: Math.sin(angle) };
    this.attackType = attackType;
    this.share = share;
    this.marks = 0;
  }

  get grips() {
    return true;
  }

  onStruggle() {}

  start(clock, world) {
    const { player, direction, angle } = this;
    const { speed, shortest, longest, squash } = ZEN_THROW;
    const distance = player.freeDistance(direction, Math.hypot(world.map.width, world.map.height), world);
    const duration = Math.min(longest, Math.max(shortest, distance / speed));
    player.seize(this);
    player.guard(clock, duration);
    player.startForcedMove(clock, direction, { distance, duration, easePower: 1 }, { thrown: this });
    player.startSquash(clock, angle, squash, player.forcedMove);
    world.sound('wallThrow', { at: player });
  }

  travel(move, world) {
    const { player, angle } = this;
    const { dust } = CONFIG.combat.knockback;
    while (move.traveled >= this.marks * ZEN_THROW.spacing) {
      const point = player.pointAlong(move, this.marks * ZEN_THROW.spacing);
      world.effects.ghost(point.x, point.y, player.radius, player.accent, ZEN_THROW.ghost);
      world.effects.add(new DustPuff(point.x, point.y, angle + Math.PI, dust));
      this.marks++;
    }
  }

  land(move, clock, world) {
    const { boss, player, attackType, share, direction } = this;
    player.letGo(this);
    player.startSquash(clock, this.angle, ZEN_THROW.land);
    world.playWallSlam(player, direction);
    if (boss.alive && player.alive) CombatSystem.resolveHit(boss, player, { attackType, clock, world, direction, multiplier: share, effects: CONFIG.combat.hitEffects.red });
  }
}
