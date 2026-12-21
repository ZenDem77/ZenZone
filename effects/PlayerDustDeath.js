import { CONFIG } from '../data/config.js';
import { SeededRandom } from '../render/SeededRandom.js';

export class PlayerDustDeath {
  constructor(player, clock, settings = CONFIG.deathEffects.player) {
    this.settings = settings;
    this.x = player.x;
    this.y = player.y;
    this.radius = player.radius;
    this.age = 0;
    const angle = (settings.wind.angle * Math.PI) / 180;
    this.wind = { x: Math.cos(angle), y: Math.sin(angle) };
    const random = new SeededRandom(settings.seed);
    this.half = Math.ceil(settings.snapshotRadius);
    this.snapshot = this.capture(player, clock);
    this.cracks = this.buildCracks(random.fork(1));
    this.particles = this.buildParticles(random.fork(2));
    this.dustDuration = Math.max(0, ...this.particles.map((particle) => particle.delay + particle.life));
  }

  get finished() {
    return this.age >= this.settings.crack.duration + this.dustDuration;
  }

  capture(player, clock) {
    const canvas = document.createElement('canvas');
    canvas.width = this.half * 2;
    canvas.height = this.half * 2;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.translate(this.half - player.x, this.half - player.y);
    player.renderSilhouette(ctx, clock);
    return canvas;
  }

  buildCracks(random) {
    const { count, segments, jitter } = this.settings.crack;
    return Array.from({ length: count }, (_, index) => {
      const base = (index / count) * Math.PI * 2 + random.range(-jitter, jitter);
      const points = [{ x: 0, y: 0 }];
      for (let step = 1; step <= segments; step++) {
        const angle = base + random.range(-jitter, jitter);
        const distance = (this.radius * step) / segments;
        points.push({ x: Math.cos(angle) * distance, y: Math.sin(angle) * distance });
      }
      return points;
    });
  }

  buildParticles(random) {
    const { dust, wind } = this.settings;
    const size = this.half * 2;
    const pixels = this.snapshot.getContext('2d').getImageData(0, 0, size, size).data;
    const center = Math.floor(dust.grain / 2);
    const grains = [];
    for (let y = 0; y < size; y += dust.grain) {
      for (let x = 0; x < size; x += dust.grain) {
        const index = (Math.min(size - 1, y + center) * size + Math.min(size - 1, x + center)) * 4;
        const alpha = pixels[index + 3] / 255;
        if (alpha < dust.minAlpha) continue;
        const shade = 1 - random.next() * dust.darken;
        const [r, g, b] = [0, 1, 2].map((channel) => Math.round(pixels[index + channel] * shade));
        grains.push({ x: x + center - this.half, y: y + center - this.half, alpha, color: `rgb(${r}, ${g}, ${b})` });
      }
    }
    const along = grains.map((grain) => grain.x * this.wind.x + grain.y * this.wind.y);
    const front = Math.max(...along);
    const range = front - Math.min(...along) || 1;
    const spread = (wind.spread * Math.PI) / 180;
    return grains.map((grain, index) => {
      const turn = random.range(-spread, spread);
      const cos = Math.cos(turn);
      const sin = Math.sin(turn);
      return {
        ...grain,
        delay: ((front - along[index]) / range) * dust.release + random.next() * dust.releaseJitter,
        life: dust.life * (1 + random.range(-dust.lifeJitter, dust.lifeJitter)),
        size: dust.size * (1 + random.range(-dust.sizeJitter, dust.sizeJitter)),
        dx: this.wind.x * cos - this.wind.y * sin,
        dy: this.wind.x * sin + this.wind.y * cos,
        speed: random.range(0.7, 1.3),
        lift: random.range(0.5, 1.5),
        phase: random.range(0, Math.PI * 2),
      };
    });
  }

  update(realDt) {
    this.age += realDt;
  }

  render(ctx) {
    const { crack } = this.settings;
    if (this.age < crack.duration) {
      this.renderCracked(ctx, this.age / crack.duration);
      return;
    }
    this.renderDust(ctx, this.age - crack.duration);
  }

  renderCracked(ctx, progress) {
    const { crack } = this.settings;
    const x = this.x + Math.sin(this.age * 90) * crack.shake * progress;
    ctx.drawImage(this.snapshot, x - this.half, this.y - this.half);
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, this.y, this.radius, 0, Math.PI * 2);
    ctx.clip();
    ctx.strokeStyle = crack.color;
    ctx.lineWidth = crack.width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    this.cracks.forEach((points) => this.traceCrack(ctx, points, x, progress));
    ctx.restore();
  }

  traceCrack(ctx, points, x, progress) {
    const reach = progress * (points.length - 1);
    ctx.beginPath();
    ctx.moveTo(x + points[0].x, this.y + points[0].y);
    for (let index = 1; index < points.length; index++) {
      const amount = Math.min(1, reach - (index - 1));
      if (amount <= 0) break;
      const from = points[index - 1];
      const to = points[index];
      ctx.lineTo(x + from.x + (to.x - from.x) * amount, this.y + from.y + (to.y - from.y) * amount);
    }
    ctx.stroke();
  }

  renderDust(ctx, time) {
    const { dust, wind } = this.settings;
    const side = { x: -this.wind.y, y: this.wind.x };
    ctx.save();
    this.particles.forEach((particle) => {
      const elapsed = Math.max(0, time - particle.delay);
      if (elapsed >= particle.life) return;
      const progress = elapsed / particle.life;
      const travel = wind.strength * particle.speed * elapsed * elapsed;
      const sway = Math.sin(elapsed * wind.gust.frequency * Math.PI * 2 + particle.phase) * wind.gust.amplitude * progress;
      const x = this.x + particle.x + particle.dx * travel + side.x * sway;
      const y = this.y + particle.y + particle.dy * travel + side.y * sway - wind.lift * particle.lift * elapsed;
      const size = particle.size * (1 - progress * (1 - dust.endSize));
      ctx.globalAlpha = particle.alpha * (1 - progress);
      ctx.fillStyle = particle.color;
      ctx.fillRect(x - size / 2, y - size / 2, size, size);
    });
    ctx.restore();
  }
}
