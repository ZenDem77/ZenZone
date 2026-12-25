import { CONFIG } from '../../data/config.js';
import { FrostBloom } from '../../effects/mage/FrostBloom.js';
import { CombatSystem } from '../../systems/CombatSystem.js';

export class DeepFreeze {
  constructor(player) {
    this.player = player;
  }

  reset() {}

  update() {}

  release(point, { fraction, multiplier }, clock, world) {
    const { player } = this;
    const { elements } = player;
    const { radius, freezeTime, landing } = player.heavy.settings;
    const taken = new Map();
    const hit = player.strikeCircle(point, radius, (enemy) => {
      const soak = elements.take(enemy);
      taken.set(enemy, soak);
      return { attackType: 'heavy', multiplier, ...(soak && elements.mayHold(enemy) ? { effects: CONFIG.combat.hitEffects.skill } : {}) };
    }, clock, world);
    taken.forEach((soak, enemy) => {
      if (!hit.includes(enemy)) elements.giveBack(enemy, soak);
      else if (soak) elements.freeze(enemy, soak.stacks, freezeTime, clock, world);
    });
    const strength = 0.55 + 0.45 * fraction;
    world.effects.add(new FrostBloom(point, radius * (0.75 + 0.25 * fraction), elements.rules.ice.colors));
    player.playLanding(point, landing, strength, hit.length > 0, world);
    world.sound('iceBloom', { at: point, ...CombatSystem.strengthSound(fraction) });
  }
}
