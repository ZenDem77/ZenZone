import { CONFIG } from '../data/config.js';
import { SMOOTH } from '../data/smooth.js';
import { Smoothness } from './Smoothness.js';
import { ShockwaveEffect } from '../effects/ShockwaveEffect.js';
import { SparkEffect } from '../effects/SparkEffect.js';
import { ScreenFlashEffect } from '../effects/ScreenFlashEffect.js';
import { AfterimageEffect } from '../effects/AfterimageEffect.js';
import { RimAfterimageEffect } from '../effects/RimAfterimageEffect.js';

export class EffectsSystem {
  constructor() {
    this.worldEffects = [];
    this.screenEffects = [];
    this.gameEffects = [];
    this.gusts = [];
  }

  static share(count) {
    return Math.max(1, Math.round(count * Smoothness.look.sparks));
  }

  static trim(effects) {
    let extra = effects.filter((effect) => effect instanceof SparkEffect).length - SMOOTH.mostSparks;
    return extra <= 0 ? effects : effects.filter((effect) => !(effect instanceof SparkEffect) || extra-- <= 0);
  }

  clear() {
    this.worldEffects = [];
    this.screenEffects = [];
    this.gameEffects = [];
    this.gusts = [];
  }

  burst(x, y, color) {
    const { sparks } = CONFIG.feel;
    this.worldEffects.push(new ShockwaveEffect(x, y, color));
    const count = EffectsSystem.share(sparks.count);
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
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
      this.worldEffects.push(new AfterimageEffect(position.x, position.y, player.radius, player.accent, strength));
    });
  }

  rimAfterimages(player, color) {
    const positions = this.trailPositions(player);
    positions.forEach((position, index) => {
      const strength = (index + 1) / positions.length;
      this.worldEffects.push(new RimAfterimageEffect(position.x, position.y, player.radius, color, strength));
    });
  }

  sparks(x, y, color, settings) {
    const count = EffectsSystem.share(settings.count);
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
      this.worldEffects.push(new SparkEffect(x, y, angle, color, settings));
    }
  }

  afterimage(x, y, radius, color, settings) {
    this.worldEffects.push(new AfterimageEffect(x, y, radius, color, 1, settings));
  }

  ghost(x, y, radius, color, settings) {
    this.gameEffects.push(new AfterimageEffect(x, y, radius, color, 1, settings));
  }

  skidSparks(x, y, angle, color, settings) {
    this.fanSparks(x, y, angle, color, settings, this.gameEffects);
  }

  fanSparks(x, y, angle, color, settings, list = this.worldEffects) {
    const fan = (settings.fanDegrees * Math.PI) / 180;
    const count = EffectsSystem.share(settings.count);
    for (let i = 0; i < count; i++) {
      const offset = count === 1 ? 0 : (i / (count - 1) - 0.5) * fan;
      list.push(new SparkEffect(x, y, angle + offset, color, settings));
    }
  }

  ring(x, y, color, settings) {
    this.worldEffects.push(new ShockwaveEffect(x, y, color, settings));
  }

  gust(x, y, radius, time) {
    this.gusts.push({ x, y, radius, left: time });
  }

  add(effect) {
    this.worldEffects.push(effect);
    return effect;
  }

  addScreen(effect) {
    this.screenEffects.push(effect);
    return effect;
  }

  dodgeBurst(x, y, color) {
    const settings = CONFIG.feel.dodgeBurst;
    const count = EffectsSystem.share(settings.count);
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
      this.worldEffects.push(new SparkEffect(x, y, angle, color, settings));
    }
  }

  update(realDt) {
    this.worldEffects.forEach((effect) => effect.update(realDt));
    this.screenEffects.forEach((effect) => effect.update(realDt));
    this.gusts.forEach((gust) => { gust.left -= realDt; });
    this.gusts = this.gusts.filter(({ left }) => left > 0);
    this.worldEffects = EffectsSystem.trim(this.worldEffects.filter((effect) => effect.alive));
    this.screenEffects = this.screenEffects.filter((effect) => effect.alive);
  }

  updateGame(dt) {
    this.gameEffects.forEach((effect) => effect.update(dt));
    this.gameEffects = this.gameEffects.filter((effect) => effect.alive);
  }

  renderGame(ctx) {
    this.gameEffects.forEach((effect) => effect.render(ctx));
  }

  renderUnder(ctx) {
    this.worldEffects.forEach((effect) => effect.renderUnder?.(ctx));
  }

  renderWorld(ctx) {
    this.worldEffects.forEach((effect) => effect.render?.(ctx));
  }

  renderOver(ctx) {
    this.worldEffects.forEach((effect) => effect.renderOver?.(ctx));
  }

  renderScreen(ctx) {
    this.screenEffects.forEach((effect) => effect.render(ctx));
  }
}
