export class StarPortal {
  constructor(x, y, settings) {
    this.x = x;
    this.y = y;
    this.settings = settings;
    this.scale = 0;
    this.rotation = 0;
    this.spiralProgress = null;
  }

  render(ctx) {
    this.renderSpiral(ctx);
    if (this.scale <= 0) return;
    const { outerRadius, innerRadius, color, coreColor, coreRadius, glowBlur } = this.settings;
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rotation);
    ctx.scale(this.scale, this.scale);
    ctx.shadowColor = color;
    ctx.shadowBlur = glowBlur;
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const radius = i % 2 === 0 ? outerRadius : innerRadius;
      const angle = (i * Math.PI) / 4 - Math.PI / 2;
      if (i === 0) ctx.moveTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
      else ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
    }
    ctx.closePath();
    ctx.fill();
    ctx.shadowColor = coreColor;
    ctx.fillStyle = coreColor;
    ctx.beginPath();
    ctx.arc(0, 0, coreRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  renderSpiral(ctx) {
    const progress = this.spiralProgress;
    if (progress === null || progress >= 1) return;
    const { count, startRadius, size, turns } = this.settings.particles;
    ctx.save();
    ctx.fillStyle = this.settings.color;
    ctx.globalAlpha = 1 - progress;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + turns * Math.PI * 2 * progress;
      const radius = startRadius * (1 - progress);
      ctx.beginPath();
      ctx.arc(this.x + Math.cos(angle) * radius, this.y + Math.sin(angle) * radius, size * (1 - progress * 0.5), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
