import { DAGGER_COLORS } from '../../data/dagger/effects.js';
import { DAGGER_SCENES } from '../../data/dagger/scenes.js';
import { VOLLEY } from '../../data/dagger/volley.js';
import { BoltArt } from '../../effects/dagger/BoltArt.js';
import { CutLight } from '../../effects/dagger/CutLight.js';
import { DaggerArt } from '../../effects/dagger/DaggerArt.js';
import { ChainLine } from '../../entities/dagger/ChainLine.js';
import { PictureShelf } from '../../render/PictureShelf.js';
import { SeededRandom } from '../../render/SeededRandom.js';
import { Easing } from '../Easing.js';
import { SceneCamera } from '../SceneCamera.js';
import { Track } from '../worldEnd/Track.js';
import { GlassBreak } from './GlassBreak.js';
import { PairScene } from './PairScene.js';
import { ShadowCircle } from './ShadowCircle.js';

const TAU = Math.PI * 2;
const { last: LOOK, circle: CIRCLE } = DAGGER_SCENES;
const { bolt: BOLT, ground: GROUND, others: OTHERS, cuts: CUTS, zoom: ZOOM, shade: SHADE, own: OWN, yank: YANK } = LOOK;

export class LastLinkScene extends PairScene {
  constructor(state, ultimate) {
    super(state, ultimate, LOOK, LOOK.cues);
    this.target = ultimate.target;
    this.spot = { x: this.target.x, y: this.target.y, radius: this.target.radius };
    this.others = ultimate.targets.filter((enemy) => enemy !== this.target).slice(0, OTHERS.most);
    this.facing = Math.atan2(this.target.y - this.player.y, this.target.x - this.player.x);
    this.grown = VOLLEY.grow[ultimate.combos];
    this.start = { x: this.player.x, y: this.player.y };
    this.circle = new ShadowCircle(this.player, this.target, ultimate.combos, LOOK);
    this.shelf = new PictureShelf();
    this.bolts = [];
    this.cuts = [];
    this.strokes = [];
    this.glass = null;
    this.begin();
  }

  extras() {
    const { combos } = this.ultimate;
    const strikes = LOOK.strikes.slice(0, VOLLEY.shadows[combos]).map((at, rank) => ({ at, action: () => this.strikeShade(rank) }));
    const again = this.strongest ? [{ at: LOOK.again, action: () => this.strikeAgain() }] : [];
    return [...strikes, ...again, { at: LOOK.shatter, action: () => this.shatter() }];
  }

  get strongest() {
    return this.ultimate.strongest;
  }

  get score() {
    return this.ultimate.settings.solid.scores[this.strongest ? 1 : 0];
  }

  get jump() {
    return LOOK.jumps[this.ultimate.combos];
  }

  get covers() {
    return super.covers && !this.glass?.picture;
  }

  get showsSolid() {
    return super.showsSolid && !this.glass;
  }

  get place() {
    return this.player.place;
  }

  get pace() {
    return this.time > LOOK.tight[0] && !this.landed ? LOOK.pace : 1;
  }

  act() {
    if (this.landed) this.facing = DaggerArt.toward(this.spot, this.player);
    this.pose('pull', this.landed ? 0 : 1);
    if (this.time >= LOOK.shatter) return;
    this.place.lead(this.place.center, this.ultimate.opener.settings.radius, { grown: 1, loose: this.share(LOOK.loose), drain: 1 });
    this.place.trace.standing = 1 - this.share([0, LOOK.stand[0]]);
  }

  pass(realDt) {
    this.circle.pass(realDt, this.time);
    this.bolts.forEach(({ bolt }) => BoltArt.pass(bolt, realDt * BOLT.slow));
    this.bolts = this.bolts.filter(({ bolt }) => !BoltArt.gone(bolt));
    this.cuts.forEach((cut) => cut.update(realDt));
    this.cuts = this.cuts.filter(({ alive }) => alive);
    this.strokes.forEach((stroke) => stroke.update(realDt));
    this.strokes = this.strokes.filter(({ alive }) => alive);
    this.glass?.update(realDt);
    if (this.glass && this.since(LOOK.shatter) > LOOK.waits) this.clear();
  }

  clear() {
    if (this.place.led) this.place.reset();
  }

