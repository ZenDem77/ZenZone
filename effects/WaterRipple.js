export class WaterRipple {
  constructor(x, y, pond, settings, { scale = 1, delay = 0 } = {}) {
    this.x = x;
    this.y = y;
    this.pond = pond;
    this.settings = settings;
    this.scale = scale;
    this.age = -delay;
  }

  get alive() {
    return this.age < this.settings.duration;
  }

  update(realDt) {
    this.age += realDt;
  }

  render(ctx) {
    if (this.age < 0) return;
    const { startRadius, endRadius, duration, lineWidth, opacity, color, inner } = this.settings;
    const progress = this.age / duration;
    const spread = 1 - (1 - progress) ** 2;
    const radius = (startRadius + (endRadius - startRadius) * spread) * this.scale;
    const strength = opacity * (1 - progress) ** 1.5;
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth * (1 - progress * 0.5);
    ctx.globalAlpha = strength;
    ctx.beginPath();
    ctx.arc(this.x, this.y, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = strength * inner.opacity;
    ctx.beginPath();
    ctx.arc(this.x, this.y, radius * inner.share, 0, Math.PI * 2);
    ctx.stroke();
  }
}
