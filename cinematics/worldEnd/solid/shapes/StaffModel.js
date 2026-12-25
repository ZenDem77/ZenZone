import { HERO_MODEL } from '../../../../data/worldEnd/heroModel.js';
import { Tint } from '../../Tint.js';
import { Frame } from '../gl/Frame.js';
import { Vec } from '../gl/Vec.js';
import { PartShape } from './PartShape.js';
import { Shapes } from './Shapes.js';

const FACE = [0, 0, 1];

export class StaffModel {
  constructor(shelf, hero) {
    const { pole, hook, bell, bells, charms, hand } = hero.puppet.staff.settings;
    const { thickness, steps, card, wrap } = HERO_MODEL.staff;
    const unit = hero.radius;
    const wide = (width) => (width / 2 / unit) * thickness;
    this.grip = hand.at;
    this.hand = Tint.linear(hand.color ?? hero.color);
    const straight = [pole.from, pole.to].map((point) => this.spot(point));
    const along = (share) => Vec.mix(straight[0], straight[1], share);
    const curl = StaffModel.curve(hook.points, steps).map((point) => this.spot(point));
    const narrow = curl.map((_, index) => wide(pole.width) * (1 - 0.45 * (index / steps)));
    const tube = (points, radius) => shelf.mesh(Shapes.tube(points, radius, 9, FACE));
    this.parts = [
      { mesh: tube(straight, wide(pole.width)), color: Tint.linear(pole.color), edged: true },
      { mesh: tube(curl, narrow), color: Tint.linear(hook.color), edged: true },
      { mesh: tube([along(pole.wrap.from), along(pole.wrap.to)], wide(pole.wrap.width) * wrap), color: Tint.linear(pole.wrap.color) },
      ...(charms ?? []).flatMap((part) => this.charm(part, unit, card)).map(({ data, color }) => ({ mesh: shelf.mesh(data), color: Tint.linear(color), shine: 0.12, edged: true })),
      ...Array.from({ length: bells }, (_, index) => this.bell(shelf, bell, curl.at(-1), index)).flat(),
    ];
    this.shell = [];
    this.tip = curl.at(-1);
  }

  static curve([start, first, second, end], steps) {
    return Array.from({ length: steps + 1 }, (_, index) => {
      const t = index / steps;
      const s = 1 - t;
      return start.map((value, axis) => s ** 3 * value + 3 * s * s * t * first[axis] + 3 * s * t * t * second[axis] + t ** 3 * end[axis]);
    });
  }

  spot([ahead, across]) {
    return [across - this.grip[1], ahead - this.grip[0], 0];
  }

  charm(part, unit, thick) {
    const [ahead, across] = part.at ?? [0, 0];
    const frame = Frame.of({ at: this.spot([ahead, across]), y: [0, 0, 1], z: [0, -1, 0] });
    return [{ data: Shapes.moved(PartShape.build(part, { unit, thick }), frame), color: part.fill ?? part.stroke }];
  }

  bell(shelf, { size, color, shade, mouth }, end, index) {
    const { profile, scale, rim, clapper, next } = HERO_MODEL.staff.bell;
    const big = size * scale * (1 - index * next.shrink);
    const hang = { root: [end[0] + index * next.at[0], end[1] + index * next.at[1], 0], late: index * next.late };
    const cup = Shapes.tube(profile.map(([along]) => [0, -along * big, 0]), profile.map(([, radius]) => Math.max(0.001, radius * big)), 14, FACE);
    const [low, wide] = profile.at(-1);
    const band = Shapes.tube([[0, -(low - rim.high) * big, 0], [0, -low * big, 0]], [wide * big * rim.grow, wide * big * rim.grow], 14, FACE);
    const ball = Shapes.moved(Shapes.ball(2), Frame.of({ at: [0, -clapper.low * big, 0], scale: clapper.radius * big }));
    return [
      { mesh: shelf.mesh(cup), color: Tint.linear(color), shine: 0.1, edged: true, hang },
      { mesh: shelf.mesh(band), color: Tint.linear(shade), hang },
      { mesh: shelf.mesh(ball), color: Tint.linear(mouth), hang },
    ];
  }

  hold(rise, guard, side, grip = null, { time = 0, ring = 0 } = {}) {
    const { flat, raised, guard: guarded, bell: { sway } } = HERO_MODEL.staff;
    const [ahead, across] = this.grip;
    const blend = (values) => Vec.mix(Vec.mix(values[0], values[1], rise), values[2], guard);
    const held = { hand: blend([[across * side, 1, -ahead], raised.hand, guarded.hand]), along: blend([flat.along, raised.along, guarded.along]), facing: blend([flat.facing, raised.facing, guarded.facing]) };
    const { hand, along, facing } = grip ? Vec.mixed(held, grip, grip.share) : held;
    const frame = Frame.along(hand, along, facing);
    this.parts.filter(({ hang }) => hang).forEach((part) => {
      const { root, late } = part.hang;
      const swing = sway.idle * Math.sin(time * sway.rate - late) + ring * Math.sin(time * sway.ring - late);
      part.place = Frame.join(Frame.of({ at: root }), StaffModel.hanging(frame, swing, rise));
    });
    return { hand, frame };
  }

  static hanging(frame, swing, rise) {
    const inside = (direction) => [0, 1, 2].map((axis) => Vec.dot(direction, [frame[axis * 4], frame[axis * 4 + 1], frame[axis * 4 + 2]]));
    const upright = Vec.unit(Vec.mix([1, -0.3, 0], inside([0, 1, 0]), rise));
    const lean = Vec.unit(Vec.add(upright, Vec.unit(Vec.cross(FACE, upright)), Math.tan(swing)));
    return Frame.along([0, 0, 0], lean, FACE);
  }

  hands(hand, rise, guard, grip = null) {
    return StaffModel.reach(hand, rise, guard, grip);
  }

  static reach(hand, rise, guard, grip) {
    const { left, radius, rest, steady } = HERO_MODEL.hands;
    const open = Vec.mix(Vec.mix(rest, left, rise), steady, guard);
    const free = grip ? Vec.mix(open, grip.free, grip.share) : open;
    return [{ at: hand, radius }, { at: free, radius: radius * Math.min(1, rise * 1.4) }];
  }
}