  strikeShade(rank) {
    const { angle } = this.circle.strike(rank);
    const { spot } = this;
    const share = rank / (VOLLEY.count - 1);
    const rising = ([from, to]) => from + (to - from) * share;
    const reach = spot.radius + SHADE.reach;
    this.hear(SHADE.sound, { at: spot, pitch: rising(SHADE.pitch), gain: rising(SHADE.gain) });
    this.state.camera.shake({ ...SHADE.shake, magnitude: SHADE.shake.magnitude * (SHADE.least + (1 - SHADE.least) * share) });
    this.bolts.push({ bolt: BoltArt.strike(DaggerArt.ahead(spot, angle, reach), DaggerArt.ahead(spot, angle, -reach), { seed: 110 + rank, size: SHADE.size }), dark: false });
    this.strokes.push(new CutLight({ ...this.spot, angle: angle + Math.PI, long: SHADE.long + spot.radius, wide: 1, shards: 2, seed: 130 + rank }));
  }

  strike() {
    const { spot, start } = this;
    super.strike();
    this.home = { ...this.state.cameraTarget(), zoom: this.home.zoom };
    const angle = DaggerArt.toward(start, this.ultimate.spot ?? spot);
    const end = this.ultimate.spot ?? DaggerArt.ahead(spot, angle, spot.radius);
    const own = BoltArt.strike(DaggerArt.ahead(start, angle, -OWN.before), DaggerArt.ahead(end, angle, OWN.past * this.grown), { seed: OWN.seed, size: OWN.size * this.grown });
    this.bolts = [
      ...this.others.map((enemy, index) => ({ bolt: BoltArt.strike(spot, enemy, { seed: 70 + index, size: OTHERS.size }), dark: false })),
      ...BoltArt.branches(own, { seed: OWN.seed, count: Math.round(OWN.forks * this.grown) }).map((bolt) => ({ bolt, dark: false })),
      { bolt: own, dark: true },
    ];
    this.cuts = this.circle.shades.filter((_, index) => index % 2 === 0).map(({ angle: turn }, index) => new CutLight({ x: spot.x, y: spot.y, angle: turn, long: CUTS.long * this.grown + spot.radius + (index % 3) * 18, wide: CUTS.wide, shards: CUTS.shards, seed: 90 + index }));
  }

  get look() {
    return { ...LOOK, shake: { ...LOOK.shake, magnitude: LOOK.shake.magnitude * this.grown } };
  }

  leave() {
    this.land();
    this.landAgain();
    super.leave();
  }

  landAgain() {
    this.ultimate.landAgain(this.state.game.clock, this.state);
  }

  strikeAgain() {
    this.landAgain();
    const { x, y, radius } = this.spot;
    this.hear(BOLT.sound);
    this.flashAt(LOOK.again);
    this.state.camera.shake(LOOK.shake);
    this.state.camera.zoomPunch(LOOK.kick);
    const main = BoltArt.strike({ x: x + BOLT.aside + BOLT.lean * Math.abs(Math.sin(DaggerArt.toward(this.start, this.spot))), y: y - BOLT.above }, { x, y: y + radius * 0.3 }, { seed: 11, size: BOLT.size });
    const random = new SeededRandom(29);
    const crack = (_, index) => {
      const angle = ((index + random.range(0.15, 0.85)) / GROUND.count) * TAU;
      return { bolt: BoltArt.strike(DaggerArt.ahead(this.spot, angle, radius * 0.5), DaggerArt.ahead(this.spot, angle, radius + random.range(...GROUND.long)), { seed: 40 + index, size: GROUND.size }), dark: false };
    };
    this.bolts = [
      ...this.bolts,
      ...Array.from({ length: GROUND.count }, crack),
      ...BoltArt.branches(main, { seed: 11, count: BOLT.forks }).map((bolt) => ({ bolt, dark: false })),
      { bolt: main, dark: true, trunk: true },
    ];
  }

  shatter() {
    const { camera } = this.state;
    this.glass = new GlassBreak(camera.worldToScreen(this.spot));
  }

  close() {
    this.clear();
  }

