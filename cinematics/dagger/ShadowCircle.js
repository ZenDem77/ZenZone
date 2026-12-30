import { DAGGER_SCENES } from '../../data/dagger/scenes.js';
import { DAGGER_ATTACK } from '../../data/dagger/combat.js';
import { VOLLEY } from '../../data/dagger/volley.js';
import { BoltArt } from '../../effects/dagger/BoltArt.js';
import { ChainLine } from '../../entities/dagger/ChainLine.js';
import { DaggerPose } from '../../entities/dagger/DaggerPose.js';
import { Comfort } from '../../systems/Comfort.js';
import { Easing } from '../Easing.js';

const TAU = Math.PI * 2;
const { circle: LOOK } = DAGGER_SCENES;
const { chain: CHAIN, spark: SPARK, puddle: PUDDLE, strike: STRIKE, rim: RIM } = LOOK;

export class ShadowCircle {
  constructor(player, target, combos, { strikes, glow }) {
    Object.assign(this, { player, target, strikes, glow, figure: player.body.figure.still(), bolts: [], sparkAt: 0, seed: 1 });
    this.radius = target.radius + LOOK.room;
    this.shades = ShadowCircle.arrange(player, target, combos);
  }

  static filled(poses, count) {
    const { cuts } = DAGGER_ATTACK;
    const missing = Array.from({ length: Math.max(0, count - poses.length) }, (_, index) => {
      const id = LOOK.filler[index % LOOK.filler.length];
      return { id, time: cuts.find((cut) => cut.id === id).hits[0], angle: index * 2.4 };
    });
    return [...poses.slice(-count), ...missing];
  }

  static arrange(player, target, combos) {
    const { poses } = player.shadows;
    const count = VOLLEY.shadows[combos];
    const step = VOLLEY.steps[combos];
    const radius = target.radius + LOOK.room;
    const turn = (angle) => ((angle % TAU) + TAU) % TAU;
    const base = Math.atan2(player.y - target.y, player.x - target.x) + TAU / count / 2;
    const sorted = ShadowCircle.filled(poses, count).sort((a, b) => turn(a.angle - base) - turn(b.angle - base));
    return sorted.map(({ id, time }, index) => {
      const angle = base + (index * TAU) / count;
      const rank = (index * step) % count;
      const facing = angle + Math.PI;
      const far = radius + ShadowCircle.aside(player, target, angle);
      return { id, angle, facing, x: target.x + Math.cos(angle) * far, y: target.y + Math.sin(angle) * far, pose: { ...DaggerPose.at(id, time), look: 0, pace: 0 }, rank, order: rank / count, struck: false, age: 0 };
    });
  }

  static aside(player, target, angle) {
    const radius = target.radius + LOOK.room;
    const gap = Math.hypot(target.x + Math.cos(angle) * radius - player.x, target.y + Math.sin(angle) * radius - player.y);
    return gap < LOOK.aside.near ? LOOK.aside.far : 0;
  }

  strike(rank) {
    const shade = this.shades.find((one) => one.rank === rank);
    if (shade) shade.struck = true;
    return shade;
  }

  lit({ rank }, time) {
    const at = this.strikes[rank];
    return Easing.clamp01((time - at + this.glow) / this.glow);
  }

  pass(realDt, time) {
    this.shades.forEach((shade) => { if (shade.struck) shade.age += realDt; });
    this.bolts.forEach(({ bolt }) => BoltArt.pass(bolt, realDt));
    this.bolts = this.bolts.filter(({ bolt }) => !BoltArt.gone(bolt));
    const glowing = this.shades.filter((shade) => !shade.struck && this.lit(shade, time) > 0);
    if (!glowing.length || Comfort.reduceFlashes) return;
    this.sparkAt -= realDt;
    if (this.sparkAt > 0) return;
    this.sparkAt = SPARK.every;
    const shade = glowing[this.seed % glowing.length];
    const crawl = this.lit(shade, time);
    const line = this.line(shade, 0);
    const from = Math.max(0, crawl - SPARK.long);
    this.bolts.push({ bolt: BoltArt.along((share) => line(from + (crawl - from) * share), { seed: this.seed++, size: SPARK.size }) });
  }

