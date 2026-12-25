import { HERO_MODEL } from '../../../../data/worldEnd/heroModel.js';
import { Tint } from '../../Tint.js';
import { Frame } from '../gl/Frame.js';
import { Vec } from '../gl/Vec.js';
import { Shapes } from './Shapes.js';
import { StaffModel } from './StaffModel.js';

const TAU = Math.PI * 2;

export class BookModel {
  constructor(shelf, hero) {
    const { size, cover, edge, page, spine, ink, signs, orb, hand } = hero.puppet.book.settings;
    const model = HERO_MODEL.book;
    const { open, half, lines } = model;
    const wide = size * model.wide;
    const tall = size * model.tall;
    const leaf = (side, box) => Shapes.moved(Shapes.box(box), Frame.turned({ at: [0, 0, 0], yaw: -side * open }));
    const sides = (build) => [1, -1].flatMap((side) => build(side));
    this.hand = Tint.linear(hand.color ?? hero.color);
    this.orbAt = [0, tall * model.orb.along, model.orb.high];
    const sheet = shelf.mesh(Shapes.box({ y0: -tall * model.loose.size, y1: tall * model.loose.size, w0: wide * model.loose.size * 0.7, d0: half.loose }));
    this.pages = Array.from({ length: model.loose.count }, (_, index) => ({ mesh: sheet, color: Tint.linear(page), edged: true, index, shine: 0 }));
    this.parts = [
      ...sides((side) => [
        { mesh: shelf.mesh(leaf(side, { x: side * wide * 0.52, y0: -tall, y1: tall, w0: wide * 0.52, d0: half.cover })), color: Tint.linear(cover), edged: true },
        { mesh: shelf.mesh(Shapes.moved(leaf(side, { x: side * wide * 0.48, y0: -tall * 0.92, y1: tall * 0.92, w0: wide * 0.45, d0: half.pages }), Frame.of({ at: [0, 0, half.pages + half.cover] }))), color: Tint.linear(page), edged: true, shine: model.shine },
        ...(edge ? [1, -1] : []).map((end) => ({ mesh: shelf.mesh(leaf(side, { x: side * wide * 0.52, y0: end * tall * 0.95 - half.edge, y1: end * tall * 0.95 + half.edge, w0: wide * 0.53, d0: half.cover * 1.35 })), color: Tint.linear(edge) })),
        ...(signs.length ? lines : []).map(([along, long]) => ({ mesh: shelf.mesh(Shapes.moved(leaf(side, { x: side * wide * 0.5, y0: along * tall - half.line, y1: along * tall + half.line, w0: wide * long, d0: half.line }), Frame.of({ at: [0, 0, half.pages * 2 + half.cover] }))), color: Tint.linear(ink) })),
      ]),
      { mesh: shelf.mesh(Shapes.rod([[0, -tall, 0], [0, tall, 0]], half.spine, [0, 0, 1])), color: Tint.linear(spine), edged: true },
      { mesh: shelf.mesh(Shapes.ball(2)), color: Tint.linear(orb.color), shine: model.orb.shine, edged: true, place: Frame.of({ at: this.orbAt, scale: orb.radius }) },
      { mesh: shelf.mesh(Shapes.ball(1)), color: Tint.linear(orb.core), shine: model.orb.shine, place: Frame.of({ at: Vec.add(this.orbAt, [0, 0, orb.radius * 0.35]), scale: orb.radius * 0.78 }) },
      ...this.pages,
    ];
    this.shell = [];
    this.tip = this.orbAt;
  }

  hold(rise, guard, side, grip = null, { time = 0, ring = 0 } = {}) {
    const { flat, raised, guard: guarded, lift, bob } = HERO_MODEL.book;
    const blend = (values) => Vec.mix(Vec.mix(values[0], values[1], rise), values[2], guard);
    const names = ['hand', 'along', 'facing'];
    const held = Object.fromEntries(names.map((name) => [name, blend([flat[name].map((value, axis) => (axis ? value : value * side)), raised[name], guarded[name]])]));
    const { hand, along, facing } = grip ? Vec.mixed(held, grip, grip.share) : held;
    const spot = Vec.add(Vec.mix(Vec.add(hand, flat.book), Vec.add(hand, lift), rise), [0, Math.sin(time * bob.rate) * bob.high * rise, 0]);
    const frame = Frame.along(spot, along, facing);
    this.pages.forEach((sheet) => { sheet.frame = this.loose(sheet.index, spot, time, ring); });
    return { hand, frame };
  }

  loose(index, spot, time, ring) {
    const { count, near, far, high, rate, tumble } = HERO_MODEL.book.loose;
    const flow = (index / count + time * rate) % 1;
    const shown = Math.min(1, Math.max(0, ring)) * Math.sin(flow * Math.PI) ** 0.5;
    const turn = (index / count) * TAU * 2 + flow * TAU * 1.6;
    const reach = (near + (far - near) * flow) * (0.4 + 0.6 * ring);
    return Frame.turned({ at: Vec.add(spot, [Math.cos(turn) * reach, flow * high * ring, Math.sin(turn) * reach]), yaw: -turn, pitch: time * tumble + index, roll: index * 1.7, scale: Math.max(0.001, shown) });
  }

  hands(hand, rise, guard, grip = null) {
    return StaffModel.reach(hand, rise, guard, grip);
  }
}
