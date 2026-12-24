import { HERO_MODEL } from '../../../../data/worldEnd/heroModel.js';
import { Tint } from '../../Tint.js';
import { Frame } from '../gl/Frame.js';
import { Vec } from '../gl/Vec.js';
import { PartShape } from './PartShape.js';
import { Shapes } from './Shapes.js';

const DEGREES = Math.PI / 180;

export class BowModel {
  constructor(shelf, hero) {
    const { radius, color, stringColor, restArcDegrees, core, tips = [], grip = [] } = hero.puppet.bow.settings;
    const { steps, thickness, string, core: thin } = HERO_MODEL.bow;
    this.unit = hero.radius;
    this.reach = radius / hero.radius;
    this.half = (restArcDegrees * DEGREES) / 2;
    this.hand = Tint.linear(hero.color);
    const shares = Array.from({ length: steps + 1 }, (_, index) => index / steps);
    const limb = (scale, bulge = 0, extra = 0) => Shapes.tube(shares.map((share) => this.spot(share * 2 - 1, bulge)), shares.map((share) => scale * (0.45 + 0.75 * Math.sin(share * Math.PI)) + extra));
    const decor = [...tips.flatMap((part) => [-1, 1].map((side) => [part, side, HERO_MODEL.bow.tip])), ...grip.map((part) => [part, 0, HERO_MODEL.bow.grip])];
    this.parts = [
      { mesh: shelf.mesh(limb(thickness)), color: Tint.linear(color) },
      { mesh: shelf.mesh(Shapes.tube([this.spot(-1), this.spot(1)], string)), color: Tint.linear(stringColor), shine: 0.4, string: true },
      ...decor.map(([part, side, scale]) => ({ mesh: shelf.mesh(this.decorate(part, side, scale)), color: Tint.linear(part.fill ?? part.stroke), shine: 0.12 })),
    ];
    if (core) this.parts.push({ mesh: shelf.mesh(limb(thin, thickness * 0.8)), color: Tint.linear(core.color), shine: 0.9 });
    this.shell = [shelf.mesh(limb(thickness, 0, HERO_MODEL.outline.thin))];
  }

  spot(side, bulge = 0) {
    const angle = side * this.half;
    return [0, Math.sin(angle) * (this.reach + bulge), -Math.cos(angle) * (this.reach + bulge)];
  }

  decorate(part, side, scale) {
    const angle = side * this.half;
    const turn = side || 1;
    const x = [0, Math.cos(angle) * turn, Math.sin(angle) * turn];
    const z = [0, -Math.sin(angle), Math.cos(angle)];
    const { unit } = this;
    return Shapes.moved(PartShape.build(part, { unit, thick: HERO_MODEL.bow.card }), Frame.of({ at: this.spot(side), x, y: Vec.cross(z, x), z, scale }));
  }

  hold(rise, guard, side, grip = null) {
    const { flat, raised, guard: guarded, grow } = HERO_MODEL.bow;
    const blend = (values) => Vec.mix(Vec.mix(values[0], values[1], rise), values[2], guard);
    const scale = 1 + (grow - 1) * rise;
    const held = { hand: blend([[0, 1, -this.reach], raised.hand, guarded.hand]), along: blend([flat.along, raised.along, guarded.along]), facing: blend([flat.facing, raised.facing, guarded.facing]) };
    const { hand, along, facing: back } = grip ? Vec.mixed(held, grip, grip.share) : held;
    const facing = Vec.unit(back);
    const frame = Frame.along(Vec.add(hand, facing, this.reach * scale), along, facing);
    for (let index = 0; index < 12; index++) if (index % 4 !== 3) frame[index] *= scale;
    return { hand, frame };
  }

  hands(hand, rise, guard, grip = null) {
    const { right, radius, draw } = HERO_MODEL.hands;
    return [{ at: Vec.add(hand, [0, 0, 0.12]), radius: radius * rise }, { at: grip ? Vec.mix(Vec.mix(right, draw, guard), grip.free, grip.share) : Vec.mix(right, draw, guard), radius: radius * rise }];
  }
}
