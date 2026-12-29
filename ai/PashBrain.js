import { BossBrain } from './BossBrain.js';

export class PashBrain extends BossBrain {
  mustWait(world) {
    const { enemy, combo } = this;
    if (!combo) return false;
    const { player } = world;
    const id = this.reaching(BossBrain.entry(combo.moves[this.step]).move, Math.hypot(player.x - enemy.x, player.y - enemy.y));
    return !this.clears(id, world, Math.max(0, enemy.recoveryEndsAt - enemy.time));
  }

  clears(moveId, world, wait = 0) {
    const { enemy } = this;
    const { script, type, windup } = enemy.moves[moveId];
    if (script || type === 'blue') return enemy.isQuiet(world);
    const { gap } = enemy.kit;
    const dangers = enemy.dangers(world);
    return enemy.landings(moveId, wait + windup, world).every((own) => dangers.every((other) => (own.answer === 'dash' && other.answer === 'dash' && !own.alone && !other.alone) || Math.abs(own.at - other.at) >= gap));
  }

  decide(distance, world, at) {
    const { enemy } = this;
    const { move } = BossBrain.entry(this.combo.moves[this.step]);
    if (this.clears(this.reaching(move, distance), world, at === null ? 0 : Math.max(0, at - enemy.time))) super.decide(distance, world, at);
  }

  facts(seen, distance, world) {
    const facts = super.facts(seen, distance, world);
    if (world.map.reach?.(seen) > world.map.floor - this.enemy.kit.room.edge) facts.add('cornered');
    return facts;
  }
}
