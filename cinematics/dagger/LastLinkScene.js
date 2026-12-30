import { DAGGER_COLORS } from '../../data/dagger/effects.js';
import { DAGGER_SCENES } from '../../data/dagger/scenes.js';
import { BoltArt } from '../../effects/dagger/BoltArt.js';
import { CutLight } from '../../effects/dagger/CutLight.js';
import { DaggerArt } from '../../effects/dagger/DaggerArt.js';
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
const { bolt: BOLT, ground: GROUND, others: OTHERS, cuts: CUTS, zoom: ZOOM } = LOOK;

export class LastLinkScene extends PairScene {
  constructor(state, ultimate) {
    super(state, ultimate, LOOK, LOOK.cues);
    this.look = LOOK;
    this.target = ultimate.target;
    this.spot = { x: this.target.x, y: this.target.y, radius: this.target.radius };
    this.others = ultimate.targets.filter((enemy) => enemy !== this.target).slice(0, OTHERS.most);
    this.facing = Math.atan2(this.target.y - this.player.y, this.target.x - this.player.x);
    this.circle = new ShadowCircle(this.player, this.target);
    this.shelf = new PictureShelf();
    this.bolts = [];
    this.cuts = [];
    this.glass = null;
    this.begin();
  }

  extras() {
    return [{ at: LOOK.shatter, action: () => this.shatter() }];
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
    this.pose('pull', this.landed ? 0 : 1);
    if (this.time < LOOK.shatter) this.place.lead(this.place.center, this.ultimate.opener.settings.radius, { grown: 1, loose: this.share(LOOK.loose), drain: 1 });
  }

  pass(realDt) {
    this.circle.pass(realDt, this.landed ? 0 : this.share(LOOK.crawl));
    this.bolts.forEach(({ bolt }) => BoltArt.pass(bolt, realDt * BOLT.slow));
    this.bolts = this.bolts.filter(({ bolt }) => !BoltArt.gone(bolt));
    this.cuts.forEach((cut) => cut.update(realDt));
    this.cuts = this.cuts.filter(({ alive }) => alive);
    this.glass?.update(realDt);
    if (this.glass && this.since(LOOK.shatter) > LOOK.waits) this.clear();
  }

  clear() {
    if (this.place.led) this.place.reset();
  }

  strike() {
    super.strike();
    this.circle.strike();
    const { x, y, radius } = this.spot;
    const main = BoltArt.strike({ x: x + 46, y: y - BOLT.above }, { x, y: y + radius * 0.3 }, { seed: 11, size: BOLT.size });
    const random = new SeededRandom(29);
    const crack = (_, index) => {
      const angle = ((index + random.range(0.15, 0.85)) / GROUND.count) * TAU;
      return { bolt: BoltArt.strike(DaggerArt.ahead(this.spot, angle, radius * 0.5), DaggerArt.ahead(this.spot, angle, radius + random.range(...GROUND.long)), { seed: 40 + index, size: GROUND.size }), dark: false };
    };
    this.bolts = [
      ...Array.from({ length: GROUND.count }, crack),
      ...this.others.map((enemy, index) => ({ bolt: BoltArt.strike(this.spot, enemy, { seed: 70 + index, size: OTHERS.size }), dark: false })),
      ...BoltArt.branches(main, { seed: 11, count: BOLT.forks }).map((bolt) => ({ bolt, dark: false })),
      { bolt: main, dark: true },
    ];
    this.cuts = this.circle.shades.filter((_, index) => index % 2 === 0).map(({ angle }, index) => new CutLight({ x, y, angle, long: CUTS.long + radius + (index % 3) * 18, wide: CUTS.wide, shards: CUTS.shards, seed: 90 + index }));
  }

  shatter() {
    const { camera } = this.state;
    this.glass = new GlassBreak(camera.worldToScreen(this.spot));
  }

  close() {
    this.clear();
  }

  framing() {
    const { crawl, land, back, end, stand } = this.beats;
    const { zoom } = this.from;
    const fits = Math.min(ZOOM.most, ZOOM.room / (2 * (this.spot.radius + CIRCLE.room + 40)));
    const wide = { x: this.spot.x, y: this.spot.y, zoom: zoom * fits };
    const near = { ...wide, zoom: wide.zoom * ZOOM.closer };
    if (this.time < stand[1]) return SceneCamera.blend(this.from, wide, Easing.inOut(this.share([0.1, stand[1]])));
    if (this.time < land) return SceneCamera.blend(wide, near, this.share([stand[1], crawl[1]]) ** 1.5);
    if (this.time < back) return SceneCamera.blend(near, wide, Easing.out(this.share([land, back])));
    return SceneCamera.blend(wide, this.home, Easing.inOut(this.share([back, end])));
  }

  renderUnder(ctx) {
    const { stand, tight, crawl, land } = this.beats;
    this.circle.render(ctx, { stand: this.share(stand), tight: this.share(tight), crawl: this.share(crawl), since: this.landed ? this.since(land) : -1, time: this.time });
    this.renderBand(ctx);
    this.cuts.forEach((cut) => {
      cut.renderUnder(ctx);
      cut.render(ctx);
    });
    this.bolts.forEach(({ bolt, dark }) => BoltArt.render(ctx, bolt, 1, { dark }));
  }

  renderBand(ctx) {
    const main = this.bolts.at(-1);
    if (!main?.dark) return;
    ctx.save();
    ctx.globalAlpha *= 0.55 * BoltArt.strength(main.bolt);
    BoltArt.fill(ctx, main.bolt.points, BOLT.size * BOLT.band, DAGGER_COLORS.smoke);
    ctx.restore();
  }

  renderOver(ctx) {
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
