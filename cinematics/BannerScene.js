import { CONFIG } from '../data/config.js';
import { BANNER_SCENE } from '../data/rescueScenes.js';
import { GlowDisc } from '../effects/GlowDisc.js';
import { Easing } from './Easing.js';
import { RescueScene } from './RescueScene.js';

const TAU = Math.PI * 2;
const { swords: SWORDS, pole: POLE, cloth: CLOTH, dust: DUST, burst: BURST, ring: RING, embers: EMBERS, glow: GLOW, colors: COLORS, ground: GROUND } = BANNER_SCENE;
const LANDS = POLE.at + POLE.time;

export class BannerScene extends RescueScene {
  constructor(world, guard) {
    super(world, guard, BANNER_SCENE);
    this.swords = this.sow(SWORDS, (random, index) => ({ x: (index % 2 ? 1 : -1) * random.range(SWORDS.near, SWORDS.far), y: random.range(-14, 56), tall: random.range(...SWORDS.tall), lean: random.range(-SWORDS.lean, SWORDS.lean) })).sort((a, b) => a.y - b.y);
    this.dust = this.sow(DUST, (random, index) => ({ way: index % 2 ? 1 : -1, speed: random.range(...DUST.speed), size: random.range(...DUST.size), lift: random.range(6, 60) }));
    this.embers = this.sow(EMBERS, (random, index) => ({ x: random.next(), y: random.next(), size: random.range(...EMBERS.size), rise: random.range(...EMBERS.rise), late: random.range(0, TAU), color: COLORS.ember[index % COLORS.ember.length] }));
    this.cues = [
      [0, () => world.sound('heartbeat')],
      [0.06, () => world.sound('bannerField')],
      [LANDS, () => this.land()],
      [BURST.at, () => world.sound('bannerFly')],
      [BURST.at, () => this.burst()],
    ];
  }

  land() {
    this.world.sound('bannerPlant');
    this.world.camera.shake(BANNER_SCENE.land);
  }

  renderPicture(ctx) {
    ctx.globalAlpha *= this.shown;
    this.fill(ctx, BANNER_SCENE.dusk, BANNER_SCENE.depth);
    this.renderSwords(ctx);
    const lit = Easing.clamp01(this.broken / 0.25);
    GlowDisc.render(ctx, this.middle, this.body.y, GLOW.radius * (0.6 + 0.4 * lit), COLORS.cloth, GLOW.opacity * lit);
    this.renderBanner(ctx);
    this.renderRing(ctx);
    this.renderDust(ctx);
    this.renderPlayer(ctx);
    this.renderEmbers(ctx, lit);
  }

