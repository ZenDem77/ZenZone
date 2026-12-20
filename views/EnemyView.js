import { CONFIG } from '../data/config.js';
import { StunIndicator } from '../effects/StunIndicator.js';
import { RegenGlow } from '../effects/RegenGlow.js';
import { AttackPreview } from '../effects/AttackPreview.js';
import { AiDebugView } from './AiDebugView.js';
import { CueRing } from '../ui/CueRing.js';
import { WindupAnimator } from '../animation/WindupAnimator.js';

export class EnemyView {
  constructor(enemy) {
    this.enemy = enemy;
    this.animator = new WindupAnimator();
  }

  track(map) {
    this.animator.track(this.enemy, map);
  }

  squashScale() {
    const squash = this.enemy.squash;
    if (!squash) return null;
    const elapsed = this.enemy.time - squash.at;
    if (elapsed >= squash.hold + squash.release) return null;
    let amount = 1;
    if (elapsed > squash.hold) {
      const progress = (elapsed - squash.hold) / squash.release;
      const overshoot = 1.70158;
      amount = 1 - (1 + (overshoot + 1) * (progress - 1) ** 3 + overshoot * (progress - 1) ** 2);
    }
    return { angle: squash.angle, along: 1 + (squash.along - 1) * amount, across: 1 + (squash.across - 1) * amount };
  }

  bodyColor(clock) {
    if (clock < this.enemy.hitFlashUntil) return CONFIG.theme.hitFlash;
    return this.enemy.tier.color;
  }

