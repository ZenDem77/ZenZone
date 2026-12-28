import { KIYO_BODY } from '../../data/kiyo/body.js';
import { KiyoTrace } from './KiyoTrace.js';

const TAU = Math.PI * 2;
const { step: STEP, neck, girth, gone } = KIYO_BODY;

export class KiyoNeck {
  constructor(skull, away) {
    this.wave = 0;
    this.roll = 0;
    this.sink = neck.sink.calm;
    this.rolling = 0;
    this.points = [KiyoNeck.nape(skull)];
    for (let index = 1; index < neck.stations; index++) this.points.push(KiyoNeck.next(this.points[index - 1], away));
    this.stations = [];
  }

  static nape({ x, y, angle, radius }) {
    return { x: x - Math.cos(angle) * radius * neck.start, y: y - Math.sin(angle) * radius * neck.start };
  }

  static next({ x, y }, angle) {
    return { x: x + Math.cos(angle) * STEP, y: y + Math.sin(angle) * STEP };
  }

  static turn(from, to) {
    return Math.atan2(Math.sin(to - from), Math.cos(to - from));
  }

  static girthAt(along) {
    const share = Math.min(1, along / girth.swell);
    return girth.nape + (girth.trunk - girth.nape) * share * share * (3 - 2 * share);
  }

  offset(along, pull, stir) {
    const { curve, wave } = neck;
    const bent = curve.angle * pull * Math.sin((along / curve.length) * TAU) * Math.max(0, 1 - along / curve.fade);
    const grown = Math.min(1, along / wave.from);
    return bent + grown * (wave.idle + (wave.swim - wave.idle) * stir) * Math.sin((along / wave.length) * TAU - this.wave);
  }

  trace(skull) {
    return new KiyoTrace(this.points, skull.radius * neck.start);
  }

  slide(trace, skull) {
    this.points = this.points.map((_, index) => (index === 0 ? KiyoNeck.nape(skull) : trace.point(trace.gone + index * STEP)));
  }

  update(dt, { skull, rise, pull, speed, sink, home, lake, trace = null, over = 1 }) {
    const { wave, roll } = neck;
    const stir = Math.min(1, speed / roll.full);
    this.wave += (wave.rate + speed * wave.faster) * dt;
    this.roll += (roll.rate + speed * roll.faster) * dt;
    this.sink += (sink - this.sink) * (1 - Math.exp(-neck.sink.rate * dt));
    this.rolling += (stir - this.rolling) * (1 - Math.exp(-3 * dt));
    if (trace) this.slide(trace, skull);
    else this.follow(dt, { skull, pull, stir, home, lake });
    this.stations = this.points.map((point, index) => {
      const along = index * STEP;
      const dry = !lake.contains(point);
      return { ...point, along, dry, radius: KiyoNeck.girthAt(along), z: this.depth(along, rise, dry, over) };
    });
  }

  follow(dt, { skull, pull, stir, home, lake }) {
    const { stiff, tight } = neck;
    const { points } = this;
    points[0] = KiyoNeck.nape(skull);
    let before = skull.angle + Math.PI;
    let bent = 0;
    for (let index = 1; index < points.length; index++) {
      const share = (index - 1) / (points.length - 2);
      const along = index * STEP;
      const from = points[index - 1];
      const free = Math.atan2(points[index].y - from.y, points[index].x - from.x);
      const bend = this.offset(along, pull, stir);
      const wanted = before + bend - bent;
      bent = bend;
      let angle = free + KiyoNeck.turn(free, wanted) * (1 - Math.exp(-(stiff[0] * (stiff[1] / stiff[0]) ** share) * dt));
      const homeward = Math.atan2(home.y - from.y, home.x - from.x);
      if (Math.hypot(home.x - from.x, home.y - from.y) > neck.slack) angle += KiyoNeck.turn(angle, homeward) * (1 - Math.exp(-(neck.home + (lake.contains(from) ? 0 : neck.ashore)) * share * dt));
      const most = STEP / (tight * KiyoNeck.girthAt(along));
      angle = before + Math.max(-most, Math.min(most, KiyoNeck.turn(before, angle)));
      points[index] = KiyoNeck.next(from, angle);
      before = angle;
    }
  }

  depth(along, rise, dry, over) {
    const { roll, sink } = neck;
    const share = Math.min(1, along / this.sink);
    const low = rise + (gone - rise) * share ** sink.shape;
    const inside = Math.max(0, Math.min(1, (along - roll.from) / roll.ends[0])) * Math.max(0, Math.min(1, (roll.to - along) / roll.ends[1]));
    const swell = Math.max(0, Math.sin((along / roll.length) * TAU - this.roll)) * roll.height * this.rolling * inside;
    const z = Math.min(1.2, low + swell);
    return dry && share < 1 && rise > 0 ? Math.max(1, z) : Math.min(rise + over, z);
  }
}