  renderSwords(ctx) {
    for (const { x, y, tall, lean } of this.swords) {
      ctx.save();
      ctx.translate(this.middle + x, GROUND + y);
      ctx.rotate(lean);
      ctx.fillStyle = SWORDS.color;
      ctx.strokeStyle = SWORDS.edge;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      [[-5, 0], [-5, -tall * 0.7], [-19, -tall * 0.7], [-19, -tall * 0.75], [-4, -tall * 0.75], [-4, -tall], [4, -tall], [4, -tall * 0.75], [19, -tall * 0.75], [19, -tall * 0.7], [5, -tall * 0.7], [5, 0]].forEach(([px, py]) => ctx.lineTo(px, py));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  renderBanner(ctx) {
    if (this.time < POLE.at) return;
    const { from, top, foot, width, aside } = POLE;
    const drop = from * (1 - Easing.clamp01((this.time - POLE.at) / POLE.time) ** 2);
    const tremble = this.time > LANDS ? Math.sin((this.time - LANDS) * 60) * 0.02 * Math.exp((LANDS - this.time) * 9) : 0;
    ctx.save();
    ctx.translate(this.middle + aside, foot + drop);
    ctx.rotate(tremble);
    ctx.translate(0, -foot);
    this.renderCloth(ctx, Easing.out(this.span(CLOTH.at, CLOTH.time)));
    ctx.fillStyle = COLORS.pole;
    ctx.strokeStyle = COLORS.line;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.rect(-width / 2, top, width, foot - top);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = COLORS.tip;
    ctx.beginPath();
    [[0, top - 44], [14, top - 12], [0, top + 4], [-14, top - 12]].forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  clothPoint(u, v, open) {
    const { wide, tall, wave, rate, length } = CLOTH;
    const loose = u * wave * (1 + 0.5 * Easing.clamp01(this.broken / 0.2));
    const roll = Math.sin(this.time * rate - u * length * 2 + v * 0.7);
    return [u * wide * open + Math.cos(this.time * rate - u * length * 2) * loose * 0.35, POLE.top + 14 + v * tall + roll * loose + (1 - open) * u * 120];
  }

  renderCloth(ctx, open) {
    if (open <= 0) return;
    const { columns, tear } = CLOTH;
    const last = (v) => 1 - (Math.abs(v - 0.5) < 0.01 ? tear : 0);
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let index = 0; index <= columns; index++) ctx.lineTo(...this.clothPoint(index / columns, 0, open));
    ctx.lineTo(...this.clothPoint(last(0.5), 0.5, open));
    for (let index = columns; index >= 0; index--) ctx.lineTo(...this.clothPoint(index / columns, 1, open));
    ctx.closePath();
    ctx.fillStyle = COLORS.cloth;
    ctx.fill();
    ctx.save();
    ctx.clip();
    for (let index = 0; index < columns; index++) {
      const u = index / columns;
      const slope = Math.cos(this.time * CLOTH.rate - u * CLOTH.length * 2);
      ctx.globalAlpha = Math.max(0, slope) * 0.6 * this.shown;
      ctx.fillStyle = COLORS.deep;
      ctx.beginPath();
      [[u, 0], [u + 1.3 / columns, 0], [u + 1.3 / columns, 1], [u, 1]].forEach(([a, b]) => ctx.lineTo(...this.clothPoint(a, b, open)));
      ctx.fill();
    }
    ctx.globalAlpha = this.shown;
    this.renderMark(ctx, open);
    ctx.restore();
    ctx.strokeStyle = COLORS.line;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();
  }

  renderMark(ctx, open) {
    ctx.fillStyle = COLORS.mark;
    ctx.strokeStyle = COLORS.fold;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let index = 0; index < 10; index++) {
      const angle = (index / 10) * TAU - Math.PI / 2;
      const far = index % 2 ? 0.13 : 0.32;
      ctx.lineTo(...this.clothPoint(0.42 + Math.cos(angle) * far * 0.6, 0.5 + Math.sin(angle) * far, open));
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  renderDust(ctx) {
    const share = (this.time - LANDS) / DUST.time;
    if (share < 0 || share >= 1) return;
    for (const { way, speed, size, lift } of this.dust) {
      const far = way * speed * Easing.out(share);
      GlowDisc.render(ctx, this.middle + POLE.aside + far, GROUND + 8 - lift * share, size * (0.6 + share), DUST.color, 0.5 * (1 - share));
    }
  }

  renderRing(ctx) {
    const share = this.broken / RING.time;
    if (share < 0 || share >= 1) return;
    ctx.save();
    ctx.globalAlpha *= 1 - share;
    ctx.strokeStyle = COLORS.cloth;
    ctx.lineWidth = RING.width * (1 - share) + 1;
    ctx.beginPath();
    ctx.ellipse(this.middle, this.body.y, 60 + RING.reach * Easing.out(share), (60 + RING.reach * Easing.out(share)) * 0.5, 0, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  renderEmbers(ctx, lit) {
    const { width, height } = CONFIG.canvas;
    const time = this.time + Math.max(0, this.broken) * 1.6;
    ctx.save();
    const alpha = ctx.globalAlpha * (0.55 + 0.45 * lit);
    for (const { x, y, size, rise, late, color } of this.embers) {
      const up = (((y * height - rise * time) % height) + height) % height;
      ctx.globalAlpha = alpha * (0.6 + 0.4 * Math.sin(time * 9 + late));
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x * width + Math.sin(time * 2 + late) * EMBERS.sway, up, size * (1 + 0.4 * lit), 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }
}
