import { HERO_MODEL } from '../../../../data/worldEnd/heroModel.js';
import { Tint } from '../../Tint.js';
import { Frame } from '../gl/Frame.js';
import { PartShape } from './PartShape.js';
import { Shapes } from './Shapes.js';

const STILL = Frame.of();
const TAU = Math.PI * 2;

export class HeroGear {
  constructor(shelf, { under = [], over = [] }, unit) {
    const parts = [...under, ...over.filter(({ stance }) => stance)].filter(({ edge }) => !edge);
    this.shelf = shelf;
    this.unit = unit;
    this.pads = parts.filter(({ shape }) => shape === 'circle').map((part) => ({ ...part, color: Tint.linear(part.fill) }));
    this.items = parts.filter(({ shape }) => shape !== 'circle').flatMap((part) => this.build(part));
  }

  build(part) {
    const { shape, stance = 'wing', at = [0, 0], mirror, fill, stroke } = part;
    const sides = mirror ? [1, -1] : [1];
    const look = { color: Tint.linear(fill ?? stroke), outlined: shape !== 'line' || stance === 'quiver' };
    if (shape === 'rays') return [{ ...look, mesh: this.shelf.mesh(this.collar(part)) }];
    if (HERO_MODEL.grown[stance]) return sides.map((side) => ({ ...look, mesh: this.shelf.mesh(this.grown(part, side)) }));
    const [across, back] = PartShape.flat(at);
    const { thick, shine = 0.05 } = HERO_MODEL.stances[stance];
    return sides.map((side) => ({ ...look, shine, stance, side, root: [across * side, back], mesh: this.shelf.mesh(PartShape.build(part, { unit: this.unit, thick, side })) }));
  }

  collar(part) {
    const { thick, [part.stance ?? 'rows']: rows } = HERO_MODEL.collar;
    return rows.flatMap(({ y, rise, turn, size }) => {
      const angle = (turn / part.count) * TAU;
      const place = ([x, z]) => [(x * Math.cos(angle) - z * Math.sin(angle)) * size, (x * Math.sin(angle) + z * Math.cos(angle)) * size];
      return Shapes.star(part).flatMap((ray) => Shapes.spike(ray.map((point) => place(PartShape.flat(point))), y, rise, thick));
    });
  }

  grown({ stance, size }, side) {
    const { path, radii, steps } = HERO_MODEL.grown[stance];
    const points = path.map(([from, more]) => from.map((value, axis) => (value + more[axis] * size) * (axis ? 1 : side)));
    const spots = Shapes.bend(points, steps);
    const wide = Shapes.bend(radii.map((radius) => [radius]), steps).map(([radius]) => Math.max(0.001, radius));
    return Shapes.tube(spots, wide, 9, HERO_MODEL.grown[stance].up);
  }

  hinge({ stance, side, root }, rise, time) {
    const { y, z = 0, pitch = 0, yaw = 0, roll = 0, grow = 1, wide = 1, stretch = 1, flap = 0, rate = 0 } = HERO_MODEL.stances[stance];
    const turned = Frame.turned({ at: [root[0], y, root[1] + z * rise], pitch: pitch * rise, yaw: side * yaw * rise, roll: side * (roll * rise + Math.sin(time * rate) * flap), scale: 1 + (grow - 1) * rise });
    return Frame.join(turned, Frame.of({ x: [1 + (wide - 1) * rise, 0, 0], z: [0, 0, 1 + (stretch - 1) * rise] }));
  }

  padPieces(ball) {
    const { y: high, thick, gem, lift } = HERO_MODEL.pad;
    return this.pads.flatMap(({ x, y, r, color, stance }) => [-1, 1].map((side) => {
      const small = r < gem;
      const at = [y * side, HERO_MODEL.stances[stance]?.y ?? (small ? high + lift : high), -x];
      return { mesh: ball, frame: Frame.of({ at, x: [r, 0, 0], y: [0, r * thick, 0], z: [0, 0, r] }), color, bold: !small, shine: small ? 0.25 : 0 };
    }));
  }

  pieces(ball, rise, time) {
    return [...this.padPieces(ball), ...this.items.map(({ mesh, color, shine = 0, outlined, ...item }) => ({ mesh, color, shine, edged: outlined, frame: item.stance ? this.hinge(item, rise, time) : STILL }))];
  }
}
