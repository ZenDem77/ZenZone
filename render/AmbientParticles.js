import { PictureShelf } from './PictureShelf.js';

export class AmbientParticles {
  constructor(random, look, createCanvas) {
    this.createCanvas = createCanvas;
    this.shelf = new PictureShelf();
    this.look = look;
    this.random = random;
    this.particles = null;
  }

  get settings() {
    return this.look;
  }

  create(view) {
    const { particles, detailLevels, mapDetailLevel } = this.settings;
    const factor = detailLevels[mapDetailLevel].particles;
    const random = this.random;
    const place = () => ({ x: random.range(view.left, view.right), y: random.range(view.top, view.bottom) });
    const seeds = Array.from({ length: Math.round(particles.seeds.count * factor) }, () => ({
      ...place(),
      kind: 'seed',
      vx: random.range(particles.seeds.minSpeed, particles.seeds.maxSpeed),
      vy: 0,
      phase: random.next() * Math.PI * 2,
    }));
    const leaves = Array.from({ length: Math.round(particles.leaves.count * factor) }, () => ({
      ...place(),
      kind: 'leaf',
      vx: random.range(particles.leaves.minDrift, particles.leaves.maxDrift),
      vy: random.range(particles.leaves.minFall, particles.leaves.maxFall),
      phase: random.next() * Math.PI * 2,
      rotation: random.next() * Math.PI * 2,
      spin: (random.next() < 0.5 ? -1 : 1) * particles.leaves.spinDegrees * (Math.PI / 180),
      color: random.pick(particles.leaves.colors),
    }));
    return [...seeds, ...leaves];
  }

  update(dt) {
    if (!this.particles) return;
    for (const particle of this.particles) {
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      if (particle.kind === 'leaf') particle.rotation += particle.spin * dt;
    }
  }

  wrapInto(particle, view) {
    const { wrapMargin } = this.settings.particles;
    const left = view.left - wrapMargin;
    const top = view.top - wrapMargin;
    const width = view.right - view.left + wrapMargin * 2;
    const height = view.bottom - view.top + wrapMargin * 2;
    particle.x = ((((particle.x - left) % width) + width) % width) + left;
    particle.y = ((((particle.y - top) % height) + height) % height) + top;
  }

  edgeFade(x, y, view) {
    const { fadeMargin } = this.settings.particles;
    const distance = Math.min(x - view.left, view.right - x, y - view.top, view.bottom - y);
    return Math.min(1, Math.max(0, distance / fadeMargin));
  }

  render(ctx, view, time, presence = 1) {
    if (presence <= 0) return;
    this.particles ??= this.create(view);
    const { seeds, leaves } = this.settings.particles;
    ctx.save();
    ctx.lineCap = 'round';
    for (const particle of this.particles) {
      this.wrapInto(particle, view);
      if (particle.kind === 'seed') {
        const y = particle.y + seeds.bob * Math.sin(Math.PI * 2 * seeds.bobFrequency * time + particle.phase);
        const alpha = this.edgeFade(particle.x, y, view) * seeds.opacity * presence;
        if (alpha <= 0) continue;
        this.renderSeed(ctx, particle.x, y, alpha, seeds);
      } else {
        const x = particle.x + leaves.sway * Math.sin(Math.PI * 2 * leaves.swayFrequency * time + particle.phase);
        const alpha = this.edgeFade(x, particle.y, view) * presence;
        if (alpha <= 0) continue;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = particle.color;
        ctx.beginPath();
        ctx.ellipse(x, particle.y, leaves.width / 2, leaves.height / 2, particle.rotation, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  renderSeed(ctx, x, y, alpha, seeds) {
    const half = Math.ceil(Math.max(seeds.radius, seeds.fluff)) + 1;
    ctx.globalAlpha = alpha;
    ctx.drawImage(this.shelf.take('seed', () => this.paintSeed(seeds, half)), x - half, y - half, half * 2, half * 2);
  }

  paintSeed(seeds, half) {
    const { pictureScale } = this.settings.particles;
    const picture = this.createCanvas(half * 2 * pictureScale, half * 2 * pictureScale);
    const ctx = picture.getContext('2d');
    ctx.scale(pictureScale, pictureScale);
    ctx.translate(half, half);
    ctx.lineCap = 'round';
    ctx.fillStyle = seeds.color;
    ctx.strokeStyle = seeds.color;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, seeds.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    for (let index = -1; index <= 1; index++) {
      const angle = -Math.PI / 2 + index * 0.6;
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(angle) * seeds.fluff, Math.sin(angle) * seeds.fluff);
    }
    ctx.stroke();
    return picture;
  }
}
