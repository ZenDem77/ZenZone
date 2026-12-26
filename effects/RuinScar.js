import { SOLID_ULTIMATE } from '../data/ultimates/solid.js';
import { PictureShelf } from '../render/PictureShelf.js';
import { SeededRandom } from '../render/SeededRandom.js';
import { Shapes } from '../cinematics/worldEnd/solid/shapes/Shapes.js';

const { unit, ruin } = SOLID_ULTIMATE;
const TAU = Math.PI * 2;

export class RuinScar {
  constructor(wound, origin, { wait = 0, ...settings }, map) {
    this.look = { ...ruin.scar, ...settings };
    this.age = -wait;
    this.random = new SeededRandom(this.look.seed);
    this.spot = (local) => {
      const [x, z] = wound.place(local);
      return [origin.x + x * unit, origin.y + z * unit];
    };
    const rims = [];
    const holes = [];
    const cores = [];
    const { rim, core } = this.look;
    const layers = [[rims, 1, rim], [holes, 1, 0], [cores, core, 0]];
    wound.bowls.forEach((bowl) => layers.forEach(([list, share, grow]) => list.push(this.ring(bowl, share, grow))));
    wound.cuts.forEach((cut) => layers.forEach(([list, share, grow]) => list.push(this.gash(cut, share, grow, wound.constructor.narrow))));
    this.rim = RuinScar.path(rims);
    this.hole = RuinScar.path(holes);
    this.core = RuinScar.path(cores);
    this.rubble = RuinScar.path(wound.wounds.flatMap((part) => this.stones(part)));
    const [x, y] = this.spot([0, 0]);
    this.bounds = [0, 0, map.width, map.height];
    this.solids = RuinScar.solids(map, x, y, wound.reach * unit);
  }

  static solids({ obstacles, ponds = [] }, x, y, reach) {
    const near = (rect) => Math.hypot(Math.max(rect.x - x, 0, x - rect.x - rect.width), Math.max(rect.y - y, 0, y - rect.y - rect.height)) < reach;
    const wet = (pond) => (pond.flows ? pond.samples.some((sample) => Math.hypot(sample.x - x, sample.y - y) < reach + sample.half) : Math.hypot(pond.x - x, pond.y - y) < reach + pond.extent);
    return [
      ...obstacles.filter(near).map((rect) => (ctx) => {
        ctx.beginPath();
        ctx.rect(rect.x, rect.y, rect.width, rect.height);
      }),
      ...ponds.filter(wet).map((pond) => (ctx) => pond.trace(ctx, pond.shoreWidth)),
    ];
  }

  wear({ picture, reach, x, y }) {
    const left = x - reach;
    const top = y - reach;
    const sharp = picture.width / (reach * 2);
    const kept = Object.assign(document.createElement('canvas'), { width: picture.width, height: picture.height });
    const page = kept.getContext('2d');
    page.scale(sharp, sharp);
    page.translate(-left, -top);
    this.stayOnGround(page);
    page.drawImage(picture, left, top, reach * 2, reach * 2);
    (this.prints ??= []).push({ kept: PictureShelf.guard(kept), place: [left, top, reach * 2, reach * 2] });
  }

  stayOnGround(ctx) {
    ctx.beginPath();
    ctx.rect(...this.bounds);
    ctx.clip();
    this.solids.forEach((trace) => {
      trace(ctx);
      ctx.rect(...this.bounds);
      ctx.clip('evenodd');
    });
  }

  static path(shapes) {
    const path = new Path2D();
    shapes.map((points) => (Shapes.isTurned(points) ? points.toReversed() : points)).forEach((points) => {
      points.forEach(([x, y], index) => (index ? path.lineTo(x, y) : path.moveTo(x, y)));
      path.closePath();
    });
    return path;
  }

  rough() {
    return 1 + this.random.range(-this.look.jag, this.look.jag);
  }

  ring({ at, wide }, share, grow) {
    const count = Math.max(9, Math.round(wide * 6));
    return Array.from({ length: count }, (_, index) => {
      const reach = (wide * share + grow) * this.rough();
      return this.spot([at[0] + Math.cos((index / count) * TAU) * reach, at[1] + Math.sin((index / count) * TAU) * reach]);
    });
  }

