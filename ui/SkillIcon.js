import { CONFIG } from '../data/config.js';
import { TouchMode } from '../systems/TouchMode.js';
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

  render(ctx, place, glyph, state) {
    const settings = this.settings;
    const { size, key } = this.layout;
    const radius = size / 2;
    ctx.save();
    ctx.translate(place.x, place.y);
    const scale = this.scale() * place.scale;
    ctx.scale(scale, scale);
    if (state.stunned) ctx.globalAlpha = settings.stunned.opacity;
    this.renderBackground(ctx, radius);
    if (state.locked || state.gray) this.renderShade(ctx, radius);
    if (state.charge) this.renderCharge(ctx, radius, state.charge, state.locked);
    if (state.mark) this.renderMark(ctx, radius, state.mark);
    else this.renderGlyph(ctx, radius, glyph, state.locked || state.gray);
    if (state.cooldown) this.renderCooldown(ctx, radius, state.cooldown, state.locked ? settings.locked.timeY : 0);
    if (state.locked) this.renderPadlock(ctx, Boolean(state.cooldown));
    if (state.stunned) this.renderTint(ctx, radius, state.stunned);
    this.renderOutline(ctx, radius, state);
    if (state.ring) this.renderRing(ctx, radius, state.ring);
    if (state.mark?.next || state.pulse) this.renderPulse(ctx, radius);
    if (state.closing) this.renderClosing(ctx, radius, state.closing);
    if (state.pips) this.renderPips(ctx, radius, state.pips);
    if (state.locked) ctx.globalAlpha *= settings.locked.keyOpacity;
    if (!TouchMode.on) this.renderKey(ctx, radius, key);
    ctx.restore();
  }

  renderShade(ctx, radius) {
    const { color, opacity } = this.settings.locked.shade;
    ctx.save();
    ctx.globalAlpha *= opacity;
    ctx.fillStyle = color;
    this.circle(ctx, radius);
    ctx.fill();
    ctx.restore();
  }

  renderPadlock(ctx, cooling) {
    const { width, height, corner, shackle, rise, line, color, edge, edgeWidth, hole, y, coolingY } = this.settings.locked.padlock;
    ctx.save();
    ctx.translate(0, cooling ? coolingY : y);
    ctx.lineCap = 'butt';
    const bow = (stroke, thickness) => {
      ctx.beginPath();
      ctx.moveTo(-shackle, -height / 2 + 1);
      ctx.lineTo(-shackle, -height / 2 - rise);
      ctx.arc(0, -height / 2 - rise, shackle, Math.PI, 0);
      ctx.lineTo(shackle, -height / 2 + 1);
      ctx.strokeStyle = stroke;
      ctx.lineWidth = thickness;
      ctx.stroke();
    };
    bow(edge, line + edgeWidth);
    ctx.beginPath();
    ctx.roundRect(-width / 2, -height / 2, width, height, corner);
    ctx.lineWidth = edgeWidth;
    ctx.stroke();
    bow(color, line);
    ctx.beginPath();
    ctx.roundRect(-width / 2, -height / 2, width, height, corner);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.fillStyle = edge;
    this.circle(ctx, hole);
    ctx.fill();
    ctx.fillRect(-hole / 2, 0, hole, height / 2 - hole);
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

  renderCharge(ctx, radius, charge, locked) {
    const { opacity, shimmer } = this.settings.chargeFill;
    ctx.save();
    this.circle(ctx, radius);
    ctx.clip();
    ctx.globalAlpha *= locked ? this.settings.locked.fillOpacity : opacity;
    ctx.fillStyle = charge.color;
    const height = radius * 2 * charge.fraction;
    ctx.fillRect(-radius, radius - height, radius * 2, height);
    if (charge.full && !locked) {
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

  renderGlyph(ctx, radius, glyph, locked) {
    const { scale, lineWidth, color } = this.settings.glyph;
    ctx.save();
    if (locked) ctx.globalAlpha *= this.settings.locked.glyphOpacity;
    GlyphRenderer.draw(ctx, glyph, radius * scale, { color, lineWidth });
    ctx.restore();
  }

  renderCooldown(ctx, radius, cooldown, textY) {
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
    ctx.strokeText(text, 0, textY);
    ctx.fillText(text, 0, textY);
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
    ctx.strokeStyle = flashing ? readyFlash.color : state.locked ? this.settings.locked.outline : outline.color;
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

  renderMark(ctx, radius, { draw, next }) {
    ctx.save();
    if (!next) ctx.globalAlpha *= this.settings.mark.rest;
    draw(ctx, radius * this.settings.mark.scale);
    ctx.restore();
  }

  renderPulse(ctx, radius) {
    const { color, width, rate, least } = this.settings.mark;
    const { gap } = this.settings.heavy.ring;
    ctx.save();
    ctx.globalAlpha *= least + (1 - least) * (0.5 + 0.5 * Math.sin(Math.PI * 2 * rate * this.time));
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    this.circle(ctx, radius + gap);
    ctx.stroke();
    ctx.restore();
  }

  renderClosing(ctx, radius, share) {
    const { from, width, color, edge, edgeWidth } = this.settings.closing;
    const { gap } = this.settings.heavy.ring;
    ctx.save();
    this.circle(ctx, radius + gap + from * share);
    ctx.strokeStyle = edge;
    ctx.lineWidth = width + edgeWidth;
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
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
    const y = -radius - offset - (pips.gap ?? 0);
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
