import { HERO_MODEL } from '../../../../data/worldEnd/heroModel.js';
import { KATANA_MODEL } from '../../../../data/katana/model.js';
import { Tint } from '../../Tint.js';
import { Track } from '../../Track.js';
import { Frame } from '../gl/Frame.js';
import { Vec } from '../gl/Vec.js';
import { Shapes } from './Shapes.js';

const { blade: BLADE, handle: HANDLE, guard: GUARD, sheath: SHEATH, worn: WORN, poses: POSES, draw: DRAW, hands: HANDS } = KATANA_MODEL;

export class KatanaModel {
  constructor(shelf, hero) {
    const { blade, hand } = hero.puppet.katana;
    const { colors, sheath } = blade;
    const part = (data, color, more = {}) => ({ mesh: shelf.mesh(data), color: Tint.linear(color), ...more });
    this.settings = blade;
    this.unit = hero.radius;
    this.length = (blade.length / hero.radius) * BLADE.share;
    this.gripAt = (blade.handle.length / hero.radius) * HANDS.hold;
    this.hand = Tint.linear(hand);
    this.cased = [
      part(this.sheath(), colors.sheath, { edged: true }),
      ...sheath.bands.map((band) => part(this.band(band), band.color, { shine: 0.06 })),
    ];
    this.parts = [
      { ...part(this.blade('steel'), colors.steel, { shine: BLADE.shine.steel, steel: true }), color: Tint.scale(Tint.linear(colors.steel), BLADE.dim) },
      part(this.blade('edge'), colors.edge, { shine: BLADE.shine.edge, steel: true }),
      part(this.handle(), colors.handle, { edged: true }),
      part(this.wraps(), colors.wrap),
      part(this.disc(1, 1), colors.guard, { edged: true }),
      part(this.disc(0.62, 1.9), colors.metal, { shine: 0.08 }),
      ...this.cased,
    ];
    this.shell = [shelf.mesh(this.blade('whole', HERO_MODEL.outline.thin))];
  }

  bend(share, length = this.length) {
    return -(this.settings.curve / this.settings.length) * length * share * share;
  }

  width(share) {
    const [from, to] = this.settings.width;
    const body = (from + (to - from) * share) / this.unit;
    return share < BLADE.point ? body : body * Math.sqrt(Math.max(0, 1 - ((share - BLADE.point) / (1 - BLADE.point)) ** 1.6));
  }

  blade(part, grow = 0) {
    const rings = Array.from({ length: BLADE.steps + 1 }, (_, index) => {
      const share = index / BLADE.steps;
      const wide = Math.max(0.004, this.width(share));
      const half = (BLADE.thick / 2) * Math.min(1, (wide * this.unit) / this.settings.width[1]) + grow;
      const x = this.bend(share);
      const y = share * this.length + (index === BLADE.steps ? grow : 0);
      const ring = (side) => [[x - wide * BLADE.back - grow, y, side * half * 0.7], [x + wide * BLADE.ridge, y, side * half], [x + wide * BLADE.front + grow, y, 0]];
      return { top: ring(1), low: ring(-1) };
    });
    return rings.slice(1).flatMap((ring, index) => {
      const last = rings[index];
      const top = (at) => Shapes.quad(last.top[at], last.top[at + 1], ring.top[at + 1], ring.top[at]);
      const low = (at) => Shapes.quad(last.low[at], ring.low[at], ring.low[at + 1], last.low[at + 1]);
      const steel = [...top(0), ...low(0), ...Shapes.quad(last.low[0], last.top[0], ring.top[0], ring.low[0])];
      const edge = [...top(1), ...low(1)];
      return { steel, edge, whole: [...steel, ...edge] }[part];
    });
  }

  static oval(points, radius, flat, sides) {
    return Shapes.moved(Shapes.tube(points, radius, sides), Frame.of({ z: [0, 0, flat] }));
  }

  handle() {
    const long = this.settings.handle.length / this.unit;
    return KatanaModel.oval([[0, -long - 0.02, 0], [0, -long, 0], [0, 0, 0]], [0.01, HANDLE.radius, HANDLE.radius * 0.94], HANDLE.flat, 12);
  }

