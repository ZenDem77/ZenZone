export class GlowLineEffect {
  constructor(color, settings) {
    this.color = color;
    this.settings = settings;
    this.age = 0;
    this.points = [];
    this.finished = false;
  }

  addPoint(x, y) {
    this.points.push({ x, y, at: this.age });
  }

  finish() {
    this.finished = true;
  }

  get alive() {
    if (!this.finished) return true;
    const last = this.points[this.points.length - 1];
    return Boolean(last) && this.age - last.at < this.settings.duration;
  }

  update(realDt) {
    this.age += realDt;
  }

  render(ctx) {
    const { width, opacity, duration, blur } = this.settings;
    ctx.save();
    ctx.strokeStyle = this.color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.shadowColor = this.color;
    ctx.shadowBlur = blur;
    for (let i = 1; i < this.points.length; i++) {
      const from = this.points[i - 1];
      const to = this.points[i];
      const life = 1 - (this.age - to.at) / duration;
      if (life <= 0) continue;
      ctx.globalAlpha = opacity * Math.min(1, life);
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();
    }
    ctx.restore();
  }
}
