import { DAGGER_SLIP } from '../../data/dagger/slip.js';
import { BoltArt } from '../../effects/dagger/BoltArt.js';
import { DaggerArt } from '../../effects/dagger/DaggerArt.js';
import { ChainLine } from '../../entities/dagger/ChainLine.js';
import { FlameTongue } from '../../entities/dagger/FlameTongue.js';
import { SeededRandom } from '../../render/SeededRandom.js';
import { Comfort } from '../../systems/Comfort.js';
import { Easing } from '../Easing.js';
import { SceneCamera } from '../SceneCamera.js';
import { PairScene } from './PairScene.js';

const TAU = Math.PI * 2;
const { beats: BEATS, cues: CUES, tones: TONES, zoom: ZOOM, veil: VEIL, smoke: SMOKE, arc: ARC, chain: CHAIN, spark: SPARK, burst: BURST } = DAGGER_SLIP;

export class SlipScene extends PairScene {
  constructor(state, slip) {
    super(state, slip, BEATS, CUES);
    this.look = DAGGER_SLIP;
    this.target = slip.target;
    this.spot = slip.spot;
    this.start = slip.origin;
    this.tone = TONES[slip.kind];
    this.appeared = false;
    this.bolts = [];
    this.sparkAt = 0;
    this.seed = 1;
    this.facing = DaggerArt.toward(this.start, this.target);
    const random = new SeededRandom(SMOKE.seed);
    this.smoke = Array.from({ length: SMOKE.count }, (_, index) => ({ angle: random.range(0, TAU), far: random.range(0.1, 1), size: random.range(...SMOKE.size), rate: random.range(3, 6), phase: index * 1.9, late: random.range(0, 0.1), color: SMOKE.colors[index % 2] }));
    this.begin();
  }

  extras() {
    return [{ at: BEATS.appear, action: () => this.appear() }];
  }

  appear() {
    if (this.appeared) return;
    this.appeared = true;
    this.ultimate.arrive();
    this.facing = DaggerArt.toward(this.spot, this.target);
  }

  act() {
    this.pose(this.appeared ? 'pull' : 'slip', 0);
  }

  land() {
    this.appear();
    super.land();
  }

  hidesPlayer() {
    return this.time >= BEATS.vanish && !this.appeared;
  }

  pass(realDt) {
    this.bolts.forEach((bolt) => BoltArt.pass(bolt, realDt * BURST.slow));
    this.bolts = this.bolts.filter((bolt) => !BoltArt.gone(bolt));
    const lit = this.share(BEATS.crawl);
    if (lit <= 0 || lit >= 1 || Comfort.reduceFlashes) return;
    this.sparkAt -= realDt;
    if (this.sparkAt > 0) return;
    this.sparkAt = SPARK.every;
    const line = this.line();
    const from = Math.max(0, lit - SPARK.long);
    this.bolts.push(BoltArt.along((share) => line(from + (lit - from) * share), { seed: this.seed++, size: SPARK.size }));
  }

  strike() {
    super.strike();
    const random = new SeededRandom(SMOKE.seed + 1);
    const { target } = this;
    this.bolts = Array.from({ length: BURST.count }, (_, index) => {
      const angle = ((index + random.range(0.2, 0.8)) / BURST.count) * TAU;
      return BoltArt.strike(DaggerArt.ahead(target, angle, target.radius), DaggerArt.ahead(target, angle, target.radius + random.range(...BURST.long)), { seed: 20 + index, size: BURST.size });
    });
  }

  framing() {
    const { zoom } = this.from;
    const fits = Math.min(1, ZOOM.room / (this.target.radius * 2 + 230));
    const at = ({ x, y }, size) => ({ x, y, zoom: zoom * (1 + (size - 1) * fits) });
    const middle = (from, share) => ({ x: from.x + (this.target.x - from.x) * share, y: from.y + (this.target.y - from.y) * share });
    const near = at(middle(this.start, 0.35), ZOOM.near);
    const wrap = at(this.target, ZOOM.wrap);
    const both = at(middle(this.spot, 0.6), ZOOM.both);
    if (this.time < BEATS.chain[0]) return SceneCamera.blend(this.from, near, Easing.out(this.share([0, BEATS.cut[1]])));
    if (this.time < BEATS.appear) return SceneCamera.blend(near, wrap, Easing.inOut(this.share(BEATS.chain)));
    if (this.time < BEATS.land) return SceneCamera.blend(wrap, both, Easing.out(this.share([BEATS.appear, BEATS.crawl[1]])));
    return SceneCamera.blend(both, this.home, Easing.inOut(this.share([BEATS.land + 0.04, BEATS.end])));
  }

  get dusk() {
    return Easing.out(this.share([0, BEATS.cut[0]])) * (1 - Easing.inOut(this.share([BEATS.land, BEATS.end])));
  }

  renderUnder(ctx) {
    const { x, y } = this.appeared || this.time > BEATS.chain[0] ? this.target : this.start;
    const { left, top, right, bottom } = this.state.camera.visibleBounds();
    const fill = ctx.createRadialGradient(x, y, VEIL.light, x, y, VEIL.wide);
    fill.addColorStop(0, `${VEIL.color}66`);
    fill.addColorStop(1, VEIL.color);
    ctx.save();
    ctx.globalAlpha *= VEIL.opacity * this.dusk;
    ctx.fillStyle = fill;
    ctx.fillRect(left - 60, top - 60, right - left + 120, bottom - top + 120);
    ctx.restore();
  }

