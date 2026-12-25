import { SLASH_COLORS } from '../../data/katana/slashes.js';
import { Comfort } from '../../systems/Comfort.js';

const TAU = Math.PI * 2;

export class StillWorld {
  constructor(camera, settings, at) {
    this.camera = camera;
    this.at = at;
    this.settings = settings;
    this.age = 0;
  }

  get alive() {
    const { enter, hold, leave } = this.settings;
    return this.age < enter + hold + leave;
  }

  update(realDt) {
    this.age += realDt;
  }

  get strength() {
    const { enter, hold, leave } = this.settings;
    if (this.age < enter) return this.age / enter;
    return 1 - Math.max(0, (this.age - enter - hold) / leave) ** 1.4;
  }

  render(ctx) {
    const { opacity, shade } = this.settings;
    const { left, top, right, bottom } = this.camera.visibleBounds();
    const area = [left - 60, top - 60, right - left + 120, bottom - top + 120];
    ctx.save();
    ctx.globalCompositeOperation = 'saturation';
    ctx.globalAlpha = opacity * this.strength;
    ctx.fillStyle = '#808080';
    ctx.fillRect(...area);
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha = shade * this.strength * (Comfort.reduceFlashes ? 0.5 : 1);
    ctx.fillStyle = SLASH_COLORS.deep;
    ctx.fillRect(...area);
    ctx.restore();
  }

  renderUnder(ctx) {
    const { radius, grow, opacity, line, craters } = this.settings.moon;
    const { x, y } = this.at;
    const size = radius + grow * (1 - Math.exp(-this.age * 5));
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = opacity * this.strength;
    ctx.fillStyle = SLASH_COLORS.silver;
    ctx.beginPath();
    ctx.arc(0, 0, size, 0, TAU);
    ctx.fill();
    ctx.globalAlpha *= 0.55;
    ctx.fillStyle = SLASH_COLORS.lilac;
    craters.forEach(([along, across, share]) => {
      ctx.beginPath();
      ctx.arc(along * size, across * size, share * size, 0, TAU);
      ctx.fill();
    });
    ctx.globalAlpha = this.strength;
    ctx.strokeStyle = SLASH_COLORS.core;
    ctx.lineWidth = line;
    ctx.beginPath();
    ctx.arc(0, 0, size, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }
}
