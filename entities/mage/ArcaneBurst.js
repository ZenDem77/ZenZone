import { ArcaneBloom } from '../../effects/mage/ArcaneBloom.js';
import { CombatSystem } from '../../systems/CombatSystem.js';

export class ArcaneBurst {
  constructor(player) {
    this.player = player;
  }

  reset() {}

  update() {}

  release(point, { fraction, multiplier }, clock, world) {
    const { player } = this;
    const { elements } = player;
    const { radius, perMark, landing } = player.heavy.settings;
    const taken = new Map();
    const hit = player.strikeCircle(point, radius, (enemy) => {
      const mark = elements.take(enemy);
      taken.set(enemy, mark);
      return { attackType: 'heavy', multiplier: multiplier + perMark * (mark?.stacks ?? 0) };
    }, clock, world);
    taken.forEach((mark, enemy) => { if (!hit.includes(enemy)) elements.giveBack(enemy, mark); });
    const marks = hit.reduce((sum, enemy) => sum + (taken.get(enemy)?.stacks ?? 0), 0);
    hit.filter((enemy) => taken.get(enemy)).forEach((enemy) => world.effects.add(new ArcaneBloom(enemy, taken.get(enemy).stacks, elements.rules.colors, 0.5)));
    const strength = 0.55 + 0.45 * fraction;
    world.effects.add(new ArcaneBloom(point, 3, elements.rules.colors, (radius / 60) * strength));
    player.playLanding(point, landing, strength, hit.length > 0, world);
    const { gain, pitch } = CombatSystem.strengthSound(fraction);
    world.sound(marks > 0 ? 'arcanePop' : 'arcaneBurst', { at: point, gain: gain * (1 + Math.min(3, marks) * 0.08), pitch });
  }
}
