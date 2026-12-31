import { STYLE_ART } from '../../data/zenStyle.js';
import { StepArt } from '../../render/zen/StepArt.js';
import { CombatSystem } from '../../systems/CombatSystem.js';
import { ZenSkill } from './ZenSkill.js';

const QUARTER = Math.PI / 2;

export class RiftStep extends ZenSkill {
  constructor(boss, settings) {
    super(boss, settings);
    this.exit = null;
    this.turns = [];
    this.left = null;
  }

  prepare(world) {
    const { known } = this.boss.brain.dashes ?? { known: 0 };
    const side = known || (Math.random() < 0.5 ? 1 : -1);
    this.map = world.map;
    this.turns = known || Math.random() < 0.65 ? [side * QUARTER, 0, -side * QUARTER, Math.PI] : [0, side * QUARTER, -side * QUARTER, Math.PI];
    this.exit = null;
    this.aim(this.boss.quarry(world));
  }

  spotAt(target, angle) {
    const { gap } = this.boss.move;
    return { x: target.x + Math.cos(angle) * gap, y: target.y + Math.sin(angle) * gap };
  }

  aim(target) {
    const { boss } = this;
    const ahead = Math.atan2(target.y - boss.y, target.x - boss.x);
    const spots = this.turns.map((turn) => this.spotAt(target, ahead + turn));
    const spot = spots.find(({ x, y }) => !this.map.blocksCircle({ x, y, radius: boss.radius })) ?? { x: boss.x, y: boss.y };
    this.exit = { ...spot, angle: Math.atan2(target.y - spot.y, target.x - spot.x) };
  }

  reaches(player) {
    const { radius, arcDegrees } = this.boss.move;
    return this.exit !== null && CombatSystem.circleInArc(this.exit, this.exit.angle, radius, arcDegrees, player);
  }

  strike(clock, world) {
    const { boss, exit } = this;
    this.left = { at: boss.time, from: { x: boss.x, y: boss.y }, to: { x: exit.x, y: exit.y } };
    Object.assign(boss, { x: exit.x, y: exit.y, angle: exit.angle });
    if (boss.moveId === boss.kit.allFour.finisher) boss.skills.allFour.strikeLast();
    boss.brain.refocus(world.player);
    boss.startSquash(boss.angle, STYLE_ART.step.out);
    boss.slash(clock, world);
  }

  renderWindup(ctx) {
    if (this.exit) StepArt.windup(ctx, this.boss, this.exit);
  }

  render(ctx) {
    if (this.left) StepArt.trail(ctx, this.boss, this.left);
  }
}
