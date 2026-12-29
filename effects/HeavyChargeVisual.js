import { CONFIG } from '../data/config.js';
import { WholeNumber } from '../systems/WholeNumber.js';

export class HeavyChargeVisual {
  constructor(classHeavy) {
    this.classHeavy = classHeavy;
    this.time = 0;
    this.visibility = 0;
    this.charging = false;
    this.shown = { fraction: 0, multiplier: 0, full: false, steps: 0 };
    this.reset();
  }

  get settings() {
    return { ...CONFIG.heavyAttack, color: this.classHeavy.color };
  }

  reset() {
    this.steps = 0;
    this.stepAt = -Infinity;
    this.fullAt = null;
  }

  update(realDt, player, clock, world) {
    this.time += realDt;
    const { heavy } = player;
    const { fadeIn, fadeOut } = this.settings.bar;
    if (!heavy.charging) {
      this.charging = false;
      this.visibility = Math.max(0, this.visibility - realDt / fadeOut);
      return;
    }
    if (!this.charging) this.reset();
    this.charging = true;
    this.visibility = Math.min(1, this.visibility + realDt / fadeIn);
    const steps = heavy.steps(clock);
    if (steps > this.steps) {
      this.steps = steps;
      this.stepAt = this.time;
    }
    this.shown = { fraction: heavy.fraction(clock), multiplier: heavy.multiplier(clock), full: heavy.isFull(clock), steps: heavy.maxSteps };
    if (this.fullAt === null && this.shown.full) {
      this.fullAt = this.time;
      this.playFull(player, world);
    }
  }

  playFull(player, world) {
    const { color, full } = this.settings;
    const { growth, duration, lineWidth } = full.shockwave;
    world.effects.ring(player.x, player.y, color, { startRadius: player.radius, endRadius: player.radius + growth, duration, lineWidth });
    world.effects.sparks(player.x, player.y, color, full.sparks);
  }

  popScale(startedAt, settings) {
    const age = this.time - startedAt;
    if (age < 0 || age >= settings.duration) return 1;
    return 1 + (settings.scale - 1) * Math.sin((Math.PI * age) / settings.duration);
  }

  easeOutBack(t) {
    const c1 = this.settings.poseOvershoot;
    const c3 = c1 + 1;
    return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2;
  }

  sinceFull() {
    return this.fullAt === null ? null : this.time - this.fullAt;
  }

  bodyPose(player, clock) {
    const { heavy } = player;
    if (!heavy.charging) return null;
    const { outline, color, full } = this.settings;
    const { pullBack, along, across } = this.classHeavy.pose;
    const fraction = heavy.fraction(clock);
    const amount = this.easeOutBack(fraction);
    const angle = player.aimAngle;
    let shakeX = 0;
    let shakeY = 0;
    let pulse = 1;
    const t = this.sinceFull();
    if (t !== null) {
      const wave = 2 * Math.PI * full.shake.frequency * t;
      shakeX = full.shake.amplitude * Math.sin(wave);
      shakeY = full.shake.amplitude * Math.cos(wave * 0.77);
      pulse = 1 + (full.pulse.scale - 1) * (0.5 - 0.5 * Math.cos(2 * Math.PI * full.pulse.frequency * t));
    }
    return {
      angle,
      offsetX: -Math.cos(angle) * pullBack * amount + shakeX,
      offsetY: -Math.sin(angle) * pullBack * amount + shakeY,
      along: (1 + (along - 1) * amount) * pulse,
      across: (1 + (across - 1) * amount) * pulse,
      outlineWidth: outline.from + (outline.to - outline.from) * fraction,
      color,
    };
  }

  render(ctx, player) {
    if (this.visibility <= 0) return;
    const { bar } = this.settings;
    const t = this.sinceFull();
    const full = this.shown.full && t !== null;
    const shake = full ? bar.shake.amplitude * Math.sin(2 * Math.PI * bar.shake.frequency * t) : 0;
    const centerX = player.x + shake;
    const centerY = player.y + player.radius + bar.offset + bar.height / 2;
    ctx.save();
    ctx.globalAlpha = this.visibility;
    this.renderBar(ctx, centerX, centerY, full ? t : null);
    this.renderReadout(ctx, centerX, centerY + bar.height / 2);
    ctx.restore();
  }

  renderBar(ctx, centerX, centerY, sinceFull) {
    const { bar, color, full } = this.settings;
    const scale = this.popScale(this.stepAt, bar.pop);
    const { width, height } = bar;
    const left = -width / 2;
    const top = -height / 2;
    const radius = height / 2;
    const flashing = sinceFull !== null && sinceFull < full.flashDuration;
    const stepFlash = this.time - this.stepAt < bar.pop.duration;
    ctx.save();
    ctx.translate(centerX, centerY);
    ctx.scale(scale, scale);
    ctx.beginPath();
    ctx.roundRect(left, top, width, height, radius);
    ctx.fillStyle = bar.background;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = flashing ? full.flashColor : stepFlash ? bar.flashColor : color;
    ctx.fillRect(left, top, width * this.shown.fraction, height);
    if (sinceFull !== null) this.renderSweep(ctx, left, top, width, height, sinceFull);
    ctx.restore();
    ctx.beginPath();
    ctx.roundRect(left, top, width, height, radius);
    ctx.strokeStyle = bar.outlineColor;
    ctx.lineWidth = bar.outlineWidth;
    ctx.stroke();
    ctx.restore();
  }

