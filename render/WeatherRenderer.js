import { CONFIG } from '../data/config.js';
import { WEATHER_BOX } from '../data/weather.js';
import { Smoothness } from '../systems/Smoothness.js';
import { SeededRandom } from './SeededRandom.js';

export class WeatherRenderer {
  constructor(system) {
    this.system = system;
    const random = new SeededRandom(CONFIG.mapVisuals.mapSeed).fork(210);
    const factor = CONFIG.mapVisuals.detailLevels[CONFIG.mapVisuals.mapDetailLevel].particles;
    this.particles = new Map(system.entries.map((entry) => {
      const { drops, flakes, streaks } = entry.settings;
      const { count } = drops ?? flakes ?? streaks;
      return [entry, Array.from({ length: Math.round(count * factor) }, () => ({ x: random.next(), y: random.next(), pace: random.next(), size: random.next(), phase: random.next() * Math.PI * 2, rank: random.next() }))];
    }));
  }

  static mix(min, max, share) {
    return min + (max - min) * share;
  }

  static wrap(value, from, size) {
    return from + ((((value - from) % size) + size) % size);
  }

  place(x, y, view) {
    const { width, height } = WEATHER_BOX;
    return {
      x: WeatherRenderer.wrap(x, (view.left + view.right - width) / 2, width),
      y: WeatherRenderer.wrap(y, (view.top + view.bottom - height) / 2, height),
    };
  }

  falling(entry, view, speedX, speedY) {
    const { width, height } = WEATHER_BOX;
    const { time } = this.system;
    const even = entry.biome ? entry.biome.cover(view) === 'inside' : this.system.map.biomes.every((biome) => biome.cover(view) === 'none');
    const particles = this.particles.get(entry);
    return particles.slice(0, Math.ceil(particles.length * Smoothness.look.weather))
      .map((particle) => ({ particle, ...this.place(particle.x * width + speedX(particle) * time, particle.y * height + speedY(particle) * time, view) }))
      .filter(({ particle, x, y }) => !this.isDry({ x, y }) && particle.rank < (even ? entry.level : this.system.strength(entry, { x, y })));
  }

  isDry(point) {
    return this.system.map.landscape?.moonglass?.onWater(point) ?? false;
  }

  render(ctx, view, cue) {
    const visible = 1 - cue * WEATHER_BOX.cueFade;
    const center = { x: (view.left + view.right) / 2, y: (view.top + view.bottom) / 2 };
    ctx.save();
    ctx.lineCap = 'round';
    for (const entry of this.system.entries) {
      const { tint, drops, splashes, flakes, streaks } = entry.settings;
      if (entry.level === 0 || (entry.biome && entry.biome.cover(view) === 'none')) continue;
      ctx.globalAlpha = tint.opacity * this.system.strength(entry, center) * visible;
      ctx.fillStyle = tint.color;
      ctx.fillRect(view.left, view.top, view.right - view.left, view.bottom - view.top);
      if (splashes) this.renderSplashes(ctx, entry, view, splashes, visible);
      if (drops) this.renderDrops(ctx, entry, view, drops, visible);
      if (flakes) this.renderFlakes(ctx, entry, view, flakes, visible);
      if (streaks) this.renderStreaks(ctx, entry, view, streaks, visible);
    }
    ctx.restore();
  }

  renderDrops(ctx, entry, view, { minLength, maxLength, minSpeed, maxSpeed, lean, width, color, opacity }, visible) {
    const speed = ({ pace }) => WeatherRenderer.mix(minSpeed, maxSpeed, pace);
    ctx.globalAlpha = opacity * visible;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    for (const { particle, x, y } of this.falling(entry, view, (drop) => speed(drop) * lean, speed)) {
      const length = WeatherRenderer.mix(minLength, maxLength, particle.size);
      ctx.moveTo(x, y);
      ctx.lineTo(x - lean * length, y - length);
    }
    ctx.stroke();
  }

  renderSplashes(ctx, entry, view, { count, period, size, width, color, opacity }, visible) {
    const { time } = this.system;
    const scatter = (value) => (((Math.sin(value) * 43758.5453) % 1) + 1) % 1;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    for (let index = 0; index < count; index++) {
      const cycle = time / period + index / count;
      const round = Math.floor(cycle);
      const age = cycle - round;
      const at = this.place(scatter(index * 12.9898 + round * 78.233) * WEATHER_BOX.width, scatter(index * 39.3468 + round * 11.135) * WEATHER_BOX.height, view);
      if (this.isDry(at) || scatter(index * 7.13) >= this.system.strength(entry, at)) continue;
      ctx.globalAlpha = opacity * (1 - age) * visible;
      ctx.beginPath();
      ctx.ellipse(at.x, at.y, size * (0.25 + age * 0.75), size * (0.25 + age * 0.75) * 0.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  renderFlakes(ctx, entry, view, { minSize, maxSize, minSpeed, maxSpeed, minDrift, maxDrift, sway, swayRate, color, opacity }, visible) {
    const { time } = this.system;
    ctx.globalAlpha = opacity * visible;
    ctx.fillStyle = color;
    ctx.beginPath();
    for (const { particle, x, y } of this.falling(entry, view, ({ pace }) => WeatherRenderer.mix(minDrift, maxDrift, pace), ({ size }) => WeatherRenderer.mix(minSpeed, maxSpeed, size))) {
      const radius = WeatherRenderer.mix(minSize, maxSize, particle.size ** 2);
      const swayed = x + Math.sin(time * swayRate * Math.PI * 2 * (0.5 + particle.pace * 0.5) + particle.phase) * sway * particle.size;
      ctx.moveTo(swayed + radius, y);
      ctx.arc(swayed, y, radius, 0, Math.PI * 2);
    }
    ctx.fill();
  }

  renderStreaks(ctx, entry, view, { minLength, maxLength, minSpeed, maxSpeed, lean, wave, width, color, opacity }, visible) {
    const { time } = this.system;
    const speed = ({ pace }) => WeatherRenderer.mix(minSpeed, maxSpeed, pace);
    ctx.globalAlpha = opacity * visible;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    for (const { particle, x, y } of this.falling(entry, view, speed, (grain) => speed(grain) * lean)) {
      const length = WeatherRenderer.mix(minLength, maxLength, particle.size);
      const lift = Math.sin(time * 2 + particle.phase) * wave;
      ctx.moveTo(x, y + lift);
      ctx.quadraticCurveTo(x - length / 2, y + lift - length * lean + wave * 0.4, x - length, y + lift - length * lean);
    }
    ctx.stroke();
  }
}
