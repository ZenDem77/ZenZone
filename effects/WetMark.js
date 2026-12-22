export class WetMark {
  constructor(x, y, angle, strength, settings) {
    this.x = x;
    this.y = y;
    this.angle = angle;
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
    const { duration, opacity, color, width, height } = this.settings;
    ctx.globalAlpha = opacity * this.strength * (1 - this.age / duration);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(this.x, this.y, width, height, this.angle, 0, Math.PI * 2);
    ctx.fill();
  }
}
