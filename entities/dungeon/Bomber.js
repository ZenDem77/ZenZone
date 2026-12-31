import { CombatSystem } from '../../systems/CombatSystem.js';
import { DamageSystem } from '../../systems/DamageSystem.js';
import { Enemy } from '../Enemy.js';

export class Bomber extends Enemy {
  trackTarget() {}

  strike(clock, world) {
    const { player } = world;
    const { radius } = this.attackSettings();
    const { color, ring, sparks, shake } = this.tier.blastView;
    const blast = { x: this.x, y: this.y, radius };
    world.sound('legendBlast', { at: this });
    world.effects.ring(this.x, this.y, color, ring);
    world.effects.sparks(this.x, this.y, color, sparks);
    world.camera.shake(shake);
    if (player.alive && CombatSystem.circlesOverlap(blast, player)) {
      CombatSystem.resolveHit(this, player, { attackType: 'red', clock, world, direction: CombatSystem.directionBetween(this, player) });
    } else {
      CombatSystem.resolveMiss('red', player, { clock, world, reaches: (spot) => CombatSystem.circlesOverlap(blast, spot) });
    }
    for (const enemy of world.enemies) {
      if (enemy === this || !enemy.alive || enemy.isInvincible(clock) || !CombatSystem.circlesOverlap(blast, enemy)) continue;
      const share = enemy.fearless ? this.tier.bossDamageShare : this.tier.enemyDamageShare;
      DamageSystem.deal(this, enemy, { attackType: 'red', clock, world, flat: enemy.maxHp * share });
    }
    DamageSystem.deal(null, this, { clock, flat: this.hp });
  }

  render(ctx, clock) {
    const { length, spark, rate, swell } = this.tier.fuse;
    const lit = this.state === 'windup' ? this.expression.intensity() : 0;
    const angle = -Math.PI / 2 + Math.sin(this.time * 3) * 0.15;
    const reach = this.radius + length * (1 - lit * 0.8);
    const tip = { x: this.x + Math.cos(angle) * reach, y: this.y + Math.sin(angle) * reach };
    ctx.save();
    ctx.translate(this.x, this.y);
    const size = 1 + lit * swell + (lit > 0 ? Math.sin(this.time * rate * Math.PI * 2) * 0.04 : 0);
    ctx.scale(size, size);
    ctx.translate(-this.x, -this.y);
    ctx.strokeStyle = this.outlineColor;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(this.x, this.y - this.radius + 3);
    ctx.lineTo(tip.x, tip.y);
    ctx.stroke();
    ctx.fillStyle = spark;
    ctx.beginPath();
    for (let index = 0; index < 8; index++) {
      const turn = (index / 8) * Math.PI * 2 + this.time * 4;
      const size = index % 2 ? 3 : 7 + Math.sin(this.time * 30) * 1.5;
      ctx.lineTo(tip.x + Math.cos(turn) * size, tip.y + Math.sin(turn) * size);
    }
    ctx.fill();
    super.render(ctx, clock);
    ctx.restore();
  }
}
