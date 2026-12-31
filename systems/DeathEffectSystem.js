import { CONFIG } from '../data/config.js';
import { CombatSystem } from './CombatSystem.js';
import { PuddleDeathEffect } from '../effects/PuddleDeathEffect.js';
import { WispDeathEffect } from '../effects/WispDeathEffect.js';
import { ShatterDeathEffect } from '../effects/ShatterDeathEffect.js';
import { LegendExplosion } from '../effects/LegendExplosion.js';
import { Crater } from '../effects/Crater.js';
import { CutDeathEffect } from '../effects/katana/CutDeathEffect.js';
import { ScreenFlashEffect } from '../effects/ScreenFlashEffect.js';

export class DeathEffectSystem {
  constructor() {
    this.remains = [];
    this.puddles = [];
    this.explosions = [];
    this.craters = [];
  }

  clear() {
    this.remains = [];
    this.puddles = [];
    this.explosions = [];
    this.craters = [];
  }

  spawn(enemy) {
    const { tiers, puddle } = CONFIG.deathEffects;
    const kind = tiers[enemy.tierId];
    if (enemy.cutLine !== null && kind !== 'explosion') {
      this.remains.push(new CutDeathEffect(enemy));
      return;
    }
    if (kind === 'wisp') this.remains.push(new WispDeathEffect(enemy));
    if (kind === 'shatter') this.remains.push(new ShatterDeathEffect(enemy));
    if (kind === 'puddle') this.addPuddle(new PuddleDeathEffect(enemy, puddle.sizes[enemy.tierId]));
    if (kind === 'explosion') this.explosions.push(new LegendExplosion(enemy));
  }

  addPuddle(puddle) {
    this.puddles.push(puddle);
    const { maxActive } = CONFIG.deathEffects.puddle;
    if (this.puddles.length > maxActive) this.puddles.splice(0, this.puddles.length - maxActive);
  }

  addScar(scar) {
    this.craters.push(scar);
  }

  updateGame(dt, world) {
    this.explosions.forEach((explosion) => {
      explosion.updateGame(dt);
      if (explosion.ready) this.explode(explosion, world);
    });
  }

  update(realDt) {
    [...this.remains, ...this.puddles, ...this.explosions, ...this.craters].forEach((effect) => effect.update(realDt));
    this.remains = this.remains.filter((effect) => effect.alive).slice(-CONFIG.deathEffects.maxRemains);
    this.puddles = this.puddles.filter((effect) => effect.alive);
    this.explosions = this.explosions.filter((effect) => effect.alive);
    this.craters = this.craters.filter((effect) => effect.alive);
  }

  explode(explosion, world) {
    const settings = CONFIG.deathEffects.explosion;
    const { enemy } = explosion;
    const { clock } = world.game;
    const blast = { x: explosion.x, y: explosion.y, radius: explosion.blastRadius };
    explosion.explode();
    world.sound('legendBlast', { at: blast });
    world.water?.splash('blast', blast, world);
    world.onEnemyExploded?.(enemy);
    this.craters.push(new Crater(blast.x, blast.y, blast.radius));

    const { player } = world;
    if (player.alive && CombatSystem.circlesOverlap(blast, player)) {
      CombatSystem.resolveHit(enemy, player, { attackType: 'red', clock, world, direction: CombatSystem.directionBetween(blast, player) });
    } else {
      CombatSystem.resolveMiss('red', player, { clock, world, reaches: (spot) => CombatSystem.circlesOverlap(blast, spot) });
    }
    world.enemies
      .filter((target) => target.alive && CombatSystem.circlesOverlap(blast, target))
      .forEach((target) => {
        CombatSystem.resolveHit(enemy, target, { attackType: 'red', clock, world });
        if (!target.alive) target.killedByExplosion = true;
      });

    world.game.time.interrupt({ type: 'stop', duration: settings.hitStop });
    world.effects.addScreen(new ScreenFlashEffect(settings.screenFlash));
    world.effects.ring(blast.x, blast.y, settings.color, {
      startRadius: 0,
      endRadius: blast.radius + settings.ring.extra,
      duration: settings.ring.duration,
      lineWidth: settings.ring.lineWidth,
    });
    world.camera.shake(settings.shake);
    world.camera.zoomPunch(settings.zoom);
  }

  renderGround(ctx) {
    this.craters.forEach((crater) => crater.render(ctx));
    this.puddles.forEach((puddle) => puddle.render(ctx));
  }

  renderBodies(ctx) {
    this.remains.forEach((effect) => effect.render(ctx));
    this.explosions.forEach((explosion) => explosion.render(ctx));
  }
}
