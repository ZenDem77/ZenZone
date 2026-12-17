export class WaterDroplet {
  constructor(x, y, angle, settings) {
    this.x = x;
    this.y = y;
    this.angle = angle;
    this.settings = settings;
    this.distance = settings.distance * (0.7 + Math.random() * 0.6);
    this.age = 0;
  }

  get alive() {
    return this.age < this.settings.duration;
  }

  update(realDt) {
    this.age += realDt;
  }

  render(ctx) {
    const { duration, lift, radius, color, outline } = this.settings;
    const progress = Math.min(1, this.age / duration);
    const travel = this.distance * (1 - (1 - progress) ** 2);
    const x = this.x + Math.cos(this.angle) * travel;
    const y = this.y + Math.sin(this.angle) * travel - lift * 4 * progress * (1 - progress);
    ctx.save();
    ctx.globalAlpha = 1 - progress * progress;
    ctx.fillStyle = color;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(x, y, radius * (1 - progress * 0.4), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}
