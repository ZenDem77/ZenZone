export class WaterDroplet {
  constructor(x, y, angle, settings, scale = 1) {
    this.x = x;
    this.y = y;
    this.angle = angle;
    this.settings = settings;
    this.distance = settings.distance * scale * (0.4 + Math.random() * 0.8);
    this.lift = settings.lift * scale * (0.6 + Math.random() * 0.7);
    this.radius = settings.radius * Math.sqrt(scale) * (0.6 + Math.random() * 0.7);
    this.duration = settings.duration * Math.sqrt(scale) * (0.8 + Math.random() * 0.5);
    this.age = 0;
  }

  get alive() {
    return this.age < this.duration;
  }

  get landing() {
    return { x: this.x + Math.cos(this.angle) * this.distance, y: this.y + Math.sin(this.angle) * this.distance };
  }

  update(realDt) {
    this.age += realDt;
  }

  heightAt(progress) {
    return this.lift * 4 * progress * (1 - progress);
  }

  render(ctx) {
    const { color, outline, shadow } = this.settings;
    const progress = Math.min(1, this.age / this.duration);
    const x = this.x + Math.cos(this.angle) * this.distance * progress;
    const ground = this.y + Math.sin(this.angle) * this.distance * progress;
    const slope = Math.atan2(Math.sin(this.angle) * this.distance - this.lift * 4 * (1 - 2 * progress), Math.cos(this.angle) * this.distance);
    ctx.save();
    ctx.globalAlpha = shadow;
    ctx.fillStyle = outline;
    ctx.beginPath();
    ctx.ellipse(x, ground, this.radius, this.radius * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1 - progress ** 4;
    ctx.fillStyle = color;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(x, ground - this.heightAt(progress), this.radius * 1.35, this.radius * 0.85, slope, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}
