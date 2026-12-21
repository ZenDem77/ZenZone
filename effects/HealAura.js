import { CONFIG } from '../data/config.js';
import { SeededRandom } from '../render/SeededRandom.js';

export class HealAura {
  constructor() {
    this.age = 0;
    this.cycle = -1;
    this.seed = HealAura.newSeed();
    this.layout = null;
  }

  static newSeed() {
    return Math.floor(Math.random() * 2 ** 31);
  }

  get settings() {
    return CONFIG.healAura;
  }

  static createLayout(seed) {
    const { streakCount, particleCount, plusShare, particleArea, variation } = CONFIG.healAura;
    const random = new SeededRandom(seed);
    const streakTotal = random.int(streakCount[0], streakCount[1]);
    const streaks = Array.from({ length: streakTotal }, (_, index) => ({
      spot: (index + 0.5) / streakTotal + random.range(-variation.streakJitter, variation.streakJitter),
      scale: random.range(0.55, 1.45),
      lean: random.range(-0.2, 0.2),
      rank: random.next(),
    }));
    const particles = Array.from({ length: random.int(particleCount[0], particleCount[1]) }, () => ({
      x: random.range(-particleArea.width, particleArea.width),
      y: random.range(particleArea.top, particleArea.bottom),
      size: random.range(0.65, 1.35),
      speed: random.range(1 - variation.riseSpread, 1 + variation.riseSpread),
      plus: random.next() < plusShare,
      rank: random.next(),
    }));
    return {
      streaks,
      particles,
      flip: random.next() < variation.flipChance,
      width: 1 + random.range(-variation.bowlScale, variation.bowlScale),
      depth: 1 + random.range(-variation.bowlScale, variation.bowlScale),
    };
  }

  get cycleDuration() {
    return this.settings.frames.length * this.settings.frameDuration;
  }

  update(dt, strength) {
    if (strength <= 0) {
      if (this.cycle >= 0) this.seed = HealAura.newSeed();
      this.age = 0;
      this.cycle = -1;
      return false;
    }
    this.age += dt;
    const cycle = Math.floor(this.age / this.cycleDuration);
    if (cycle === this.cycle) return false;
    this.cycle = cycle;
    this.layout = HealAura.createLayout(this.seed + cycle * this.settings.variation.cycleSalt);
    return true;
  }

  render(ctx, x, y, radius, strength) {
    if (strength <= 0) return;
    this.layout ??= HealAura.createLayout(this.seed);
    const { frames, frameDuration } = this.settings;
    const frame = frames[Math.floor(this.age / frameDuration) % frames.length];
    ctx.save();
    ctx.globalAlpha *= strength;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    if (frame.bowl) this.renderBowl(ctx, x, y, radius, frame);
    if (frame.streaks) this.renderStreaks(ctx, x, y, radius, frame.streaks);
    if (frame.particles) this.renderParticles(ctx, x, y, radius, frame.particles);
    ctx.restore();
  }

  bowlPoint(x, y, radius, spot, lift = 0) {
    const { bowl } = this.settings;
    const { flip, width, depth } = this.layout;
    const angle = Math.PI - Math.PI * (flip ? 1 - spot : spot);
    return {
      x: x + Math.cos(angle) * bowl.width * width * radius,
      y: y + bowl.drop * radius + Math.sin(angle) * bowl.depth * depth * radius - lift,
    };
  }

  thicknessAt(spot, radius, scale) {
    const { bowl } = this.settings;
    return bowl.thickness * radius * scale * (bowl.endShare + (1 - bowl.endShare) * Math.sin(Math.PI * spot));
  }

  traceBand(ctx, x, y, radius, from, to, scale, inner, outer) {
    const { segments } = this.settings.bowl;
    const steps = Math.max(2, Math.round(segments * (to - from)));
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const spot = from + (to - from) * (i / steps);
      const point = this.bowlPoint(x, y, radius, spot, this.thicknessAt(spot, radius, scale) * outer);
      if (i === 0) ctx.moveTo(point.x, point.y);
      else ctx.lineTo(point.x, point.y);
    }
    for (let i = steps; i >= 0; i--) {
      const spot = from + (to - from) * (i / steps);
      const point = this.bowlPoint(x, y, radius, spot, this.thicknessAt(spot, radius, scale) * inner);
      ctx.lineTo(point.x, point.y);
    }
    ctx.closePath();
  }

  renderBowl(ctx, x, y, radius, frame) {
    const { colors, outlineWidth, bowl } = this.settings;
    const [from, to] = frame.bowl;
    this.traceBand(ctx, x, y, radius, from, to, frame.thickness, 0, 1);
    ctx.strokeStyle = colors.outline;
    ctx.lineWidth = outlineWidth * 2;
    ctx.stroke();
    ctx.fillStyle = colors.green;
    ctx.fill();
    this.traceBand(ctx, x, y, radius, from, to, frame.thickness, bowl.limeFrom, 1);
    ctx.fillStyle = colors.lime;
    ctx.fill();
  }

  renderStreaks(ctx, x, y, radius, streaks) {
    const { colors, outlineWidth, streak } = this.settings;
    this.layout.streaks.filter((item) => item.rank < streaks.keep).forEach((item) => {
      const base = this.bowlPoint(x, y, radius, item.spot);
      const height = streaks.height * item.scale * radius;
      const lift = streaks.lift * item.scale * radius;
      const width = streak.width * radius;
      const bottom = base.y - lift;
      const top = bottom - Math.max(width, height);
      const lean = item.lean * (bottom - top);
      ctx.beginPath();
      ctx.moveTo(base.x, bottom);
      ctx.lineTo(base.x + lean, top);
      ctx.strokeStyle = colors.outline;
      ctx.lineWidth = width + outlineWidth * 2;
      ctx.stroke();
      ctx.strokeStyle = colors.lime;
      ctx.lineWidth = width;
      ctx.stroke();
    });
  }

  renderParticles(ctx, x, y, radius, particles) {
    const { colors, outlineWidth, particle } = this.settings;
    this.layout.particles.filter((item) => item.rank < particles.keep).forEach((item) => {
      const px = x + item.x * radius;
      const py = y + item.y * radius - particles.rise * item.speed * radius;
      const size = particle.size * item.size * radius;
      ctx.strokeStyle = colors.outline;
      ctx.lineWidth = outlineWidth;
      if (item.plus) {
        const arm = size;
        const thick = size * particle.plusThickness;
        ctx.beginPath();
        ctx.moveTo(px - thick, py - arm);
        ctx.lineTo(px + thick, py - arm);
        ctx.lineTo(px + thick, py - thick);
        ctx.lineTo(px + arm, py - thick);
        ctx.lineTo(px + arm, py + thick);
        ctx.lineTo(px + thick, py + thick);
        ctx.lineTo(px + thick, py + arm);
        ctx.lineTo(px - thick, py + arm);
        ctx.lineTo(px - thick, py + thick);
        ctx.lineTo(px - arm, py + thick);
        ctx.lineTo(px - arm, py - thick);
        ctx.lineTo(px - thick, py - thick);
        ctx.closePath();
        ctx.fillStyle = colors.lime;
        ctx.fill();
        ctx.stroke();
        return;
      }
      ctx.beginPath();
      ctx.ellipse(px, py, size * particle.ringWidth, size, 0, 0, Math.PI * 2);
      ctx.fillStyle = item.rank < particles.keep / 2 ? colors.lime : colors.light;
      ctx.fill();
      ctx.stroke();
    });
  }
}
