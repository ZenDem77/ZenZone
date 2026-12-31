import { CONFIG } from '../data/config.js';
import { COMBAT_FACES } from '../data/expressions.js';
import { STAGE_FOE } from '../data/katana/scrollScenes.js';
import { TUTORIAL_TRAINERS } from '../data/enemies.js';
import { Enemy } from '../entities/Enemy.js';
import { StatSystem } from '../systems/StatSystem.js';

export class InkFoe extends Enemy {
  constructor(x, y, target, look = STAGE_FOE) {
    super('dummy', { ...StatSystem.enemyTier('dummy', { ...TUTORIAL_TRAINERS.dummy, ...look }, 1, 1) }, 1, x, y);
    this.faceToward(target);
    this.showsHpBar = false;
  }

  update(dt, clock, world) {
    super.update(dt, clock, world);
    this.hp = this.maxHp;
    if (this.state === 'chasing' || this.state === 'returning') this.state = 'idle';
  }

  endure(dt, clock, world) {
    super.endure(dt, clock, world);
    this.hp = this.maxHp;
  }

  pretend(target, type) {
    this.attackType = type;
    this.attackStyle = 'slash';
    this.faceToward(target);
    this.beginWindup();
    this.feintCancelAt = this.time + (this.hitAt - this.time) * STAGE_FOE.feint;
  }

  cancelFeint() {
    this.state = 'idle';
    this.feintCancelAt = null;
    this.expression.react(COMBAT_FACES.feint, CONFIG.enemyView.face.smugTime);
  }

  renderStatus() {}
}
