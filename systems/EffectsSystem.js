import { CONFIG } from '../data/config.js';
import { ShockwaveEffect } from '../effects/ShockwaveEffect.js';
import { SparkEffect } from '../effects/SparkEffect.js';
import { ScreenFlashEffect } from '../effects/ScreenFlashEffect.js';
import { AfterimageEffect } from '../effects/AfterimageEffect.js';
import { RimAfterimageEffect } from '../effects/RimAfterimageEffect.js';

export class EffectsSystem {
  constructor() {
    this.worldEffects = [];
    this.screenEffects = [];
  }

  clear() {
    this.worldEffects = [];
    this.screenEffects = [];
  }

  burst(x, y, color) {
    const { sparks } = CONFIG.feel;
    this.worldEffects.push(new ShockwaveEffect(x, y, color));
    for (let i = 0; i < sparks.count; i++) {
      const angle = (i / sparks.count) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
      this.worldEffects.push(new SparkEffect(x, y, angle, color));
    }
    this.screenEffects.push(new ScreenFlashEffect());
  }

  trailPositions(player) {
    return [player.dashOrigin, ...player.dashTrail, { x: player.x, y: player.y }];
  }

  afterimages(player) {
    const positions = this.trailPositions(player);
    positions.forEach((position, index) => {
      const strength = (index + 1) / positions.length;
      this.worldEffects.push(new AfterimageEffect(position.x, position.y, player.radius, player.classDef.color, strength));
    });
  }

  rimAfterimages(player, color) {
    const positions = this.trailPositions(player);
    positions.forEach((position, index) => {
      const strength = (index + 1) / positions.length;
      this.worldEffects.push(new RimAfterimageEffect(position.x, position.y, player.radius, color, strength));
    });
  }

  dodgeBurst(x, y, color) {
    const settings = CONFIG.feel.dodgeBurst;
    for (let i = 0; i < settings.count; i++) {
      const angle = (i / settings.count) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
      this.worldEffects.push(new SparkEffect(x, y, angle, color, settings));
    }
  }

  update(realDt) {
    this.worldEffects.forEach((effect) => effect.update(realDt));
    this.screenEffects.forEach((effect) => effect.update(realDt));
    this.worldEffects = this.worldEffects.filter((effect) => effect.alive);
    this.screenEffects = this.screenEffects.filter((effect) => effect.alive);
  }

  renderWorld(ctx) {
    this.worldEffects.forEach((effect) => effect.render(ctx));
  }

  renderScreen(ctx) {
    this.screenEffects.forEach((effect) => effect.render(ctx));
  }
}
