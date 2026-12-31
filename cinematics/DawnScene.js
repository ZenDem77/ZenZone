import { CONFIG } from '../data/config.js';
import { DAWN_SCENE } from '../data/rescueScenes.js';
import { GlowDisc } from '../effects/GlowDisc.js';
import { Easing } from './Easing.js';
import { RescueScene } from './RescueScene.js';

const TAU = Math.PI * 2;
const { stars: STARS, sun: SUN, rays: RAYS, burst: BURST, ring: RING, petals: PETALS, colors: COLORS } = DAWN_SCENE;

export class DawnScene extends RescueScene {
  constructor(world, guard) {
    super(world, guard, DAWN_SCENE);
    this.stars = this.sow(STARS, (random) => ({ x: random.next(), y: random.range(70, STARS.low), size: random.range(...STARS.size), late: random.range(0, TAU) }));
    this.petals = this.sow(PETALS, (random, index) => ({ angle: ((index + random.next()) / PETALS.count) * TAU, speed: random.range(...PETALS.speed), size: random.range(...PETALS.size), spin: random.range(-PETALS.spin, PETALS.spin), color: COLORS.petal[index % COLORS.petal.length] }));
    this.cues = [
      [0, () => world.sound('heartbeat')],
      [0.06, () => world.sound('dawnNight')],
      [SUN.at, () => world.sound('dawnRise')],
      [BURST.at, () => world.sound('dawnBreak')],
      [BURST.at, () => this.burst()],
    ];
  }

  get risen() {
    return Easing.inOut(this.span(SUN.at, SUN.time));
  }

  get sun() {
    return { x: this.middle, y: SUN.from + (SUN.to - SUN.from) * this.risen };
  }

  renderPicture(ctx) {
    const { shown, risen } = this;
    ctx.globalAlpha *= shown;
    this.fill(ctx, DAWN_SCENE.night, DAWN_SCENE.depth);
    this.fill(ctx, DAWN_SCENE.morning, risen ** 1.6);
    this.renderStars(ctx, 1 - risen);
    this.renderSun(ctx);
    this.renderHills(ctx);
    this.renderRing(ctx);
    this.renderPlayer(ctx);
    this.renderPetals(ctx);
  }

  renderStars(ctx, left) {
    if (left <= 0) return;
    ctx.save();
    ctx.fillStyle = COLORS.star;
    const alpha = ctx.globalAlpha * left;
    for (const { x, y, size, late } of this.stars) {
      ctx.globalAlpha = alpha * (0.6 + 0.4 * Math.sin(this.time * STARS.twinkle + late));
      ctx.beginPath();
      ctx.arc(x * CONFIG.canvas.width, y, size, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  renderSun(ctx) {
    const { risen } = this;
    if (risen <= 0) return;
    const { x, y } = this.sun;
    const swell = 1 + 0.12 * Easing.out(Easing.clamp01(this.broken / 0.4));
    ctx.save();
    ctx.translate(x, y);
    this.renderRays(ctx, risen);
    GlowDisc.render(ctx, 0, 0, SUN.radius * SUN.halo * swell, COLORS.halo, 0.6 * risen);
    GlowDisc.render(ctx, 0, 0, SUN.radius * 1.7 * swell, COLORS.sun, 0.85 * risen);
    const paint = ctx.createRadialGradient(0, 0, SUN.radius * 0.3, 0, 0, SUN.radius * swell);
    paint.addColorStop(0, COLORS.sun);
    paint.addColorStop(1, COLORS.edge);
    ctx.fillStyle = paint;
    ctx.beginPath();
    ctx.arc(0, 0, SUN.radius * swell, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  renderRays(ctx, risen) {
    const { count, long, wide, turn, opacity } = RAYS;
    ctx.save();
    ctx.rotate(this.time * turn);
    ctx.globalAlpha *= opacity * risen ** 2;
    const paint = ctx.createRadialGradient(0, 0, SUN.radius * 0.8, 0, 0, long);
    paint.addColorStop(0, COLORS.ray);
    paint.addColorStop(1, `${COLORS.ray}00`);
    ctx.fillStyle = paint;
    ctx.beginPath();
    for (let index = 0; index < count; index++) {
      const angle = (index / count) * TAU;
      const broad = wide * (index % 2 ? 1 : 0.5);
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(angle - broad) * long, Math.sin(angle - broad) * long);
      ctx.lineTo(Math.cos(angle + broad) * long, Math.sin(angle + broad) * long);
      ctx.closePath();
    }
    ctx.fill();
    ctx.restore();
  }

  renderHills(ctx) {
    const { width, height } = CONFIG.canvas;
    for (const { y, rise, step, shift, night, day } of DAWN_SCENE.hills) {
      for (const [color, opacity] of [[night, 1], [day, this.risen]]) {
        ctx.save();
        ctx.globalAlpha *= opacity;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(0, height);
        for (let x = 0; x <= width + 40; x += 40) ctx.lineTo(x, y - Math.sin(x * step + shift) * rise - Math.sin(x * step * 2.3 + shift) * rise * 0.3);
        ctx.lineTo(width, height);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }
  }

  renderRing(ctx) {
    const share = this.broken / RING.time;
    if (share < 0 || share >= 1) return;
    const { x, y } = this.sun;
    ctx.save();
    ctx.globalAlpha *= 1 - share;
    ctx.strokeStyle = COLORS.sun;
    ctx.lineWidth = RING.width * (1 - share) + 1;
    ctx.beginPath();
    ctx.arc(x, y, SUN.radius + RING.reach * Easing.out(share), 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  renderPetals(ctx) {
    const { broken } = this;
    if (broken < 0) return;
    const share = Easing.clamp01(broken / PETALS.time);
    const { x, y } = this.body;
    for (const { angle, speed, size, spin, color } of this.petals) {
      const far = 40 + speed * Easing.out(share);
      ctx.save();
      ctx.globalAlpha *= 1 - share ** 3;
      ctx.translate(x + Math.cos(angle) * far, y + Math.sin(angle) * far * 0.8 - PETALS.rise * share);
      ctx.rotate(angle + spin * broken);
      ctx.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(broken * spin + angle)));
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(-size, 0);
      ctx.quadraticCurveTo(0, -size * 0.9, size, 0);
      ctx.quadraticCurveTo(0, size * 0.9, -size, 0);
      ctx.fill();
      ctx.restore();
    }
  }
}
