import { CONFIG } from '../data/config.js';

export class StunIndicator {
  static get settings() {
    return CONFIG.combat.stun;
  }

  static blinkVisible(remaining) {
    const { window, frequency } = StunIndicator.settings.blink;
    if (remaining > window) return true;
    return Math.floor(remaining * frequency * 2) % 2 === 0;
  }

  static orbitAngle(elapsed, duration) {
    const { revolutions, endRevolutions } = StunIndicator.settings.stars;
    const boostStart = Math.max(0, duration - StunIndicator.settings.blink.window);
    const boosted = Math.max(0, elapsed - boostStart);
    return Math.PI * 2 * (revolutions * elapsed + (endRevolutions - revolutions) * boosted);
  }

  static starPositions(x, y, radius, count, elapsed, duration) {
    const { orbitOffset, bob } = StunIndicator.settings.stars;
    const base = StunIndicator.orbitAngle(elapsed, duration);
    const lift = bob.amplitude * Math.sin(Math.PI * 2 * bob.frequency * elapsed);
    const orbit = radius + orbitOffset;
    return Array.from({ length: count }, (_, index) => {
      const angle = base + (Math.PI * 2 * index) / count;
      return { x: x + Math.cos(angle) * orbit, y: y + Math.sin(angle) * orbit + lift, angle };
    });
  }

  static drawStar(ctx, x, y, color, scale = 1) {
    const { size, innerRatio, outlineWidth, outlineColor } = StunIndicator.settings.stars;
    const outer = (size / 2) * scale;
    const inner = outer * innerRatio;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const angle = -Math.PI / 2 + (i * Math.PI) / 4;
      const r = i % 2 === 0 ? outer : inner;
      const px = x + Math.cos(angle) * r;
      const py = y + Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = outlineWidth;
    ctx.stroke();
  }

  static renderStars(ctx, x, y, radius, count, color, elapsed, duration) {
    const remaining = duration - elapsed;
    if (!StunIndicator.blinkVisible(remaining)) return;
    ctx.save();
    for (const star of StunIndicator.starPositions(x, y, radius, count, elapsed, duration)) StunIndicator.drawStar(ctx, star.x, star.y, color);
    ctx.restore();
  }

  static renderBar(ctx, centerX, centerY, size, fraction, color, remaining) {
    if (!StunIndicator.blinkVisible(remaining)) return;
    const { background, outlineColor, outlineWidth } = StunIndicator.settings.bar;
    const { width, height } = size;
    const left = centerX - width / 2;
    const top = centerY - height / 2;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(left, top, width, height, height / 2);
    ctx.fillStyle = background;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = color;
    ctx.fillRect(left, top, width * Math.max(0, Math.min(1, fraction)), height);
    ctx.restore();
    ctx.beginPath();
    ctx.roundRect(left, top, width, height, height / 2);
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = outlineWidth;
    ctx.stroke();
    ctx.restore();
  }
}
