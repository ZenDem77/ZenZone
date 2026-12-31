import { DAGGER_MODEL } from '../../../../data/dagger/model.js';
import { Tint } from '../../Tint.js';
import { Frame } from '../gl/Frame.js';
import { Vec } from '../gl/Vec.js';
import { LinkChain } from './LinkChain.js';
import { ScytheModel } from './ScytheModel.js';
import { Shapes } from './Shapes.js';

const { blade: BLADE, guard: GUARD, grip: GRIP, pommel: POMMEL, hands: HANDS, poses: POSES, facing: FACING, chain: CHAIN } = DAGGER_MODEL;
const SIDES = ['right', 'left'];
const STEPS = 6;

export class DaggerModel {
  constructor(shelf, hero) {
    const { blade, cuff, chain, hand } = hero.puppet.dagger;
    this.shelf = shelf;
    this.unit = hero.radius;
    this.hand = Tint.linear(hand);
    this.length = (blade.length * BLADE.longer) / hero.radius;
    const part = (data, color, more = {}) => ({ mesh: shelf.mesh(data), color: Tint.linear(color), ...more });
    const rod = ([from, to], radius) => Shapes.rod([from, to].map((spot) => Vec.scale(spot, 1 / this.unit)), radius, [0, 0, 1]);
    this.dagger = [
      part(this.plate(DaggerModel.outline(blade.length * BLADE.longer), BLADE.edge), blade.edge, { shine: BLADE.shine.edge, edged: true }),
      { ...part(this.plate(DaggerModel.outline(blade.length * BLADE.longer, 1.5), BLADE.steel), blade.steel, { shine: BLADE.shine.steel }), color: Tint.scale(Tint.linear(blade.steel), BLADE.dim) },
      part(rod([[0, GRIP.from, 0], [0, GRIP.to, 0]], GRIP.radius), blade.grip, { edged: true }),
      part(rod([[-GUARD.half, GUARD.at, 0], [GUARD.half, GUARD.at - 1.2, 0]], GUARD.radius), cuff, { edged: true }),
    ];
    this.chain = new LinkChain(shelf, chain.color);
    this.shell = [];
    this.blades = SIDES.map(() => null);
    this.ends = SIDES.map(() => [0, 0, 0]);
    this.tip = [0, this.length, 0];
  }

  get links() {
    return this.chain.links;
  }

  static bend([ax, ay], [bx, by], [cx, cy]) {
    return Array.from({ length: STEPS }, (_, index) => {
      const share = (index + 1) / STEPS;
      const back = 1 - share;
      return [back * back * ax + 2 * back * share * bx + share * share * cx, back * back * ay + 2 * back * share * by + share * share * cy];
    });
  }

  static outline(length, inset = 0) {
    const back = [6 + inset * 0.6, -3.6 + inset];
    const tip = [length - inset * 3, 1.2 - inset * 0.1];
    const belly = [length * 0.34, 3.1 - inset];
    return [back, ...DaggerModel.bend(back, [length * 0.55, -6.2 + inset], tip), ...DaggerModel.bend(tip, [length * 0.6, 3.4 - inset], belly), [length * 0.3, 5.4 - inset * 1.4], [6 + inset * 0.6, 3.4 - inset]];
  }

  plate(points, half) {
    return ScytheModel.card(points, this.unit, half);
  }

  static pose(side, rise, guard, grip) {
    const { flat, raised, guard: guarded } = POSES;
    const blend = (low, high, held) => Vec.mix(Vec.mix(low, high, rise), held, guard);
    const own = { hand: blend(flat[side].hand, raised[side].hand, guarded[side].hand), along: blend(flat[side].along, raised[side].along, guarded[side].along), facing: DaggerModel.turned(side, blend(FACING.flat, FACING.raised, FACING.guard)) };
    const asked = side === 'right' ? grip : grip?.left;
    if (!asked?.hand) return own;
    return { hand: Vec.mix(own.hand, asked.hand, grip.share ?? 1), along: Vec.mix(own.along, asked.along, grip.share ?? 1), facing: Vec.mix(own.facing, asked.facing ?? own.facing, grip.share ?? 1) };
  }

  static turned(side, [x, y, z]) {
    return side === 'right' ? [x, y, z] : [-x, y, z];
  }

  hold(rise, guard, side, grip = null, { time = 0 } = {}) {
    this.poses = SIDES.map((name) => DaggerModel.pose(name, rise, guard, grip));
    this.blades = this.poses.map(({ hand, along, facing }) => Frame.along(hand, along, facing));
    this.ends = this.poses.map(({ hand, along }) => Vec.add(hand, Vec.unit(along), POMMEL / this.unit));
    const { flat, raised, guard: guarded } = POSES;
    const loose = Vec.mix(Vec.mix(flat.chain, raised.chain, rise), guarded.chain, guard);
    const middle = Vec.add(grip?.chain ? Vec.mix(loose, grip.chain, grip.share ?? 1) : loose, [Math.sin(time * 1.7), Math.cos(time * 1.3) * 0.5, 0], CHAIN.sway * rise);
    this.chain.hang(grip?.path ?? LinkChain.curve(this.ends[0], middle, this.ends[1]));
    return { hand: this.poses[0].hand, frame: this.blades[0] };
  }

  get parts() {
    return [...this.blades.flatMap((frame) => this.dagger.map((part) => ({ ...part, frame }))), this.chain.piece()];
  }

  hands() {
    return this.poses.map(({ hand }) => ({ at: hand, radius: HANDS.radius }));
  }
}
