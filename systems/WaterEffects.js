import { CONFIG } from '../data/config.js';
import { ShockwaveEffect } from '../effects/ShockwaveEffect.js';
import { WaterDroplet } from '../effects/WaterDroplet.js';

export class WaterEffects {
  constructor() {
    this.effects = [];
  }

  get settings() {
    return CONFIG.water;
  }

  splash(x, y) {
    const { splash } = this.settings;
    this.effects.push(new ShockwaveEffect(x, y, splash.color, splash.ring));
    const { count } = splash.droplets;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.6;
      this.effects.push(new WaterDroplet(x, y, angle, splash.droplets));
    }
  }

  wake(x, y) {
    const { wake } = this.settings;
    this.effects.push(new ShockwaveEffect(x, y, wake.color, wake.ring));
  }

  update(realDt) {
    this.effects.forEach((effect) => effect.update(realDt));
    this.effects = this.effects.filter((effect) => effect.alive);
  }

  clear() {
    this.effects = [];
  }

  render(ctx) {
    this.effects.forEach((effect) => effect.render(ctx));
  }
}