  static sway(wander, seed) {
    if (!wander) return () => 0;
    const random = new SeededRandom(seed);
    const waves = [0.8, 2.1, 5.3, 9.7].map((rate, index) => [rate * random.range(0.85, 1.2), random.range(0, TAU), 1 / (index + 1)]);
    return (share, long) => wander * Math.sin(share * Math.PI) ** 0.4 * waves.reduce((sum, [rate, phase, size]) => sum + Math.sin(share * long * rate + phase) * size, 0);
  }

  gash({ line: [[ax, az], [bx, bz]], wide: full, blunt }, thin, grow, narrow) {
    const { wander, step, slim } = this.look;
    const wide = full * (blunt || full > 0.4 ? 1 : slim);
    const long = Math.hypot(bx - ax, bz - az);
    const [dx, dz] = [(bx - ax) / long, (bz - az) / long];
    const count = Math.ceil(long / step);
    const sway = RuinScar.sway(wander, Math.round((ax + bz) * 97) + this.look.seed);
    const side = (way) => Array.from({ length: count + 1 }, (_, index) => {
      const share = index / count;
      const out = sway(share, long) + way * ((wide * thin * narrow(share, blunt) + (index % count ? grow * 0.8 : 0)) * this.rough() + (index % 2 ? 0.12 * thin * slim : 0));
      return this.spot([ax + dx * long * share - dz * out, az + dz * long * share + dx * out]);
    });
    return [...side(1), ...side(-1).reverse()];
  }

  stones({ at, line, wide }) {
    const { random, look } = this;
    const count = Math.round((line ? Math.hypot(line[1][0] - line[0][0], line[1][1] - line[0][1]) : wide * 3) * look.stones);
    return Array.from({ length: count }, () => {
      const share = random.next();
      const angle = random.range(0, TAU);
      const far = wide * random.range(0.9, 1.3) + random.range(0.2, 1.5);
      const [x, z] = line ? line[0].map((value, axis) => value + (line[1][axis] - value) * share) : at;
      const heart = this.spot([x + Math.cos(angle) * far, z + Math.sin(angle) * far]);
      const size = random.range(...look.size);
      const corners = random.int(4, 6);
      const turn = random.range(0, TAU);
      return Array.from({ length: corners }, (_, index) => {
        const way = turn + (index / corners) * TAU;
        const reach = size * random.range(0.7, 1.15);
        return [heart[0] + Math.cos(way) * reach, heart[1] + Math.sin(way) * reach];
      });
    });
  }

  get alive() {
    return this.age < this.look.hold + this.look.fade;
  }

  update(realDt) {
    this.age += realDt;
  }

  renderPrints(ctx, left, heat) {
    const [cold, warm = cold] = this.prints;
    const { calm } = this.look;
    ctx.save();
    ctx.globalAlpha = left * (calm + (1 - calm) * heat);
    ctx.drawImage(cold.kept, ...cold.place);
    if (heat > 0) {
      ctx.globalAlpha = left * heat;
      ctx.drawImage(warm.kept, ...warm.place);
    }
    ctx.restore();
  }

  render(ctx) {
    const { look: scar } = this;
    const { soil, glow } = scar;
    const left = Math.min(1, Math.max(0, 1 - (this.age - scar.hold) / scar.fade));
    const heat = Math.min(1, Math.max(0, 1 - (this.age - scar.hot) / scar.cool));
    if (this.prints?.every(({ kept }) => PictureShelf.isWhole(kept))) {
      this.renderPrints(ctx, left, heat);
      return;
    }
    ctx.save();
    this.stayOnGround(ctx);
    ctx.globalAlpha = scar.rimOpacity * left;
    ctx.fillStyle = soil;
    ctx.fill(this.rim);
    ctx.globalAlpha = scar.opacity * left;
    ctx.fillStyle = scar.dark;
    ctx.fill(this.hole);
    ctx.fill(this.core);
    if (heat > 0) {
      ctx.globalAlpha = heat * left * scar.glowOpacity;
      ctx.fillStyle = glow;
      ctx.fill(this.core);
    }
    ctx.globalAlpha = scar.stoneOpacity * left;
    ctx.fillStyle = soil;
    ctx.strokeStyle = scar.dark;
    ctx.lineWidth = scar.edge;
    ctx.fill(this.rubble);
    ctx.stroke(this.rubble);
    ctx.restore();
  }
}
