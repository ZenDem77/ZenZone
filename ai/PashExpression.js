import { EnemyExpression } from './EnemyExpression.js';

export class PashExpression extends EnemyExpression {
  get resting() {
    return 'calm';
  }

  choose(player) {
    const { enemy } = this;
    if (enemy.figure?.bow > 0) return 'relieved';
    if (enemy.collapsed) return enemy.stun?.trembling ? 'determined' : 'laughing';
    if (enemy.coughing) return 'coughing';
    if (enemy.surge) return 'inhaling';
    if (enemy.storm) return enemy.storm.live ? 'strike' : 'determined';
    if (enemy.state === 'recovery' && enemy.time - this.stateAt >= this.settings.strikeTime) return enemy.phase > 1 ? 'determined' : 'calm';
    if (enemy.state === 'chasing' && !this.reaction && player.alive) return enemy.phase > 1 ? 'determined' : 'calm';
    return super.choose(player);
  }
}