  framing() {
    const { tight, strikes, close, land, back, end, stand } = this.beats;
    const { zoom } = this.from;
    const fits = Math.min(ZOOM.most, ZOOM.room / (2 * (this.spot.radius + CIRCLE.room + 40)));
    const wide = { x: this.spot.x, y: this.spot.y, zoom: zoom * fits };
    const near = { ...wide, zoom: wide.zoom * ZOOM.closer };
    if (this.time < stand[1]) return SceneCamera.blend(this.from, wide, Easing.inOut(this.share([0.1, stand[1]])));
    if (this.time < close[0]) return SceneCamera.blend(wide, near, this.share([tight[0], strikes.at(-1)]) ** 1.5);
    const face = { ...this.start, zoom: wide.zoom * ZOOM.face };
    if (!this.landed) return SceneCamera.blend(near, face, Easing.inOut(this.share(close)));
    const both = { ...wide, x: (this.spot.x + this.player.x) / 2, y: (this.spot.y + this.player.y) / 2 };
    if (this.time < back) return SceneCamera.blend(near, both, Easing.out(this.share([land, back])));
    return SceneCamera.blend(both, this.home, Easing.inOut(this.share([back, end])));
  }

  renderUnder(ctx) {
    const { stand, tight, strikes } = this.beats;
    this.circle.render(ctx, { stand: this.share(stand), tight: this.share(tight), crawl: this.share([tight[1], strikes.at(-1)]), time: this.time });
    this.renderYank(ctx);
    this.renderBands(ctx);
    this.cuts.forEach((cut) => {
      cut.renderUnder(ctx);
      cut.render(ctx);
    });
    this.bolts.forEach(({ bolt, dark }) => BoltArt.render(ctx, bolt, 1, { dark }));
  }

  renderBands(ctx) {
    const alpha = ctx.globalAlpha;
    this.bolts.filter(({ dark }) => dark).forEach(({ bolt }) => {
      ctx.globalAlpha = alpha * 0.55 * BoltArt.strength(bolt);
      BoltArt.fill(ctx, bolt.points, bolt.size * BOLT.band, DAGGER_COLORS.smoke);
    });
    ctx.globalAlpha = alpha;
  }

  renderYank(ctx) {
    const flown = Easing.out(this.share([LOOK.pull[0], LOOK.pull[0] + 0.1]));
    if (!this.landed || this.glass || flown <= 0) return;
    const angle = DaggerArt.toward(this.player, this.spot);
    const from = DaggerArt.ahead(this.player, angle, YANK.hand);
    const goal = DaggerArt.ahead(this.spot, angle, -this.spot.radius * 0.9);
    const to = { x: from.x + (goal.x - from.x) * flown, y: from.y + (goal.y - from.y) * flown };
    const slack = YANK.sag * (1 - Easing.out(this.share([LOOK.pull[1] - 0.1, LOOK.pull[1]])));
    const count = Math.max(2, Math.round(Math.hypot(to.x - from.x, to.y - from.y) / YANK.spacing));
    ChainLine.along(ctx, ChainLine.curve(from, { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 + slack }, to), count, YANK.size, slack < 1 ? CIRCLE.chain.lit : CIRCLE.chain.colors);
  }

  renderOver(ctx) {
    if (!this.landed) this.strokes.forEach((stroke) => stroke.render(ctx));
    this.place.over(ctx);
  }

  renderSolid(ctx, view) {
    view.render(ctx);
    if (this.glass) this.takeGlass(ctx);
    view.renderNumbers(ctx);
  }

  renderScreen(ctx) {
    this.breakGlass(ctx);
    super.renderScreen(ctx);
  }

  breakGlass(ctx) {
    const { glass } = this;
    if (!glass) return;
    if (!glass.picture) this.takeGlass(ctx);
    glass.render(ctx);
  }

  takeGlass(ctx) {
    this.glass.take(this.capture(ctx));
    this.clear();
  }

  capture({ canvas }) {
    const picture = this.shelf.take('glass', () => Object.assign(document.createElement('canvas'), { width: canvas.width, height: canvas.height }));
    const target = picture.getContext('2d');
    target.drawImage(canvas, 0, 0);
    return picture;
  }

  hudAlpha() {
    return Track.smooth(this.time, this.beats.back + 0.1, this.duration - 0.02);
  }
}
