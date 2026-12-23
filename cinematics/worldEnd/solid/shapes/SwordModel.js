import { HERO_MODEL } from '../../../../data/worldEnd/heroModel.js';
import { Tint } from '../../Tint.js';
import { Frame } from '../gl/Frame.js';
import { Vec } from '../gl/Vec.js';
import { Shapes } from './Shapes.js';

const DEGREES = Math.PI / 180;

export class SwordModel {
  constructor(shelf, hero) {
    const { sword, reach } = hero.puppet;
    const { hand, pommel, grip, guard, blade } = sword.settings;
    const { ridge, trim, hilt } = HERO_MODEL.sword;
    const { grow } = HERO_MODEL.outline;
    const length = reach / hero.radius - hand.distance - blade.start;
    const profile = SwordModel.profile(blade).map(([along, left, right = left]) => [along, left * trim, right * trim]);
    const { from, to, color: line } = blade.fuller;
    this.distance = hand.distance;
    this.hand = Tint.linear(hand.color ?? hero.color);
    this.parts = [
      { mesh: shelf.mesh(Shapes.blade(profile, blade.start, length, ridge)), color: Tint.linear(blade.upperColor), other: Tint.linear(blade.lowerColor), shine: 0.06 },
      { mesh: shelf.mesh(Shapes.box({ y0: guard.start, y1: guard.end, w0: guard.width * 0.5, w1: guard.width * 0.46, d0: hilt })), color: Tint.linear(guard.color) },
      { mesh: shelf.mesh(Shapes.box({ y0: 0, y1: grip.length, w0: grip.width * 0.5, d0: grip.width * 0.5 })), color: Tint.linear(grip.color) },
      { mesh: shelf.mesh(Shapes.ball(2), { places: [0, -pommel.offset, 0, pommel.radius, 0, 1, 0, 0] }), color: Tint.linear(pommel.color) },
      { mesh: shelf.mesh(Shapes.box({ y0: blade.start + length * from, y1: blade.start + length * to, w0: 0.05, d0: ridge + 0.02 })), color: Tint.linear(line), shine: 0.5 },
    ];
    this.shell = [
      shelf.mesh(Shapes.blade(profile, blade.start, length, ridge, grow)),
      shelf.mesh(Shapes.box({ y0: guard.start - grow, y1: guard.end + grow, w0: guard.width * 0.5 + grow, d0: hilt + grow })),
    ];
  }

  static profile({ profile, width, straightShare }) {
    return profile ?? [[0, width / 2], [straightShare, width / 2], [1, 0]];
  }

  hold(rise, guard, side) {
    const { flat, raised, guard: guarded } = HERO_MODEL.sword;
    const { right } = HERO_MODEL.hands;
    const angle = (flat.arc * side - 90) * DEGREES;
    const along = [Math.cos(angle), 0, Math.sin(angle)];
    const blend = (values) => Vec.mix(Vec.mix(values[0], values[1], rise), values[2], guard);
    const hand = blend([[along[0] * this.distance, right[1], along[2] * this.distance], right, guarded.hand]);
    return { hand, frame: Frame.along(hand, blend([along, raised.along, guarded.along]), blend([flat.facing, raised.facing, guarded.facing])) };
  }

  hands(hand, rise, guard) {
    const { left, radius, rest, steady } = HERO_MODEL.hands;
    const free = Vec.mix(Vec.mix(rest, left, rise), steady, guard);
    return [{ at: hand, radius }, { at: free, radius: radius * Math.min(1, rise * 1.4) }];
  }
}
