import { CONFIG } from '../data/config.js';

export class HitStopSystem {
  constructor(time) {
    this.time = time;
    this.handlers = {
      heavyImpact: (settings) => this.heavyImpact(settings),
      defense: ({ slowMo }) => this.defense(slowMo),
      goldImpact: () => this.goldImpact(),
      wallSlam: () => this.time.interrupt({ type: 'stop', duration: CONFIG.combat.wallSlam.hitStop }),
      dashAvoid: ({ attackType }) => this.dashAvoid(attackType),
      legendExploded: () => this.time.interrupt({ type: 'stop', duration: CONFIG.deathEffects.explosion.hitStop }),
    };
  }

  handle(type, data) {
    this.handlers[type]?.(data);
  }

  heavyImpact(settings) {
    if (settings.hitStop && settings.stackHitStop) this.time.extendStop(settings.hitStop);
    else if (settings.hitStop) this.time.play([{ type: 'stop', duration: settings.hitStop }]);
  }

  defense(withSlowMo) {
    const { hitStop, parrySlowMo } = CONFIG.feel;
    const phases = [{ type: 'stop', duration: hitStop.defend }];
    if (withSlowMo) phases.push({ type: 'slow', duration: parrySlowMo.duration, factor: parrySlowMo.factor });
    this.time.play(phases);
  }

  goldImpact() {
    const impact = CONFIG.feel.goldImpact;
    this.time.play([
      { type: 'stop', duration: impact.hitStop },
      { type: 'slow', duration: impact.slowMo.duration, factor: impact.slowMo.factor },
    ]);
  }

  dashAvoid(attackType) {
    if (attackType === 'normal') return;
    this.time.play([{ type: 'stop', duration: CONFIG.feel.hitStop.dash }]);
  }
}