  renderOver(ctx) {
    this.renderSmoke(ctx, this.start, BEATS.still[1], true);
    this.renderSmoke(ctx, this.spot, BEATS.appear - 0.08, false);
    this.renderArc(ctx);
    this.renderChain(ctx);
    this.bolts.forEach((bolt) => BoltArt.render(ctx, bolt));
  }

  renderSmoke(ctx, { x, y }, from, split) {
    const age = this.since(from);
    if (age <= 0 || age >= SMOKE.life + 0.1) return;
    const passed = split ? Easing.out(this.share(BEATS.cut)) : 0;
    ctx.save();
    const alpha = ctx.globalAlpha;
    for (const { angle, far, size, rate, phase, late, color } of this.smoke) {
      const share = Easing.clamp01((age - late) / SMOKE.life);
      if (share <= 0 || share >= 1) continue;
      const reach = SMOKE.reach * far * (0.4 + 0.6 * Easing.out(share));
      const aside = Math.sign(Math.sin(angle - this.facing)) * SMOKE.split * passed;
      ctx.globalAlpha = alpha * 0.85 * Math.min(1, share * 9) * (1 - share);
      ctx.fillStyle = color;
      ctx.beginPath();
      FlameTongue.trace(ctx, { x: x + Math.cos(angle) * reach - Math.sin(this.facing) * aside, y: y + Math.sin(angle) * reach + Math.cos(this.facing) * aside, direction: angle, length: size * 1.4, width: size * 0.5, phase, rate }, this.time);
      ctx.fill();
    }
    ctx.restore();
  }

  renderArc(ctx) {
    const [from, to] = BEATS.cut;
    const drawn = this.time < from ? 0.16 * this.share(BEATS.still) : 0.16 + 0.84 * Easing.out(this.share(BEATS.cut));
    const left = 1 - this.share([to, to + 0.14]);
    if (left <= 0 || drawn <= 0) return;
    const { x, y } = this.target;
    const radius = Math.hypot(this.start.x - x, this.start.y - y);
    const angle = this.facing + Math.PI;
    const head = angle - ARC.span / 2 + ARC.span * drawn;
    const tail = Math.max(angle - ARC.span / 2, head - ARC.span * ARC.tail);
    ctx.save();
    const alpha = ctx.globalAlpha * ARC.opacity * left;
    for (const [color, wide, opacity] of [[this.tone, ARC.wide, 0.75], [ARC.core, ARC.wide * 0.3, 1]]) {
      ctx.globalAlpha = alpha * opacity;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, radius + wide / 2, tail, head);
      ctx.quadraticCurveTo(x + Math.cos((tail + head) / 2) * (radius - wide * 1.4), y + Math.sin((tail + head) / 2) * (radius - wide * 1.4), x + Math.cos(tail) * (radius + wide / 2), y + Math.sin(tail) * (radius + wide / 2));
      ctx.fill();
    }
    ctx.restore();
  }

  line() {
    const { target, spot } = this;
    const pulled = Easing.out(this.share([BEATS.land, BEATS.land + 0.05]));
    const angle = DaggerArt.toward(target, spot);
    const radius = target.radius * (CHAIN.slack + (CHAIN.tight - CHAIN.slack) * pulled);
    const hand = this.appeared ? DaggerArt.ahead(spot, angle + Math.PI, 24) : DaggerArt.ahead(spot, angle, CHAIN.from);
    const coil = (share) => {
      const turned = angle + share * CHAIN.turns * TAU;
      return { x: target.x + Math.cos(turned) * radius, y: target.y + Math.sin(turned) * radius * CHAIN.flat + target.radius * CHAIN.rise * (0.5 - share) };
    };
    const start = coil(0);
    const wave = CHAIN.wave * (1 - pulled);
    return (t) => {
      if (t >= CHAIN.lead) return coil((t - CHAIN.lead) / (1 - CHAIN.lead));
      const share = t / CHAIN.lead;
      const swing = Math.sin(share * Math.PI) * wave * Math.sin(this.time * 14);
      return { x: hand.x + (start.x - hand.x) * share - Math.sin(angle) * swing, y: hand.y + (start.y - hand.y) * share + Math.cos(angle) * swing };
    };
  }

  renderChain(ctx) {
    const flown = Easing.out(this.share(BEATS.chain));
    if (flown <= 0.02 || this.landed) return;
    const line = this.line();
    const { radius } = this.target;
    const long = CHAIN.turns * TAU * radius * CHAIN.slack * 0.8 + 90;
    const count = Math.max(4, Math.round((long * flown) / CHAIN.spacing));
    const lit = this.share(BEATS.crawl);
    const shining = Math.round(count * lit);
    if (shining > 0) ChainLine.along(ctx, line, shining, CHAIN.size, CHAIN.lit, { from: 0, to: lit });
    if (shining < count) ChainLine.along(ctx, line, count - shining, CHAIN.size, CHAIN.colors, { from: Math.min(1, lit + 1 / count), to: flown });
  }
}
