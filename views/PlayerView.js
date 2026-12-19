import { CONFIG } from '../data/config.js';
import { HeavyChargeVisual } from '../effects/HeavyChargeVisual.js';
import { StunIndicator } from '../effects/StunIndicator.js';
import { RegenGlow } from '../effects/RegenGlow.js';

export class PlayerView {
  constructor(player) {
    this.player = player;
    this.heavyVisual = new HeavyChargeVisual(player.classDef.heavy);
    this.healGlowAge = Infinity;
    this.glowTime = 0;
    this.healGlow = 0;
    this.stunAge = 0;
    this.staggerSeenAt = player.staggerStartedAt;
    this.motionResetsSeen = player.motionResets;
  }

  updateHealGlow(realDt, clock) {
    const step = realDt / CONFIG.regenGlow.fadeTime;
    this.healGlow = this.player.healSkill.isActive(clock) ? Math.min(1, this.healGlow + step) : Math.max(0, this.healGlow - step);
  }

  syncResets() {
    const { player } = this;
    if (player.staggerStartedAt !== this.staggerSeenAt) {
      this.staggerSeenAt = player.staggerStartedAt;
      this.stunAge = 0;
    }
    if (player.motionResets !== this.motionResetsSeen) {
      this.motionResetsSeen = player.motionResets;
      this.heavyVisual.reset();
    }
  }

  startHealGlow() {
    this.healGlowAge = 0;
  }

  healGlowStrength() {
    const { levelUpDuration, fadeTime } = CONFIG.regenGlow;
    const healing = this.healGlow;
    if (this.healGlowAge >= levelUpDuration) return healing;
    return Math.max(healing, Math.min(1, this.healGlowAge / fadeTime, (levelUpDuration - this.healGlowAge) / fadeTime));
  }

  updateRealtime(realDt, clock, world) {
    this.healGlowAge += realDt;
    this.glowTime += realDt;
    this.updateHealGlow(realDt, clock);
    this.syncResets();
    if (this.player.isStaggered(clock)) this.stunAge += realDt;
    this.heavyVisual.update(realDt, this.player, clock, world);
  }

  render(ctx, clock) {
    const charge = this.heavyVisual.bodyPose(this.player, clock);
    const stunned = this.player.isStaggered(clock);
    ctx.save();
    if (charge) ctx.translate(charge.offsetX, charge.offsetY);
    this.applyStunTransform(ctx, clock, stunned);
    RegenGlow.render(ctx, this.player.x, this.player.y, this.player.radius, this.healGlowStrength(), this.glowTime);
    ctx.globalAlpha = this.player.isDashInvincible(clock) ? 0.45 : 1;
    this.renderWeapon(ctx, clock);
    ctx.fillStyle = clock < this.player.hitFlashUntil ? CONFIG.theme.hitFlash : this.player.classDef.color;
    ctx.strokeStyle = charge ? charge.color : CONFIG.theme.outline;
    ctx.lineWidth = charge ? charge.outlineWidth : 4;
    this.traceBody(ctx, clock, charge);
    ctx.fill();
    ctx.stroke();
    if (stunned) this.shadeBody(ctx, clock);
    if (this.player.inStance(clock)) this.renderStanceOutline(ctx);
    this.renderWeaponFront(ctx, clock);
    ctx.restore();
    if (stunned) this.renderStagger(ctx, clock);
    this.heavyVisual.render(ctx, this.player, clock);
    this.renderFeedback(ctx, clock);
  }

