import { KATANA_MODEL } from '../../../../data/katana/model.js';
import { Tint } from '../../Tint.js';
import { Frame } from '../gl/Frame.js';
import { Vec } from '../gl/Vec.js';
import { FlowingCloth } from './FlowingCloth.js';
import { KatanaHead } from './KatanaHead.js';
import { Shapes } from './Shapes.js';

const TAU = Math.PI * 2;
const { sleeve: SLEEVE, feet: FEET, scarf: SCARF, cloth: CLOTH, plate: PLATE, halo: HALO, sash: SASH } = KATANA_MODEL;
const STILL = Frame.of();

export class KatanaDress {
  constructor(shelf, hero, katana = hero.puppet.katana, sleeveShape = SLEEVE) {
    const { sleeve, foot, body, cloth, plate, halo, head } = katana;
    this.shelf = shelf;
    this.sleeveShape = sleeveShape;
    this.unit = hero.radius;
    this.head = this.makeHead(shelf, katana, hero.radius);
    this.sleeves = [1, -1].map((side) => ({ side, mesh: shelf.mesh([0, 0, 0, 0, 1, 0]), cuff: shelf.mesh([0, 0, 0, 0, 1, 0]) }));
    this.colors = { sleeve: Tint.linear(sleeve.color), cuff: Tint.linear(sleeve.cuff), foot: Tint.linear(foot.sole), strap: Tint.linear(foot.color) };
    this.neck = SCARF[head];
    this.cloths = cloth.map((strip, index) => this.hang(strip, index));
    this.still = [this.piece(KatanaDress.band(SASH), body.sash, { edged: true }), ...(cloth.length > 1 ? [this.piece(this.collar(), cloth[0].color, { edged: true })] : [])];
    this.knot = Tint.linear(body.sash);
    this.plate = plate ? { colors: [plate.light, plate.color, plate.shade].map(Tint.linear) } : null;
    this.halo = halo ? { ...halo, mesh: shelf.mesh(this.ring(halo)), glow: Tint.linear(halo.color) } : null;
  }

  makeHead(shelf, katana, radius) {
    return new KatanaHead(shelf, katana, radius);
  }

  piece(data, color, more = {}) {
    return { mesh: this.shelf.mesh(data), frame: STILL, color: Tint.linear(color), ...more };
  }

  hang({ at: [ahead, across], length, width, end, color, shade, hang, seed }, index) {
    const wide = width[0] > 16;
    const { y, radius } = this.neck;
    const from = wide ? [(across / this.unit) * 1.05, y + 0.36, CLOTH.back * 0.6] : [(across / this.unit) * 0.9, y + 0.04, Math.max(CLOTH.back, -ahead / this.unit) * radius * 1.12];
    const strip = new FlowingCloth(this.shelf, { from, length: length / this.unit, width: width.map((value) => (value / this.unit) * (wide ? 0.95 : 0.82)), end, spread: hang * (wide ? 0 : 0.28), seed: seed + index, pleated: wide });
    return { strip, color: Tint.linear(color), shade: Tint.linear(shade) };
  }

  collar() {
    const { thick, tilt, steps } = SCARF;
    const { y, radius } = this.neck;
    const loop = Array.from({ length: steps + 1 }, (_, index) => {
      const angle = (index / steps) * TAU;
      return [Math.cos(angle) * radius, y + Math.sin(angle) * tilt + Math.sin(angle * 3) * 0.03, Math.sin(angle) * radius];
    });
    return Shapes.tube(loop, loop.map((_, index) => thick * (0.86 + 0.14 * Math.sin((index / steps) * TAU * 5))), 9, [0, 1, 0]);
  }

  static band({ y, high, radius, thick, steps }) {
    const spot = (angle, up, far) => [Math.cos(angle) * far, up, Math.sin(angle) * far];
    const at = (up) => Math.sqrt(Math.max(0, 1 - (up - 1) ** 2)) * radius;
    const rows = [[y - high, at(y - high) - 0.04], [y - high, at(y - high) + thick * 0.6], [y, at(y) + thick], [y + high, at(y + high) + thick * 0.6], [y + high, at(y + high) - 0.04]];
    return Array.from({ length: steps }, (_, index) => [index, index + 1].map((step) => (step / steps) * TAU)).flatMap(([a, b]) => rows.slice(1).flatMap(([up, far], row) => Shapes.quad(spot(a, rows[row][0], rows[row][1]), spot(a, up, far), spot(b, up, far), spot(b, rows[row][0], rows[row][1]))));
  }

  ring({ radius, gaps }) {
    const { thick, steps } = HALO;
    const far = radius / this.unit;
    return gaps.flatMap(([start, size], index) => {
      const from = start + size;
      const to = index === gaps.length - 1 ? gaps[0][0] + TAU : gaps[index + 1][0];
      const count = Math.max(3, Math.round((steps * (to - from)) / TAU));
      const points = Array.from({ length: count + 1 }, (_, step) => from + ((to - from) * step) / count).map((angle) => [Math.cos(angle) * far, 0, Math.sin(angle) * far]);
      return Shapes.tube(points, points.map((_, step) => Math.max(0.002, thick * Math.sin((step / count) * Math.PI) ** 0.35)), 8, [0, 1, 0]);
    });
  }

