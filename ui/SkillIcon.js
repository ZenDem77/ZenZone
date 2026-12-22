import { CONFIG } from '../data/config.js';
import { GlyphRenderer } from './GlyphRenderer.js';

export class SkillIcon {
  constructor(slot) {
    this.slot = slot;
    this.time = 0;
    this.readyAt = -Infinity;
    this.pressedAt = -Infinity;
    this.wasReady = true;
  }

  get settings() {
    return CONFIG.skillCluster;
  }

  get layout() {
    return this.settings.icons[this.slot];
  }

  update(realDt, ready) {
    this.time += realDt;
    const becameReady = ready && !this.wasReady;
    if (becameReady) this.readyAt = this.time;
    this.wasReady = ready;
    return becameReady;
  }

  press() {
    this.pressedAt = this.time;
  }

  scale() {
    const { readyPop, pressShrink } = this.settings;
    let scale = 1;
    const sinceReady = this.time - this.readyAt;
    if (sinceReady >= 0 && sinceReady < readyPop.duration) scale *= 1 + (readyPop.scale - 1) * Math.sin((Math.PI * sinceReady) / readyPop.duration);
    const sincePress = this.time - this.pressedAt;
    if (sincePress >= 0 && sincePress < pressShrink.duration) scale *= 1 - (1 - pressShrink.scale) * Math.sin((Math.PI * sincePress) / pressShrink.duration);
    return scale;
  }

  render(ctx, cornerX, cornerY, glyph, state) {
    const settings = this.settings;
    const { offsetX, offsetY, size, key } = this.layout;
    const radius = size / 2;
    ctx.save();
    ctx.translate(cornerX + offsetX, cornerY + offsetY);
    const scale = this.scale();
    ctx.scale(scale, scale);
    if (state.stunned) ctx.globalAlpha = settings.stunned.opacity;
    this.renderBackground(ctx, radius);
    if (state.charge) this.renderCharge(ctx, radius, state.charge);
    this.renderGlyph(ctx, radius, glyph);
    if (state.cooldown) this.renderCooldown(ctx, radius, state.cooldown);
    if (state.stunned) this.renderTint(ctx, radius, state.stunned);
    this.renderOutline(ctx, radius, state);
    if (state.ring) this.renderRing(ctx, radius, state.ring);
    if (state.pips) this.renderPips(ctx, radius, state.pips);
    this.renderKey(ctx, radius, key);
    ctx.restore();
  }

  circle(ctx, radius) {
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
  }

  renderBackground(ctx, radius) {
    const { background, backgroundOpacity } = this.settings;
    ctx.save();
    ctx.globalAlpha *= backgroundOpacity;
    ctx.fillStyle = background;
    this.circle(ctx, radius);
    ctx.fill();
    ctx.restore();
  }

  renderCharge(ctx, radius, charge) {
    const { opacity, shimmer } = this.settings.chargeFill;
    ctx.save();
    this.circle(ctx, radius);
    ctx.clip();
    ctx.globalAlpha *= opacity;
    ctx.fillStyle = charge.color;
    const height = radius * 2 * charge.fraction;
    ctx.fillRect(-radius, radius - height, radius * 2, height);
    if (charge.full) {
      const phase = (this.time % shimmer.period) / shimmer.period;
      const center = -radius * 2 + phase * radius * 4;
      const band = radius * 2 * shimmer.width;
      const gradient = ctx.createLinearGradient(center - band, -radius, center + band, radius);
      gradient.addColorStop(0, 'rgba(255, 255, 255, 0)');
      gradient.addColorStop(0.5, `rgba(255, 255, 255, ${shimmer.opacity})`);
      gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.globalAlpha = 1;
      ctx.fillStyle = gradient;
      ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
    }
    ctx.restore();
  }

  renderGlyph(ctx, radius, glyph) {
    const { scale, lineWidth, color } = this.settings.glyph;
    GlyphRenderer.draw(ctx, glyph, radius * scale, { color, lineWidth });
  }

