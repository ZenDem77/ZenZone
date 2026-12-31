import { DAGGER_SCENES } from '../../data/dagger/scenes.js';
import { BoltArt } from '../../effects/dagger/BoltArt.js';
import { ChainLine } from '../../entities/dagger/ChainLine.js';
import { SeededRandom } from '../../render/SeededRandom.js';
import { Easing } from '../Easing.js';
import { SceneCamera } from '../SceneCamera.js';
import { Track } from '../worldEnd/Track.js';
import { PairScene } from './PairScene.js';

const TAU = Math.PI * 2;
const { nowhere: LOOK } = DAGGER_SCENES;
const { streaks: STREAKS, pool: POOL, crown: CROWN, bolt: BOLT, trail: TRAIL, zoom: ZOOM } = LOOK;

export class NowhereScene extends PairScene {
  constructor(state, ultimate) {
    const version = ultimate.seen ? 'quick' : 'full';
    super(state, ultimate, LOOK[version], LOOK.cues[version]);
    this.look = LOOK;
    this.center = { x: this.player.x, y: this.player.y };
    this.bolts = [];
    this.trail = [];
    this.plan(new SeededRandom(STREAKS.seed));
    this.begin({ solid: version === 'full' });
  }

  plan(random) {
    this.streaks = Array.from({ length: STREAKS.count }, (_, index) => ({ angle: ((index + random.next()) / STREAKS.count) * TAU, far: random.range(...STREAKS.far), long: random.range(...STREAKS.long), wide: random.range(...STREAKS.wide), late: random.range(0, 0.45), bend: random.range(-0.5, 0.5), color: STREAKS.colors[index % STREAKS.colors.length] }));
    this.arcs = Array.from({ length: CROWN.count }, (_, index) => ({ angle: ((index + 0.5) / CROWN.count) * TAU, late: random.range(0, 0.25), x: random.range(-1, 1) * CROWN.spread, y: random.range(-1, 1) * CROWN.spread }));
  }

  get reach() {
    return this.ultimate.settings.radius;
  }

  get place() {
    return this.player.place;
  }

  act() {
    const { drain, spread, land, eyes } = this.beats;
    const [from, to] = eyes ?? [0, 0];
    const looks = eyes && this.time > land ? LOOK.look * (2 * Track.smooth(this.time, from, to) - 1) * Track.smooth(this.time, land, from) * (1 - Track.smooth(this.time, to, this.duration)) : 0;
    this.pose('clap', Track.smooth(this.time, spread[0], land), looks);
    if (this.landed) return;
    this.place.lead(this.center, this.reach, { grown: this.share(spread) ** 1.4, drain: this.share(drain), least: this.player.radius * 1.9 });
  }

  pass(realDt) {
    this.bolts.forEach((bolt) => BoltArt.pass(bolt, realDt));
    const { eyes } = this.beats;
    if (!eyes) return;
    const watching = this.time > eyes[0] && this.time < eyes[1] + 0.05;
    if (watching) this.trail.push(this.player.body.eye(this.state.game.clock));
    if (!watching || this.trail.length > TRAIL.points) this.trail.shift();
  }

  get crownAt() {
    return { x: this.center.x, y: this.center.y - CROWN.rise };
  }

  strike() {
    super.strike();
    const main = BoltArt.strike(this.crownAt, this.center, { seed: 7, size: BOLT.size });
    this.bolts = [main, ...BoltArt.branches(main, { seed: 7, count: BOLT.forks })];
  }

  land() {
    if (this.landed) return;
    super.land();
    this.place.handOver();
  }

  framing() {
    const { drain, spread, land, eyes, back, end } = this.beats;
    const { zoom } = this.from;
    const near = { ...this.center, zoom: zoom * ZOOM.clap };
    const wide = { ...this.center, zoom: zoom * ZOOM.wide };
    const home = this.home;
    if (this.time < spread[0]) return SceneCamera.blend(this.from, near, Easing.out(this.share([0, drain[1]])));
    if (this.time < land) return SceneCamera.blend(near, wide, Easing.inOut(this.share(spread)));
    if (!eyes) return SceneCamera.blend(wide, home, Easing.inOut(this.share([back, end])));
    const close = { ...this.center, zoom: zoom * ZOOM.eyes };
    if (this.time < back) return SceneCamera.blend(wide, close, Easing.out(this.share([land + 0.05, land + 0.2])));
    return SceneCamera.blend(close, home, Easing.inOut(this.share([back, end])));
  }