  fold(side, hand, wind, time) {
    const { shoulder: [x, y, z], steps, sides, radii, sag, out, flat, cuff } = this.sleeveShape;
    const from = [x * side, y, z];
    const away = Vec.sub(hand, from);
    const end = Vec.add(hand, Vec.unit(away), -0.1);
    const middle = Vec.add(Vec.mix(from, end, 0.5), [side * out, -0.05, 0.05]);
    const spine = Array.from({ length: steps + 1 }, (_, index) => {
      const t = index / steps;
      return Vec.add(Vec.add(Vec.scale(from, (1 - t) ** 2), middle, 2 * t * (1 - t)), end, t * t);
    });
    const rings = spine.map((point, index) => {
      const t = index / steps;
      const along = Vec.unit(Vec.sub(spine[Math.min(steps, index + 1)], spine[Math.max(0, index - 1)]));
      const across = Vec.unit(Vec.cross(along, [0, 1, 0]));
      const down = Vec.unit(Vec.cross(across, along));
      const wide = t < 0.5 ? radii[0] + (radii[1] - radii[0]) * t * 2 : radii[1] + (radii[2] - radii[1]) * (t * 2 - 1);
      const flutter = Math.sin(time * 5.2 + side - t * 4) * 0.05 * t * Math.min(1.4, 0.3 + wind);
      return Array.from({ length: sides }, (__, step) => {
        const angle = (step / sides) * TAU;
        const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
        const low = Math.max(0, -sin) * sag * t * t;
        const way = Vec.add(Vec.scale(across, cos * flat), down, sin);
        const spot = Vec.add(Vec.add(Vec.add(point, way, wide), [0, -low, wind * low * 0.4]), across, flutter);
        return { spot, normal: Vec.unit(way) };
      });
    });
    const corner = ({ spot, normal }) => [...spot, ...normal];
    const skin = (first, last, grow) => rings.slice(first + 1, last + 1).flatMap((ring, index) => ring.flatMap((_, step) => {
      const next = (step + 1) % sides;
      const [a, b, c, d] = [rings[first + index][step], rings[first + index][next], ring[next], ring[step]].map((entry) => corner({ ...entry, spot: Vec.add(entry.spot, entry.normal, grow) }));
      return [...a, ...c, ...b, ...a, ...d, ...c];
    }));
    return { skin: skin(0, steps, 0), cuff: skin(steps - 1, steps, cuff * 0.3) };
  }

  sleevePieces(hands, wind, time) {
    return this.sleeves.flatMap(({ side, mesh, cuff }, index) => {
      const folded = this.fold(side, hands[index].at, wind, time);
      mesh.fill(folded.skin);
      cuff.fill(folded.cuff);
      return [{ mesh, frame: STILL, color: this.colors.sleeve, edged: true }, { mesh: cuff, frame: STILL, color: this.colors.cuff }];
    });
  }

  footPieces(ball) {
    const { at: [x, y, z], size: [wide, high, long], strap } = FEET;
    return [1, -1].flatMap((side) => {
      const spot = [x * side, y, z - side * 0.1];
      return [
        { mesh: ball, frame: Frame.of({ at: spot, x: [wide, 0, 0], y: [0, high, 0], z: [0, 0, long] }), color: this.colors.foot, bold: true },
        { mesh: ball, frame: Frame.of({ at: Vec.add(spot, [0, strap.high, -long * 0.25]), x: [wide * 0.86, 0, 0], y: [0, strap.size, 0], z: [0, 0, strap.size * 1.6] }), color: this.colors.strap },
      ];
    });
  }

  platePieces(ball) {
    if (!this.plate) return [];
    const { at, size: [wide, high, long], layers, drop, out, lean } = PLATE;
    return Array.from({ length: layers }, (_, index) => {
      const frame = Frame.turned({ at: Vec.add(at, [-out * index, -drop * index, 0]), roll: lean });
      return { mesh: ball, frame: Frame.join(frame, Frame.of({ x: [wide, 0, 0], y: [0, high, 0], z: [0, 0, long] })), color: this.plate.colors[index], bold: true };
    });
  }

  haloPiece(time, lit) {
    if (!this.halo || lit <= 0.02) return [];
    const { at, pitch, sway, shine } = HALO;
    const { mesh, glow, spin } = this.halo;
    const frame = Frame.turned({ at, pitch, roll: Math.sin(time * 0.9) * sway });
    return [{ mesh, frame: Frame.join(frame, Frame.turned({ at: [0, 0, 0], yaw: time * spin })), color: lit < 1 ? Tint.scale(glow, lit) : glow, shine: shine * lit }];
  }

  pieces(ball, rise, time, { hands, wind, halo }) {
    const { knot: { at, size: [x, y, z] } } = SASH;
    this.cloths.forEach(({ strip }) => strip.update(time, wind));
    return [
      ...this.still,
      { mesh: ball, frame: Frame.of({ at, x: [x, 0, 0], y: [0, y, 0], z: [0, 0, z] }), color: this.knot, bold: true },
      ...this.head.pieces(ball, time, wind),
      ...this.sleevePieces(hands, wind, time),
      ...this.footPieces(ball),
      ...this.platePieces(ball),
      ...this.haloPiece(time, halo),
      ...this.cloths.flatMap(({ strip, color, shade }) => [{ mesh: strip.top, frame: STILL, color, edged: true }, { mesh: strip.low, frame: STILL, color: shade, edged: true }]),
    ];
  }
}
