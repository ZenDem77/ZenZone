import { SCYTHE_MODEL } from '../../../../data/reaper/model.js';
import { HERO_MODEL } from '../../../../data/worldEnd/heroModel.js';
import { ScytheShape } from '../../../../entities/reaper/ScytheShape.js';
import { Tint } from '../../Tint.js';
import { Frame } from '../gl/Frame.js';
import { Vec } from '../gl/Vec.js';
import { Shapes } from './Shapes.js';

const { pole: POLE, blade: BLADE, bones: BONES, poses: POSES, second: SECOND, hands: HANDS } = SCYTHE_MODEL;
const STOOD = Frame.of({ x: [1, 0, 0], y: [0, 0, 1], z: [0, 1, 0] });

export class ScytheModel {
  constructor(shelf, hero) {
    const { scythe, hand } = hero.puppet.scythe;
    const { head, butt, pole, blade } = scythe;
    const unit = hero.radius;
    const wide = (pole.width / 2 / unit) * POLE.thick;
    const spot = (along) => [0, along / unit, 0];
    const tube = (from, to, radius) => shelf.mesh(Shapes.tube([[0, from / unit - 0.01, 0], spot(from), spot(to), [0, to / unit + 0.01, 0]], [0.01, radius, radius, 0.01], POLE.sides));
    this.butt = butt / unit;
    this.hand = Tint.linear(hand);
    const plate = (outlines, half) => shelf.mesh(outlines.flatMap((outline) => ScytheModel.card(outline, unit, half)));
    const outlines = (bones) => bones.map(({ outline }) => outline);
    const bone = Tint.linear(pole.bone).map((value) => value * BONES.tone);
    this.parts = [
      { mesh: tube(butt, head + 4, wide), color: Tint.linear(pole.color), edged: true },
      ...pole.wraps.map(([from, count]) => ({ mesh: tube(from, from + count * POLE.wrapLong, wide * POLE.wrap), color: Tint.linear(pole.wrap) })),
      { mesh: plate([ScytheShape.blade(scythe)], BLADE.thick), color: Tint.linear(blade.edge), shine: BLADE.edge, edged: true },
      { mesh: plate([ScytheShape.blade(scythe, BLADE.black)], BLADE.thick + BLADE.ridge), color: Tint.linear(blade.steel), shine: BLADE.shine },
      ...(scythe.second ? [{ mesh: plate([ScytheShape.second(scythe).outline], BLADE.thick), color: Tint.linear(blade.steel), shine: BLADE.shine, edged: true }] : []),
      { mesh: plate(outlines(ScytheShape.bladeBones(scythe)), BONES.blade), color: bone, shine: BONES.shine },
      { mesh: plate([...outlines(ScytheShape.poleBones(scythe)), ScytheShape.spike(scythe)], BONES.pole), color: bone, shine: BONES.shine },
      { mesh: plate([ScytheShape.joint(scythe)], BONES.joint), color: bone, shine: BONES.shine, edged: true },
    ];
    this.shell = [];
    const tip = ScytheShape.tip(scythe);
    this.tip = [tip[1] / unit, tip[0] / unit, 0];
  }

  static card(points, unit, half) {
    const mirrored = Shapes.moved(Shapes.card(points.map(([along, across]) => [across / unit, along / unit]), half), STOOD);
    return Array.from({ length: mirrored.length / 18 }, (_, index) => mirrored.slice(index * 18, index * 18 + 18)).flatMap((face) => [...face.slice(12), ...face.slice(6, 12), ...face.slice(0, 6)]);
  }

  hold(rise, guard, side, grip = null) {
    const { flat, raised, guard: guarded } = POSES;
    const blend = (values) => Vec.mix(Vec.mix(values[0], values[1], rise), values[2], guard);
    const held = { hand: blend([[0.7 * side, 1, -0.4], raised.hand, guarded.hand]), along: blend([flat.along, raised.along, guarded.along]), facing: blend([flat.facing, raised.facing, guarded.facing]) };
    const { hand, along, facing } = grip ? Vec.mixed(held, grip, grip.share) : held;
    this.way = Vec.unit(along);
    return { hand, frame: Frame.along(hand, along, facing) };
  }

  hands(hand, rise, guard, grip = null) {
    const { left, rest } = HERO_MODEL.hands;
    const low = Vec.add(hand, this.way, SECOND.share * -this.butt);
    const open = Vec.mix(Vec.mix(rest, left, rise), low, Math.max(guard, 0));
    const free = grip ? Vec.mix(open, grip.free, grip.share) : open;
    return [{ at: hand, radius: HANDS.radius }, { at: free, radius: HANDS.radius * Math.min(1, rise * 1.4) }];
  }
}
