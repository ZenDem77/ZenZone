import { CONFIG } from '../data/config.js';
import { PuddleDeathEffect } from '../effects/PuddleDeathEffect.js';
import { LegendExplosion } from '../effects/LegendExplosion.js';
import { Crater } from '../effects/Crater.js';

export class DeathEffectSystem {
  constructor() {
    this.puddles = [];
    this.explosions = [];
    this.craters = [];
  }

  clear() {
    this.puddles = [];
    this.explosions = [];
    this.craters = [];
  }

  spawn(enemy) {
    const { tiers, puddle } = CONFIG.deathEffects;
    const kind = tiers[enemy.tierId];
    if (kind === 'puddle') this.addPuddle(new PuddleDeathEffect(enemy, puddle.sizes[enemy.tierId]));
    if (kind === 'explosion') this.explosions.push(new LegendExplosion(enemy));
  }

  addPuddle(puddle) {
    this.puddles.push(puddle);
    const { maxActive } = CONFIG.deathEffects.puddle;
    if (this.puddles.length > maxActive) this.puddles.splice(0, this.puddles.length - maxActive);
  }

  updateGame(dt) {
    this.explosions.forEach((explosion) => explosion.updateGame(dt));
  }

  update(realDt) {
    [...this.puddles, ...this.explosions, ...this.craters].forEach((effect) => effect.update(realDt));
    this.puddles = this.puddles.filter((effect) => effect.alive);
    this.explosions = this.explosions.filter((effect) => effect.alive);
    this.craters = this.craters.filter((effect) => effect.alive);
  }

  explode(enemy, blast) {
    this.explosions.find((explosion) => explosion.enemy === enemy && !explosion.exploded)?.explode();
    this.craters.push(new Crater(blast.x, blast.y, blast.radius));
  }

  renderGround(ctx) {
    this.craters.forEach((crater) => crater.render(ctx));
    this.puddles.forEach((puddle) => puddle.render(ctx));
  }

  renderBodies(ctx) {
    this.explosions.forEach((explosion) => explosion.render(ctx));
  }
}