  renderFeedback(ctx, clock) {
    if (!this.player.feedback || clock < this.player.feedback.startsAt || clock >= this.player.feedback.until) return;
    const remaining = (this.player.feedback.until - clock) / CONFIG.feedback.textDuration;
    ctx.save();
    ctx.globalAlpha = remaining;
    ctx.fillStyle = this.player.feedback.color;
    ctx.strokeStyle = CONFIG.theme.outline;
    ctx.lineWidth = 3;
    ctx.font = `bold 20px ${CONFIG.theme.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const y = this.player.y - this.player.radius - 22 - (1 - remaining) * 16;
    ctx.strokeText(this.player.feedback.text, this.player.x, y);
    ctx.fillText(this.player.feedback.text, this.player.x, y);
    ctx.restore();
  }

  renderStanceOutline(ctx) {
    const { width, offset, color } = CONFIG.defend.stanceOutline;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.arc(this.player.x, this.player.y, this.player.radius + offset, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  shadeBody(ctx, clock) {
    const { body } = CONFIG.combat.stun;
    const { shadeColor } = CONFIG.combat.staggerIndicator;
    const elapsed = this.player.stunElapsed(clock);
    const wave = 0.5 + 0.5 * Math.sin(Math.PI * 2 * body.outline.frequency * elapsed);
    ctx.save();
    ctx.globalAlpha = 1 - body.brightness;
    ctx.fillStyle = shadeColor;
    ctx.fill();
    ctx.globalAlpha = body.tint;
    ctx.fillStyle = this.player.stunColor;
    ctx.fill();
    ctx.globalAlpha = body.outline.minOpacity + (1 - body.outline.minOpacity) * wave;
    ctx.strokeStyle = this.player.stunColor;
    ctx.lineWidth = body.outline.width;
    ctx.stroke();
    ctx.restore();
  }

  applyStunTransform(ctx, clock, stunned) {
    const { body, onset, recovery } = CONFIG.combat.stun;
    let scale = 1;
    const sincePop = clock - this.player.recoverPopAt;
    if (sincePop >= 0 && sincePop < recovery.bounce.duration) {
      const progress = sincePop / recovery.bounce.duration;
      const rise = progress < 0.5 ? 1 - (1 - progress * 2) ** 2 : 1 - this.easeOutBack((progress - 0.5) * 2);
      scale = 1 + (recovery.bounce.peak - 1) * rise;
    }
    let angle = 0;
    let jitterX = 0;
    let jitterY = 0;
    if (stunned) {
      const elapsed = this.player.stunElapsed(clock);
      angle = (body.sway.degrees * Math.PI / 180) * Math.sin(Math.PI * 2 * body.sway.frequency * elapsed);
      const { amplitude, frequency, duration } = onset.jitter;
      const fade = Math.max(0, 1 - this.stunAge / duration);
      jitterX = amplitude * fade * Math.sin(Math.PI * 2 * frequency * this.stunAge);
      jitterY = amplitude * fade * Math.cos(Math.PI * 2 * frequency * this.stunAge * 1.3);
    }
    if (scale === 1 && angle === 0 && jitterX === 0 && jitterY === 0) return;
    ctx.translate(this.player.x + jitterX, this.player.y + jitterY);
    ctx.rotate(angle);
    ctx.scale(scale, scale);
    ctx.translate(-this.player.x, -this.player.y);
  }

  renderStagger(ctx, clock) {
    const { stun } = CONFIG.combat;
    const elapsed = this.player.stunElapsed(clock);
    const remaining = this.player.staggerDuration - elapsed;
    StunIndicator.renderStars(ctx, this.player.x, this.player.y, this.player.radius, stun.stars.count[this.player.staggerType], this.player.stunColor, elapsed, this.player.staggerDuration);
    const centerY = this.player.y + this.player.radius + stun.bar.offset + stun.bar.height / 2;
    StunIndicator.renderBar(ctx, this.player.x, centerY, stun.bar, remaining / this.player.staggerDuration, this.player.stunColor, remaining);
  }

  traceBody(ctx, clock, charge = null) {
    if (charge) {
      ctx.save();
      ctx.translate(this.player.x, this.player.y);
      ctx.rotate(charge.angle);
      ctx.scale(charge.along, charge.across);
      ctx.rotate(-charge.angle);
      ctx.translate(-this.player.x, -this.player.y);
    }
    this.traceSquashedBody(ctx, clock);
    if (charge) ctx.restore();
  }

  traceSquashedBody(ctx, clock) {
    ctx.beginPath();
    const amount = this.squashAmount(clock);
    if (amount === 0) {
      ctx.arc(this.player.x, this.player.y, this.player.radius, 0, Math.PI * 2);
      return;
    }
    const { along, across } = this.player.squash.settings;
    ctx.save();
    ctx.translate(this.player.x, this.player.y);
    ctx.rotate(this.player.squash.angle);
    ctx.scale(1 + (along - 1) * amount, 1 + (across - 1) * amount);
    ctx.arc(0, 0, this.player.radius, 0, Math.PI * 2);
    ctx.restore();
  }

  squashAmount(clock) {
    if (!this.player.squash) return 0;
    const { hold, release } = this.player.squash.settings;
    const elapsed = clock - this.player.squash.startedAt;
    if (elapsed < hold) return 1;
    if (elapsed < hold + release) {
      const progress = (elapsed - hold) / release;
      return this.player.squash.settings.releaseEase === 'outBack' ? 1 - this.easeOutBack(progress) : 1 - progress;
    }
    return 0;
  }

  easeOutBack(t) {
    const c1 = CONFIG.heavyAttack.poseOvershoot;
    const c3 = c1 + 1;
    return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2;
  }

  renderHeavyPreview() {}

  renderWeapon() {}

  renderWeaponFront() {}
}
