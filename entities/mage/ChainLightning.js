import { CONFIG } from '../../data/config.js';
import { FireBlast } from '../../effects/mage/FireBlast.js';
import { LightningArc } from '../../effects/mage/LightningArc.js';
import { CombatSystem } from '../../systems/CombatSystem.js';
import { ElementSystem } from '../../systems/ElementSystem.js';

export class ChainLightning {
  constructor(player) {
    this.player = player;
    this.reset();
  }

  reset() {
    this.chains = [];
  }

  release(point, { fraction, multiplier }, clock, world) {
    const { player } = this;
    const { elements } = player;
    const { radius, landing, jumps, jumpDelay, sky } = player.heavy.settings;
    const taken = new Map();
    const hit = player.strikeCircle(point, radius, (enemy) => {
      taken.set(enemy, elements.take(enemy));
      return { attackType: 'heavy', multiplier };
    }, clock, world);
    taken.forEach((burn, enemy) => { if (!hit.includes(enemy)) elements.giveBack(enemy, burn); });
    world.effects.add(new LightningArc({ x: point.x + sky.lean, y: point.y - sky.height }, point, { width: 1.35 }));
    const strength = 0.55 + 0.45 * fraction;
    player.playLanding(point, landing, strength, hit.length > 0, world);
    world.sound('lightningFall', { at: point, ...CombatSystem.strengthSound(fraction) });
    player.pathSkill?.onLightning(point, radius, clock, world);
    const far = (enemy) => Math.hypot(enemy.x - point.x, enemy.y - point.y);
    const lit = hit.filter((enemy) => taken.get(enemy)).sort((a, b) => far(a) - far(b));
    if (lit.length === 0) return;
    this.explode(lit.map((enemy) => ({ enemy, stacks: taken.get(enemy).stacks })), 0, clock, world);
    this.chains.push({ from: { x: lit[0].x, y: lit[0].y }, struck: new Set(lit), left: jumps, step: 1, at: clock + jumpDelay });
  }

  explode(lit, step, clock, world) {
    const { player } = this;
    const { blastSelf, blastOthers, blastRadius } = player.heavy.settings;
    const blasts = lit.map(({ enemy, stacks }) => ({ enemy, stacks, point: { x: enemy.x, y: enemy.y } }));
    const caught = world.enemies.filter(({ alive }) => alive).map((target) => {
      const felt = blasts.filter(({ enemy, point }) => enemy === target || CombatSystem.circlesOverlap({ ...point, radius: blastRadius }, target));
      const source = felt.find(({ enemy }) => enemy !== target)?.point ?? target;
      return { target, source, multiplier: felt.reduce((sum, { enemy, stacks }) => sum + stacks * (enemy === target ? blastSelf : blastOthers), 0) };
    }).filter(({ multiplier }) => multiplier > 0);
    caught.forEach(({ target, source, multiplier }) => {
      const around = source === target ? {} : { source, direction: CombatSystem.directionBetween(source, target) };
      CombatSystem.resolveHit(player, target, { attackType: 'burst', clock, world, multiplier, ...around });
    });
    blasts.forEach(({ stacks, point }) => {
      world.effects.add(new FireBlast(point, blastRadius * (0.7 + 0.1 * stacks), player.elements.rules.colors));
      world.sound('fireBlast', { at: point, pitch: 1 + 0.07 * step, gain: 0.8 + 0.1 * stacks });
    });
  }

  update(clock, world) {
    this.chains = this.chains.filter((chain) => {
      while (chain.left > 0 && clock >= chain.at - CONFIG.loop.timeEpsilon) if (!this.jump(chain, clock, world)) return false;
      return chain.left > 0;
    });
  }

  jump(chain, clock, world) {
    const { player } = this;
    const { jumpRange, jumpDelay } = player.heavy.settings;
    const far = (enemy) => Math.hypot(enemy.x - chain.from.x, enemy.y - chain.from.y);
    const next = world.enemies
      .filter((enemy) => enemy.alive && !enemy.isBody && !enemy.sheltered && !chain.struck.has(enemy) && ElementSystem.stacks(enemy, 'burn') > 0 && far(enemy) <= jumpRange)
      .sort((a, b) => far(a) - far(b))[0];
    if (!next) return false;
    const { stacks } = player.elements.take(next);
    world.effects.add(new LightningArc(chain.from, next, { width: 0.8 }));
    world.sound('lightningJump', { at: next, pitch: 1 + 0.09 * chain.step });
    chain.struck.add(next);
    chain.from = { x: next.x, y: next.y };
    this.explode([{ enemy: next, stacks }], chain.step, clock, world);
    player.pathSkill?.onLightning(chain.from, next.radius, clock, world);
    chain.left--;
    chain.step++;
    chain.at += jumpDelay;
    return true;
  }
}