  renderUnder(ctx) {
    if (this.time > this.beats.land) return;
    this.renderPool(ctx);
    this.renderStreaks(ctx);
  }

  renderPool(ctx) {
    const grown = Easing.out(this.share(this.beats.drain));
    const { x, y } = this.center;
    ctx.save();
    ctx.globalAlpha *= grown * (1 - this.share(this.beats.spread));
    ctx.fillStyle = POOL.color;
    ctx.beginPath();
    ctx.ellipse(x, y + 4, POOL.from + (POOL.to - POOL.from) * grown, (POOL.from + (POOL.to - POOL.from) * grown) * 0.8, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  renderStreaks(ctx) {
    const flow = this.share([this.beats.drain[0], this.beats.spread[0] + 0.06]);
    ctx.save();
    ctx.translate(this.center.x, this.center.y);
    ctx.lineCap = 'round';
    const alpha = ctx.globalAlpha;
    for (const { angle, far, long, wide, late, bend, color } of this.streaks) {
      const share = Easing.clamp01((flow - late) / (1 - 0.45));
      if (share <= 0 || share >= 1) continue;
      const head = far * (1 - share ** 1.8);
      const tail = Math.min(far, head + long * Math.sin(Math.PI * share));
      const at = (distance) => [Math.cos(angle + bend * (distance / far)) * distance, Math.sin(angle + bend * (distance / far)) * distance];
      ctx.globalAlpha = alpha * STREAKS.opacity * Math.sin(Math.PI * share) ** 0.6;
      ctx.strokeStyle = color;
      ctx.lineWidth = wide * (0.4 + 0.6 * share);
      ctx.beginPath();
      ctx.moveTo(...at(head));
      ctx.quadraticCurveTo(...at((head + tail) / 2), ...at(tail));
      ctx.stroke();
    }
    ctx.restore();
  }

  renderOver(ctx) {
    this.place.over(ctx);
    this.renderCrown(ctx);
    this.bolts.forEach((bolt) => BoltArt.render(ctx, bolt));
    this.renderTrail(ctx);
  }

  renderCrown(ctx) {
    const { chains, land } = this.beats;
    const left = 1 - Easing.clamp01(this.since(land) / CROWN.gone);
    if (this.time < chains[0] || left <= 0) return;
    const shot = this.share(chains);
    const { colors, bright } = this.colors;
    const top = this.crownAt;
    ctx.save();
    ctx.globalAlpha *= left;
    for (const { angle, late, x, y } of this.arcs) {
      const share = Easing.out(Easing.clamp01((shot - late) / (1 - late)));
      if (share <= 0) continue;
      const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
      const foot = { x: this.center.x + cos * this.reach, y: this.center.y + sin * this.reach };
      const middle = { x: foot.x + cos * CROWN.out, y: foot.y + sin * CROWN.out - CROWN.up };
      const curve = ChainLine.curve(foot, middle, { x: top.x + x, y: top.y + y + (1 - left) * 90 });
      const long = Math.hypot(foot.x - top.x, foot.y - top.y) + CROWN.up * 0.6;
      ChainLine.along(ctx, (t) => curve(t * share), Math.max(2, Math.round((long * share) / CROWN.spacing)), CROWN.size, this.time > land && left > 0.7 ? bright : colors);
    }
    ctx.restore();
  }

  get colors() {
    return this.place.chainColors;
  }

  renderTrail(ctx) {
    const { trail } = this;
    if (trail.length < 2) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = TRAIL.color;
    const alpha = ctx.globalAlpha;
    for (let index = 1; index < trail.length; index++) {
      const share = index / (trail.length - 1);
      ctx.globalAlpha = alpha * TRAIL.opacity * share;
      ctx.lineWidth = TRAIL.wide * share;
      ctx.beginPath();
      ctx.moveTo(trail[index - 1].x, trail[index - 1].y);
      ctx.lineTo(trail[index].x, trail[index].y);
      ctx.stroke();
    }
    ctx.restore();
  }
}