  render(ctx, clock) {
    const { theme } = CONFIG;
    if (this.enemy.isFlashing()) this.renderTelegraphArea(ctx);
    this.renderSlashSweep(ctx);
    this.renderSlash(ctx);

    const pose = this.animator.current(this.enemy);
    const body = pose ? this.animator.place(this.enemy, pose) : { x: this.enemy.x, y: this.enemy.y };
    AttackPreview.render(ctx, this.enemy, pose, body);
    RegenGlow.render(ctx, this.enemy.x, this.enemy.y, this.enemy.radius, this.enemy.regenGlow, this.enemy.time);
    const squash = this.squashScale();
    ctx.save();
    if (squash) {
      ctx.translate(body.x, body.y);
      ctx.rotate(squash.angle);
      ctx.scale(squash.along, squash.across);
      ctx.rotate(-squash.angle);
      ctx.translate(-body.x, -body.y);
    }
    ctx.fillStyle = this.bodyColor(clock);
    ctx.strokeStyle = pose?.outline ? pose.outlineColor : theme.outline;
    ctx.lineWidth = pose?.outline ?? 4;
    ctx.beginPath();
    this.animator.vertices(this.enemy, pose, body).forEach((point, i) => {
      if (i === 0) ctx.moveTo(point.x, point.y);
      else ctx.lineTo(point.x, point.y);
    });
    ctx.closePath();
    ctx.fill();
    if (pose?.outlineFade !== undefined) {
      ctx.strokeStyle = theme.outline;
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.globalAlpha = pose.outlineFade;
      ctx.strokeStyle = pose.outlineColor;
      ctx.lineWidth = pose.outline;
    }
    if (pose?.telegraphOutline) this.strokeDarkOutline(ctx, ctx.lineWidth);
    ctx.stroke();
    ctx.restore();

    if (this.enemy.state === 'staggered') this.renderStagger(ctx);
    if (this.enemy.isFlashing()) {
      CueRing.render(ctx, this.enemy.x, this.enemy.y, this.enemy.radius, CONFIG.theme.telegraph[this.enemy.attackType], this.enemy.cueRemaining());
    }

    ctx.fillStyle = theme.text;
    ctx.font = `bold 13px ${theme.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`Lv ${this.enemy.level}`, this.enemy.x, this.enemy.y - this.enemy.radius - 12);

    if (this.enemy.showsHpBar && this.enemy.hp < this.enemy.maxHp) {
      const barWidth = this.enemy.radius * 2;
      const barY = this.enemy.y + this.enemy.radius + 8;
      ctx.fillStyle = theme.healthBarBack;
      ctx.fillRect(this.enemy.x - barWidth / 2, barY, barWidth, 6);
      ctx.fillStyle = theme.healthBar;
      ctx.fillRect(this.enemy.x - barWidth / 2, barY, barWidth * Math.max(0, this.enemy.hp / this.enemy.maxHp), 6);
    }
    if (this.enemy.brain) this.renderDodgeText(ctx);
    if (CONFIG.aiDebug && this.enemy.brain) AiDebugView.render(ctx, this.enemy);
  }

  strokeDarkOutline(ctx, width) {
    const outline = CONFIG.theme.telegraphOutline;
    const color = ctx.strokeStyle;
    ctx.strokeStyle = outline.color;
    ctx.lineWidth = width + outline.width * 2;
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
  }

  renderStagger(ctx) {
    if (CONFIG.combat.stunIndicatorOnEnemies && this.enemy.staggerDuration > 0) {
      const { stun } = CONFIG.combat;
      const remaining = Math.max(0, this.enemy.staggerEndsAt - this.enemy.time);
      const elapsed = this.enemy.staggerDuration - remaining;
      StunIndicator.renderStars(ctx, this.enemy.x, this.enemy.y, this.enemy.radius, stun.stars.count.enemy, this.enemy.staggerColor, elapsed, this.enemy.staggerDuration);
      const centerY = this.enemy.y + this.enemy.radius + stun.enemyBar.offset + stun.enemyBar.height / 2;
      StunIndicator.renderBar(ctx, this.enemy.x, centerY, stun.enemyBar, remaining / this.enemy.staggerDuration, this.enemy.staggerColor, remaining);
      return;
    }
    ctx.save();
    ctx.strokeStyle = CONFIG.theme.stagger;
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 6]);
    ctx.lineDashOffset = -this.enemy.time * 60;
    ctx.beginPath();
    ctx.arc(this.enemy.x, this.enemy.y, this.enemy.radius + 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  renderTelegraphArea(ctx) {
    const color = CONFIG.theme.telegraph[this.enemy.attackType];
    ctx.save();
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    if (this.enemy.attackStyle === 'lunge') {
      const length = Math.hypot(this.enemy.lungeEnd.x - this.enemy.x, this.enemy.lungeEnd.y - this.enemy.y);
      ctx.translate(this.enemy.x, this.enemy.y);
      ctx.rotate(this.enemy.angle);
      ctx.roundRect(-this.enemy.radius, -this.enemy.radius, length + this.enemy.radius * 2, this.enemy.radius * 2, this.enemy.radius);
    } else {
      const { radius, arcDegrees } = this.enemy.attackSettings();
      const halfArc = (arcDegrees * Math.PI) / 360;
      ctx.moveTo(this.enemy.x, this.enemy.y);
      ctx.arc(this.enemy.x, this.enemy.y, radius, this.enemy.angle - halfArc, this.enemy.angle + halfArc);
      ctx.closePath();
    }
    ctx.globalAlpha = 0.2;
    ctx.fill();
    ctx.globalAlpha = 0.8;
    this.strokeDarkOutline(ctx, ctx.lineWidth);
    ctx.stroke();
    ctx.restore();
  }

  renderSlashSweep(ctx) {
    if (this.enemy.state !== 'windup' || this.enemy.attackStyle !== 'slash') return;
    const { radius, arcDegrees, sweepDuration } = this.enemy.attackSettings();
    const progress = (this.enemy.time - (this.enemy.hitAt - sweepDuration)) / sweepDuration;
    if (progress <= 0) return;
    const halfArc = (arcDegrees * Math.PI) / 360;
    const start = this.enemy.angle - halfArc;
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = CONFIG.theme.slashEffect;
    ctx.beginPath();
    ctx.moveTo(this.enemy.x, this.enemy.y);
    ctx.arc(this.enemy.x, this.enemy.y, radius, start, start + halfArc * 2 * Math.min(1, progress));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  renderSlash(ctx) {
    if (!this.enemy.lastSlash || this.enemy.time >= this.enemy.slashShownUntil) return;
    const { settings, angle } = this.enemy.lastSlash;
    const { radius, arcDegrees, visualDuration } = settings;
    const halfArc = (arcDegrees * Math.PI) / 360;
    ctx.save();
    ctx.globalAlpha = 0.5 * ((this.enemy.slashShownUntil - this.enemy.time) / visualDuration);
    ctx.fillStyle = CONFIG.theme.slashEffect;
    ctx.beginPath();
    ctx.moveTo(this.enemy.x, this.enemy.y);
    ctx.arc(this.enemy.x, this.enemy.y, radius, angle - halfArc, angle + halfArc);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  renderDodgeText(ctx) {
    const { enemy } = this;
    const dodge = enemy.brain.heavyDodge;
    const text = dodge.settings.text;
    const age = enemy.time - dodge.textAt;
    if (age < 0 || age > text.duration) return;
    const progress = age / text.duration;
    ctx.save();
    ctx.globalAlpha = 1 - progress;
    ctx.font = `bold ${text.size}px ${CONFIG.theme.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 3;
    ctx.strokeStyle = text.outline;
    ctx.fillStyle = text.color;
    const y = enemy.y - enemy.radius - text.offset - text.rise * progress;
    ctx.strokeText(text.label, enemy.x, y);
    ctx.fillText(text.label, enemy.x, y);
    ctx.restore();
  }
}
