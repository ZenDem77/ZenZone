import { CONFIG } from '../data/config.js';
import { CombatSystem } from './CombatSystem.js';

export class ExplosionSystem {
  constructor() {
    this.pending = [];
  }

  get settings() {
    return CONFIG.deathEffects.explosion;
  }

  clear() {
    this.pending = [];
  }

  spawn(enemy) {
    if (CONFIG.deathEffects.tiers[enemy.tierId] !== 'explosion') return;
    this.pending.push({ enemy, x: enemy.x, y: enemy.y, radius: enemy.radius + this.settings.blastPadding, elapsed: 0 });
  }

  update(dt, world, clock) {
    const ready = [];
    this.pending.forEach((blast) => {
      blast.elapsed += dt;
      if (blast.elapsed >= this.settings.fuseDuration - CONFIG.loop.timeEpsilon) ready.push(blast);
    });
    this.pending = this.pending.filter((blast) => !ready.includes(blast));
    ready.forEach((blast) => this.explode(blast, world, clock));
  }

  explode(blast, world, clock) {
    const { enemy } = blast;
    world.onEnemyExploded?.(enemy);
    const { player } = world;
    if (player.alive && CombatSystem.circlesOverlap(blast, player)) {
      CombatSystem.resolveHit(enemy, player, { attackType: 'red', clock, world, direction: CombatSystem.directionBetween(blast, player) });
    } else {
      CombatSystem.resolveMiss('red', player, { clock, world });
    }
    world.enemies
      .filter((target) => target.alive && CombatSystem.circlesOverlap(blast, target))
      .forEach((target) => {
        CombatSystem.resolveHit(enemy, target, { attackType: 'red', clock, world });
        if (!target.alive) target.killedByExplosion = true;
      });
    world.events.emit('legendExploded', { enemy, x: blast.x, y: blast.y, radius: blast.radius });
  }
}
