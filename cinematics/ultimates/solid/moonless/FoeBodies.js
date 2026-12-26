import { SOLID_ULTIMATE } from '../../../../data/ultimates/solid.js';
import { Track } from '../../../worldEnd/Track.js';
import { Vec } from '../../../worldEnd/solid/gl/Vec.js';
import { BodyShape } from './BodyShape.js';
import { CutBody } from './CutBody.js';
import { FallingHalf } from './FallingHalf.js';

const { most, cell, columns, margin } = SOLID_ULTIMATE.foes;
const NONE = [0, 1, 0];

export class FoeBodies {
  constructor(shelf, settings) {
    this.settings = settings;
    this.meshes = Array.from({ length: most }, () => shelf.mesh([0, 0, 0, 0, 0, 1], { parts: [3, 3], places: null }));
    this.shapes = [];
    this.count = 0;
    this.floor = () => 0;
  }

  take(sheet, count) {
    const { width, height } = sheet;
    this.picture = sheet.getContext('2d').getImageData(0, 0, width, height);
    this.shapes = [];
    this.cuts = [];
    this.count = count;
  }

  grow(many) {
    for (let step = 0; step < many && this.shapes.length < this.count; step++) {
      const index = this.shapes.length;
      const shape = new BodyShape(this.picture, { left: (index % columns) * cell, top: Math.floor(index / columns) * cell, cell }, this.settings.shape);
      this.meshes[index].fill(shape.data);
      this.shapes.push(shape);
    }
  }

  static axes(yaw, pitch) {
    const [turn, side] = [Math.cos(yaw), Math.sin(yaw)];
    const [flat, high] = [Math.cos(pitch), Math.sin(pitch)];
    return [[turn, 0, -side], [-side * high, flat, -turn * high], [side * flat, high, turn * flat]];
  }

  static lowest({ rim, thick }, axes, deep) {
    return rim.reduce((least, [x, y]) => Math.min(least, axes[0][1] * x + axes[1][1] * y - Math.abs(axes[2][1]) * thick * deep), 0);
  }

  static plane(way, axes, { steep, tilt }) {
    const [x, y] = [Vec.dot(way, axes[0]), Vec.dot(way, axes[1])];
    const angle = Math.max(-steep, Math.min(steep, Math.atan(y / (Math.abs(x) < 1e-3 ? 1e-3 : x))));
    return Vec.unit([-Math.sin(angle), Math.cos(angle), tilt]);
  }

  stand({ index, spot, size, yaw, top, way, age, fallen, lean = 0, late = 0 }) {
    const shape = this.shapes[index];
    const share = Track.smooth(top, 0.3, 1);
    const scale = size * margin;
    const deep = 1 - share;
    const axes = FoeBodies.axes(yaw * deep, share * (Math.PI / 2) + lean * deep);
    const at = [spot[0], -FoeBodies.lowest(shape, axes, deep) * scale * deep + 0.12 * share, spot[2]];
    const plane = way ? FoeBodies.plane(way, axes, this.settings.cut) : NONE;
    const whole = { side: 0, axes, frame: CutBody.frame(axes, at, scale) };
    const body = { index, at, scale, axes, deep, plane, pieces: [whole] };
    if (!way || age <= 0 || (!fallen && age >= this.settings.closing.life)) return body;
    if (fallen) return { ...body, pieces: this.fallen(index, { shape, axes, at, scale, plane, late }).poses(age) };
    return { ...body, pieces: this.parted(body, age) };
  }

  fallen(index, { shape: { rim, thick }, ...body }) {
    this.cuts[index] ??= new CutBody({ rim, thick, ...body, floor: this.floor }, this.settings.fall);
    return this.cuts[index];
  }

  parted({ axes, at, scale, plane }, age) {
    const { gap, life } = this.settings.closing;
    const open = gap * scale * Track.ease('out', Math.min(1, age / 0.05)) * (1 - Track.smooth(age, 0.05, life));
    const over = FallingHalf.carry(axes, plane);
    return [1, -1].map((side) => ({ side, axes, frame: CutBody.frame(axes, Vec.add(at, over, side * open), scale) }));
  }

  get hits() {
    return this.cuts.flatMap((cut) => cut?.hits ?? []);
  }

  draw(program, { index, plane, scale, deep, pieces }, eye) {
    pieces.forEach(({ side, axes, frame }) => {
      const away = Vec.scale(Vec.sub(eye, [frame[12], frame[13], frame[14]]), 1 / scale);
      program.set({ uModel: frame, uDeep: deep, uThick: this.settings.shape.thick, uHalf: [...plane, side], uOwnEye: axes.map((axis) => Vec.dot(axis, away)) });
      this.meshes[index].draw();
    });
  }
}