  renderCooldown(ctx, radius, cooldown) {
    const { sweepColor, sweepOpacity, fontSize, textColor, textOutline } = this.settings.cooldown;
    const top = -Math.PI / 2;
    ctx.save();
    ctx.globalAlpha *= sweepOpacity;
    ctx.fillStyle = sweepColor;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, radius, top + Math.PI * 2 * cooldown.progress, top + Math.PI * 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.font = `bold ${fontSize}px ${CONFIG.theme.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeStyle = textOutline;
    ctx.lineWidth = 3;
    ctx.fillStyle = textColor;
    const text = cooldown.remaining.toFixed(1);
    ctx.strokeText(text, 0, 0);
    ctx.fillText(text, 0, 0);
    ctx.restore();
  }

  renderTint(ctx, radius, color) {
    ctx.save();
    ctx.globalAlpha *= this.settings.stunned.tint;
    ctx.fillStyle = color;
    this.circle(ctx, radius);
    ctx.fill();
    ctx.restore();
  }

  renderOutline(ctx, radius, state) {
    const { outline, readyFlash, stancePulse } = this.settings;
    const flashing = this.time - this.readyAt < readyFlash.duration;
    ctx.save();
    ctx.lineWidth = flashing ? readyFlash.width : outline.width;
    ctx.strokeStyle = flashing ? readyFlash.color : outline.color;
    ctx.globalAlpha *= flashing ? 1 : outline.opacity;
    this.circle(ctx, radius - outline.width / 2);
    ctx.stroke();
    ctx.restore();
    if (!state.stance) return;
    const wave = 0.5 + 0.5 * Math.sin(Math.PI * 2 * stancePulse.frequency * this.time);
    ctx.save();
    ctx.globalAlpha *= stancePulse.minOpacity + (1 - stancePulse.minOpacity) * wave;
    ctx.strokeStyle = stancePulse.color;
    ctx.lineWidth = stancePulse.width;
    this.circle(ctx, radius + stancePulse.width);
    ctx.stroke();
    ctx.restore();
  }

  renderRing(ctx, radius, { ready, color, remaining, progress }) {
    const { gap, width, track, trackOpacity, readyOpacity, coolingOpacity, fontSize, textGap } = this.settings.heavy.ring;
    const { textColor, textOutline } = this.settings.cooldown;
    const top = -Math.PI / 2;
    ctx.save();
    const opacity = ctx.globalAlpha;
    ctx.lineWidth = width;
    ctx.globalAlpha = opacity * trackOpacity;
    ctx.strokeStyle = track;
    this.circle(ctx, radius + gap);
    ctx.stroke();
    ctx.globalAlpha = opacity * (ready ? readyOpacity : coolingOpacity);
    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.arc(0, 0, radius + gap, top, top + Math.PI * 2 * progress);
    ctx.stroke();
    ctx.globalAlpha = opacity;
    if (!ready) {
      ctx.font = `bold ${fontSize}px ${CONFIG.theme.font}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 3;
      ctx.strokeStyle = textOutline;
      ctx.fillStyle = textColor;
      const y = -radius - gap - textGap;
      ctx.strokeText(remaining.toFixed(1), 0, y);
      ctx.fillText(remaining.toFixed(1), 0, y);
    }
    ctx.restore();
  }

  renderPips(ctx, radius, pips) {
    const { size, gap, offset, filled, empty } = this.settings.pips;
    const total = pips.count * size + (pips.count - 1) * gap;
    const y = -radius - offset;
    ctx.save();
    for (let i = 0; i < pips.count; i++) {
      ctx.beginPath();
      ctx.arc(-total / 2 + size / 2 + i * (size + gap), y, size / 2, 0, Math.PI * 2);
      ctx.fillStyle = i < pips.filled ? filled : empty;
      ctx.fill();
    }
    ctx.restore();
  }

  renderKey(ctx, radius, key) {
    const { size, paddingX, height, background, color, offsetX, offsetY } = this.settings.keyLabel;
    ctx.save();
    ctx.font = `bold ${size}px ${CONFIG.theme.font}`;
    const width = ctx.measureText(key).width + paddingX * 2;
    const x = radius * offsetX;
    const y = radius * offsetY;
    ctx.beginPath();
    ctx.roundRect(x - width / 2, y - height / 2, width, height, height / 2);
    ctx.fillStyle = background;
    ctx.fill();
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(key, x, y + 0.5);
    ctx.restore();
  }
}