  line({ x, y, angle }, slack) {
    const { target } = this;
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    const from = { x: x - cos * CHAIN.hand, y: y - sin * CHAIN.hand };
    const to = { x: target.x + cos * target.radius * 0.92, y: target.y + sin * target.radius * 0.92 };
    const middle = { x: (from.x + to.x) / 2 - sin * CHAIN.sag * slack, y: (from.y + to.y) / 2 + cos * CHAIN.sag * slack + CHAIN.sag * slack };
    return ChainLine.curve(from, middle, to);
  }

  render(ctx, { stand, tight, crawl, time }) {
    ctx.save();
    this.renderChains(ctx, { tight, time });
    for (const shade of this.shades) this.renderShade(ctx, shade, { stand, crawl, time });
    this.bolts.forEach(({ bolt }) => BoltArt.render(ctx, bolt));
    ctx.restore();
  }

  placeOf(shade, { crawl, time }) {
    if (!shade.struck) {
      const shaken = LOOK.tremble * crawl ** 2 * Math.max(0.25, Comfort.shake);
      return { x: shade.x + Math.sin(time * 61 + shade.angle * 7) * shaken, y: shade.y + Math.cos(time * 53 + shade.angle * 9) * shaken, left: 1 };
    }
    const share = Easing.out(Easing.clamp01(shade.age / STRIKE.time));
    const reach = this.radius - (this.radius + this.target.radius + STRIKE.past) * share;
    return { x: this.target.x + Math.cos(shade.angle) * reach, y: this.target.y + Math.sin(shade.angle) * reach, left: 1 - Easing.clamp01((shade.age - STRIKE.time) / STRIKE.fade) };
  }

  renderShade(ctx, shade, moment) {
    const share = Easing.out(Easing.clamp01((moment.stand - shade.order * (1 - LOOK.rise)) / LOOK.rise));
    if (share <= 0) return;
    const { x, y, left } = this.placeOf(shade, moment);
    if (left <= 0) return;
    const alpha = ctx.globalAlpha;
    if (!shade.struck) {
      ctx.globalAlpha = alpha * PUDDLE.opacity * share;
      ctx.fillStyle = PUDDLE.color;
      ctx.beginPath();
      ctx.ellipse(x, y + 8, PUDDLE.long * (1.5 - 0.5 * share), PUDDLE.wide * (1.5 - 0.5 * share), 0, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = alpha;
    ctx.save();
    ctx.translate(x, y + 14 * (1 - share));
    ctx.scale(1, 0.25 + 0.75 * share);
    this.figure.renderShade(ctx, { x: 0, y: 0, radius: this.player.radius }, shade.pose, shade.facing, { opacity: LOOK.opacity * share * left, share: 0.45, color: LOOK.color, rim: RIM, eye: LOOK.eye, steel: LOOK.steel });
    ctx.restore();
  }

  renderChains(ctx, { tight, time }) {
    if (tight <= 0) return;
    const alpha = ctx.globalAlpha;
    for (const shade of this.shades) {
      if (shade.struck) continue;
      const crawl = this.lit(shade, time);
      const flown = Easing.out(Easing.clamp01(tight * 1.35 - shade.order * 0.35));
      if (flown <= 0) continue;
      const hum = crawl > 0 ? Math.sin(time * 150 + shade.angle * 5) * 0.03 * crawl : 0;
      const line = this.line(shade, (1 - flown) * 0.8 + hum + 0.1 * (1 - crawl));
      const count = Math.round((this.radius - this.target.radius - CHAIN.hand) / CHAIN.spacing);
      const lit = Easing.clamp01(crawl);
      const cut = Math.round(count * lit);
      if (cut > 0) ChainLine.along(ctx, line, cut, CHAIN.size, CHAIN.lit, { from: 0, to: lit });
      if (cut < count) ChainLine.along(ctx, line, count - cut, CHAIN.size, CHAIN.colors, { from: Math.min(1, lit + 1 / count), to: flown });
      if (crawl > 0 && crawl < 1) this.renderHead(ctx, line(lit), alpha);
      ctx.globalAlpha = alpha;
    }
  }

  renderHead(ctx, { x, y }, alpha) {
    for (const [color, size, opacity] of [[SPARK.glow, SPARK.head * 2.1, 0.28], [SPARK.color, SPARK.head, 1]]) {
      ctx.globalAlpha = alpha * opacity;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(x, y - size);
      ctx.quadraticCurveTo(x, y, x + size, y);
      ctx.quadraticCurveTo(x, y, x, y + size);
      ctx.quadraticCurveTo(x, y, x - size, y);
      ctx.quadraticCurveTo(x, y, x, y - size);
      ctx.fill();
    }
  }
}
