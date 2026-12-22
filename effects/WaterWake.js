export class WaterWake {
  constructor(x, y, pond, angle, radius, strength, settings) {
    this.x = x;
    this.y = y;
    this.pond = pond;
    this.angle = angle;
    this.radius = radius;
    this.strength = strength;
    this.settings = settings;
    this.age = 0;
  }

  get alive() {
    return this.age < this.settings.duration;
  }

  update(realDt) {
    this.age += realDt;
  }

  render(ctx) {
    const { duration, spread, length, lineWidth, opacity, color } = this.settings;
    const progress = this.age / duration;
    const out = this.radius * 0.85 + spread * this.strength * (1 - (1 - progress) ** 2);
    const reach = length * this.strength * (0.6 + progress * 0.4);
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);
    ctx.globalAlpha = opacity * Math.min(1, this.strength) * (1 - progress);
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth * (1 - progress * 0.6);
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(reach * 0.4, side * out * 0.8);
      ctx.quadraticCurveTo(0, side * out, -reach * 0.6, side * out * 1.15);
      ctx.stroke();
    }
    ctx.restore();
  }
}
