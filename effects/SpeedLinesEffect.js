export class SpeedLinesEffect {
  constructor(x, y, angle, range, settings, strength = 1) {
    this.settings = settings;
    this.angle = angle;
    this.age = 0;
    const direction = { x: Math.cos(angle), y: Math.sin(angle) };
    const side = { x: -direction.y, y: direction.x };
    this.lines = Array.from({ length: settings.count }, () => {
      const along = Math.random() * range * 0.8;
      const lateral = (Math.random() * 2 - 1) * settings.lateral * strength;
      return {
        x: x + direction.x * along + side.x * lateral,
        y: y + direction.y * along + side.y * lateral,
        length: (settings.minLength + Math.random() * (settings.maxLength - settings.minLength)) * strength,
      };
    });
  }

  get alive() {
    return this.age < this.settings.duration;
  }

  update(realDt) {
    this.age += realDt;
  }

  render(ctx) {
    const { duration, width, color, opacity } = this.settings;
    const progress = Math.min(1, this.age / duration);
    const dx = Math.cos(this.angle);
    const dy = Math.sin(this.angle);
    ctx.save();
    ctx.globalAlpha = opacity * (1 - progress);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    for (const line of this.lines) {
      const shift = line.length * progress;
      const length = line.length * (1 - progress * 0.5);
      ctx.beginPath();
      ctx.moveTo(line.x + dx * shift, line.y + dy * shift);
      ctx.lineTo(line.x + dx * (shift + length), line.y + dy * (shift + length));
      ctx.stroke();
    }
    ctx.restore();
  }
}