  renderSweep(ctx, left, top, width, height, sinceFull) {
    const { sweep } = this.settings.bar;
    const phase = (sinceFull % sweep.interval) / sweep.interval;
    const x = left - sweep.width + (width + sweep.width * 2) * phase;
    const gradient = ctx.createLinearGradient(x - sweep.width, 0, x + sweep.width, 0);
    gradient.addColorStop(0, `${sweep.color}00`);
    gradient.addColorStop(0.5, sweep.color);
    gradient.addColorStop(1, `${sweep.color}00`);
    ctx.globalAlpha *= sweep.opacity;
    ctx.fillStyle = gradient;
    ctx.fillRect(x - sweep.width, top, sweep.width * 2, height);
    ctx.globalAlpha /= sweep.opacity;
  }

  renderReadout(ctx, centerX, barBottom) {
    const { readout, color, pop } = this.settings;
    const text = `${WholeNumber.percent(this.shown.multiplier)}${this.shown.full ? readout.maxSuffix : ''}`;
    const scale = this.popScale(this.stepAt, pop);
    ctx.save();
    ctx.translate(centerX, barBottom + readout.gap + readout.size / 2);
    ctx.scale(scale, scale);
    ctx.font = `bold ${readout.size}px ${CONFIG.theme.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = readout.outlineWidth;
    ctx.strokeStyle = CONFIG.theme.outline;
    ctx.fillStyle = color;
    ctx.strokeText(text, 0, 0);
    ctx.fillText(text, 0, 0);
    ctx.restore();
  }

  withAlpha(color, alpha) {
    return color + Math.round(Math.min(1, Math.max(0, alpha)) * 255).toString(16).padStart(2, '0');
  }

  renderMeleePreview(ctx, player, clock, world) {
    const { heavy } = player;
    if (!heavy.charging) return;
    const preview = this.settings.meleePreview;
    const fraction = heavy.fraction(clock);
    const opacity = preview.opacityFrom + (preview.opacityTo - preview.opacityFrom) * fraction;
    const length = player.heavyTargetDistance(world);
    const width = player.radius * 2 + preview.lane.padding;
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(player.aimAngle);
    this.renderPreviewLane(ctx, length, width, opacity);
    this.renderPreviewFan(ctx, length, player, heavy.isFull(clock), opacity);
    this.renderPreviewMarker(ctx, length, fraction, opacity);
    ctx.restore();
  }

  renderPreviewLane(ctx, length, width, opacity) {
    const { color } = this.settings;
    const { lane, chevrons } = this.settings.meleePreview;
    const half = width / 2;
    const gradient = ctx.createLinearGradient(0, 0, Math.max(1, length), 0);
    gradient.addColorStop(0, this.withAlpha(color, lane.fillFrom));
    gradient.addColorStop(1, this.withAlpha(color, lane.fillTo));
    ctx.globalAlpha = opacity;
    ctx.fillStyle = gradient;
    ctx.fillRect(0, -half, length, width);
    ctx.strokeStyle = color;
    ctx.lineWidth = lane.edgeWidth;
    ctx.globalAlpha = opacity * lane.edgeOpacity;
    ctx.beginPath();
    ctx.moveTo(0, -half);
    ctx.lineTo(length, -half);
    ctx.moveTo(0, half);
    ctx.lineTo(length, half);
    ctx.stroke();
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, -half, length, width);
    ctx.clip();
    ctx.lineWidth = chevrons.width;
    ctx.lineJoin = 'round';
    ctx.globalAlpha = opacity * chevrons.opacity;
    ctx.beginPath();
    for (let x = (this.time * chevrons.speed) % chevrons.spacing; x < length + chevrons.size; x += chevrons.spacing) {
      ctx.moveTo(x - chevrons.size, -chevrons.size);
      ctx.lineTo(x, 0);
      ctx.lineTo(x - chevrons.size, chevrons.size);
    }
    ctx.stroke();
    ctx.restore();
  }

  renderPreviewFan(ctx, length, player, full, opacity) {
    const { color } = this.settings;
    const { fan } = this.settings.meleePreview;
    const half = (player.classDef.heavy.swing.arcDegrees * Math.PI) / 360;
    const radius = player.reach;
    ctx.save();
    ctx.translate(length, 0);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, radius, -half, half);
    ctx.closePath();
    ctx.globalAlpha = opacity * fan.fillOpacity;
    ctx.fillStyle = color;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, radius, -half, half);
    ctx.closePath();
    ctx.globalAlpha = opacity * fan.edgeOpacity;
    ctx.strokeStyle = full ? fan.fullColor : color;
    ctx.lineWidth = fan.edgeWidth;
    ctx.stroke();
    ctx.restore();
  }

  renderPreviewMarker(ctx, length, fraction, opacity) {
    const { color } = this.settings;
    const { marker } = this.settings.meleePreview;
    const half = marker.size / 2;
    const reach = (marker.bracketOpen + (marker.bracketClosed - marker.bracketOpen) * fraction) / 2;
    ctx.save();
    ctx.translate(length, 0);
    ctx.globalAlpha = opacity * marker.opacity;
    ctx.strokeStyle = color;
    ctx.lineWidth = marker.width;
    ctx.beginPath();
    ctx.moveTo(half, 0);
    ctx.lineTo(0, half);
    ctx.lineTo(-half, 0);
    ctx.lineTo(0, -half);
    ctx.closePath();
    ctx.stroke();
    for (const [sx, sy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      ctx.beginPath();
      ctx.moveTo(sx * reach, sy * (reach - marker.bracketArm));
      ctx.lineTo(sx * reach, sy * reach);
      ctx.lineTo(sx * (reach - marker.bracketArm), sy * reach);
      ctx.stroke();
    }
    ctx.restore();
  }
}
