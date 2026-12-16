import { Player } from './Player.js';
import { CONFIG } from '../data/config.js';
import { CombatSystem } from '../systems/CombatSystem.js';

export class MeleePlayer extends Player {
  constructor(classDef, x, y) {
    super(classDef, x, y);
    this.swing = null;
    this.sweepSide = 1;
  }

  get attackConfig() {
    return this.classDef.attack;
  }

  get reach() {
    return this.radius + this.attackConfig.reach;
  }

  attack(clock, world) {
    world.sound('swordSwing');
    const halfArc = (this.attackConfig.arcDegrees * Math.PI) / 360;
    this.sweepSide = -this.sweepSide;
    this.swing = {
      startedAt: clock,
      fromAngle: this.aimAngle - halfArc * this.sweepSide,
      toAngle: this.aimAngle + halfArc * this.sweepSide,
      hit: new Set(),
    };
    this.updateWeapon(clock, world);
  }

  sweepProgress(clock) {
    if (!this.swing) return 1;
    return Math.min(1, (clock - this.swing.startedAt) / this.attackConfig.sweepDuration);
  }

  bladeAngle(clock) {
    const { fromAngle, toAngle } = this.swing;
    return fromAngle + (toAngle - fromAngle) * this.sweepProgress(clock);
  }

  updateWeapon(clock, world) {
    if (!this.swing || this.swing.done) return;
    const { fromAngle, hit } = this.swing;
    const current = this.bladeAngle(clock);
    const sweptDegrees = (Math.abs(current - fromAngle) * 180) / Math.PI;
    const facing = (fromAngle + current) / 2;
    for (const enemy of world.enemies) {
      if (!enemy.alive || hit.has(enemy)) continue;
      if (CombatSystem.circleInArc(this, facing, this.reach, sweptDegrees, enemy)) {
        hit.add(enemy);
        CombatSystem.resolveHit(this, enemy, { clock, world });
      }
    }
    if (this.sweepProgress(clock) >= 1) this.swing.done = true;
  }

  onDefendSuccess(attacker, clock, world) {
    this.showFeedback('Parry!', CONFIG.theme.telegraph.gold, clock);
    world.sound('parry');
    if (attacker.alive) {
      CombatSystem.resolveHit(this, attacker, { attackType: 'parry', clock, world });
      attacker.applyParryStagger?.();
    }
    const { push } = this.skillConfig;
    const direction = CombatSystem.directionBetween(attacker, this);
    this.guard(clock, push.invincibility);
    this.startForcedMove(clock, direction, push, { skid: true });
    this.startSquash(clock, Math.atan2(direction.y, direction.x), push.squash);
    world.playDefenseFeedback(this, true);
  }

  onForcedMoveProgress(move, world) {
    if (!move.skid) return;
    move.skid = false;
    const back = Math.atan2(-move.direction.y, -move.direction.x);
    const x = this.x - move.direction.x * this.radius;
    const y = this.y - move.direction.y * this.radius;
    world.effects.skidSparks(x, y, back, CONFIG.theme.telegraph.gold, this.skillConfig.push.sparks);
  }

  renderEffects(ctx, clock) {
    if (!this.swing) return;
    const { sweepDuration, trailFade, bladeWidth } = this.attackConfig;
    const elapsed = clock - this.swing.startedAt;
    if (elapsed > sweepDuration + trailFade) return;

    const fade = elapsed <= sweepDuration ? 1 : 1 - (elapsed - sweepDuration) / trailFade;
    const current = this.bladeAngle(clock);
    const { fromAngle } = this.swing;
    const clockwise = current >= fromAngle;

    ctx.save();
    ctx.globalAlpha = 0.35 * fade;
    ctx.fillStyle = this.classDef.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.reach, fromAngle, current, !clockwise);
    ctx.arc(this.x, this.y, this.radius, current, fromAngle, clockwise);
    ctx.closePath();
    ctx.fill();

    ctx.globalAlpha = fade;
    ctx.translate(this.x, this.y);
    ctx.rotate(current);
    ctx.fillStyle = CONFIG.theme.slashEffect;
    ctx.strokeStyle = CONFIG.theme.outline;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(this.radius, -bladeWidth / 2);
    ctx.lineTo(this.reach - bladeWidth, -bladeWidth / 2);
    ctx.lineTo(this.reach, 0);
    ctx.lineTo(this.reach - bladeWidth, bladeWidth / 2);
    ctx.lineTo(this.radius, bladeWidth / 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}