  wraps() {
    const { length, wraps } = this.settings.handle;
    const step = length / this.unit / wraps;
    const { wrap, high, radius, flat } = HANDLE;
    return Array.from({ length: wraps }, (_, index) => -step * (index + 0.5)).flatMap((y) => [1, -1].flatMap((side) => {
      const z = side * radius * flat;
      const ring = [[0, y + step * 0.44, z], [-wrap, y, z], [0, y - step * 0.44, z], [wrap, y, z]];
      return ring.flatMap((corner, index) => Shapes.outward(corner, ring[(index + 1) % 4], [0, y, z + side * high], [0, y, 0]));
    }));
  }

  disc(size, deep) {
    const [wide, half] = [GUARD.radius * size, GUARD.thick * deep];
    return KatanaModel.oval([[0, -half - 0.01, 0], [0, -half, 0], [0, half, 0], [0, half + 0.01, 0]], [0.01, wide, wide, 0.01], GUARD.flat, 18);
  }

  sheathSpot(share) {
    const long = this.length * SHEATH.longer;
    return [this.bend(share, long), share * long, 0];
  }

  sheath() {
    const shares = Array.from({ length: SHEATH.steps + 1 }, (_, index) => index / SHEATH.steps);
    const points = shares.map((share) => this.sheathSpot(share));
    return KatanaModel.oval([Vec.add(points[0], [0, -0.01, 0]), ...points, this.sheathSpot(1.015)], [0.02, ...shares.map(KatanaModel.slim), 0.02], SHEATH.flat, 14);
  }

  static slim(share) {
    return SHEATH.radius * (1 - share * 0.16);
  }

  band({ at, size }) {
    const wide = KatanaModel.slim(at) * SHEATH.band;
    const half = size / 2 / this.unit;
    const [x, y] = this.sheathSpot(at);
    const spots = [[-half, wide * 0.6], [-half, wide], [half, wide], [half, wide * 0.6]].map(([up, radius], index) => ({ point: [x, y + up + (index % 3 ? 0 : Math.sign(up) * 0.01), 0], radius }));
    return KatanaModel.oval(spots.map(({ point }) => point), spots.map(({ radius }) => radius), SHEATH.flat, 14);
  }

  static swung(from, to, share) {
    const way = Vec.mix(Vec.unit(from), Vec.unit(to), share);
    return Vec.unit(Vec.add(way, [DRAW.arc, DRAW.arc * 0.4, 0], Math.sin(share * Math.PI)));
  }

  static mix(a, b, share) {
    return Object.fromEntries(Object.keys(a).map((name) => [name, Vec.mix(a[name], b[name], share)]));
  }

  drawn(guard, grip) {
    if (grip) return { out: grip.out ?? 0, free: grip.loose ?? 1, on: grip.grab ?? 1 };
    return { out: DRAW.most * Track.smooth(guard, ...DRAW.pull), free: Track.smooth(guard, ...DRAW.free), on: Track.smooth(guard, 0, DRAW.pull[1] * 0.5) };
  }

  hold(rise, guard, side, grip = null) {
    const worn = KatanaModel.mix(WORN.flat, WORN.stood, rise);
    const place = grip?.worn ? KatanaModel.mix(worn, grip.worn, grip.share) : worn;
    const { out, free, on } = this.drawn(guard, grip);
    const pose = grip?.hand ? { hand: grip.hand, along: grip.along, facing: grip.facing } : KatanaModel.mix(POSES.held, POSES.guard, Track.smooth(guard, ...DRAW.pose));
    const along = Vec.unit(pose.along);
    const way = free <= 0 ? Vec.unit(place.along) : free >= 1 ? along : KatanaModel.swung(place.along, along, free);
    const facing = Vec.unit(Vec.mix(place.facing, pose.facing, free));
    const root = Vec.mix(Vec.add(place.at, Vec.unit(place.along), -out * this.length), Vec.add(pose.hand, along, this.gripAt), free);
    const frame = Frame.along(root, way, facing);
    this.worn = place;
    this.cased.forEach((part) => { part.frame = Frame.along(place.at, place.along, place.facing); });
    this.shown = out > 0 || free > 0;
    this.tip = [this.bend(1), this.length, 0];
    return { hand: Vec.mix(HANDS.idle, Vec.add(root, way, -this.gripAt), on), frame };
  }

  hands(hand, rise, guard, grip = null) {
    const { radius, sheath, brace } = HANDS;
    const open = Vec.mix(Vec.add(sheath, Vec.sub(this.worn.at, WORN.stood.at)), brace, Track.smooth(guard, ...DRAW.pose));
    return [{ at: hand, radius }, { at: grip?.free ? Vec.mix(open, grip.free, grip.share) : open, radius }];
  }
}
