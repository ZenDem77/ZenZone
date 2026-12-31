import { ZEN_FACES, ZEN_LOOK } from '../data/zenFaces.js';
import { COMBAT_FACES } from '../data/expressions.js';
import { EnemyExpression } from './EnemyExpression.js';

export class ZenExpression extends EnemyExpression {
  get resting() {
    return this.mood.idle;
  }

  get mood() {
    const { peaceful, grieving } = this.enemy;
    if (peaceful) return ZEN_FACES.peace;
    return grieving ? ZEN_FACES.grief : ZEN_FACES.empty;
  }

  react(id, duration) {
    if (id === COMBAT_FACES.hurt) super.react(ZEN_FACES.hurt, Math.min(duration, ZEN_LOOK.blinkTime));
  }

  choose(player) {
    const { enemy, reaction, mood } = this;
    if (!player.alive) return ZEN_FACES.mourning;
    if (enemy.spent) return enemy.spent;
    if (enemy.state === 'staggered') return ZEN_FACES.staggered;
    if (enemy.still || enemy.remembering) return ZEN_FACES.calling;
    if (enemy.state === 'windup') return mood.windup[enemy.attackType];
    if (enemy.striking) return mood.windup[enemy.struckAs];
    if (reaction) return reaction.id;
    if (enemy.calling) return ZEN_FACES.calling;
    if (enemy.state === 'recovery') return mood.recovery;
    if (enemy.hp <= enemy.maxHp * ZEN_LOOK.tiredBelow && !enemy.peaceful) return ZEN_FACES.tired;
    return mood.idle;
  }
}
