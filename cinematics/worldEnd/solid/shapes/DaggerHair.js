import { DAGGER_HEAD } from '../../../../data/dagger/model.js';
import { FlameTongue } from '../../../../entities/dagger/FlameTongue.js';
import { ShadowHair } from '../../../../entities/dagger/ShadowHair.js';
import { Tint } from '../../Tint.js';
import { Frame } from '../gl/Frame.js';
import { Turn } from '../gl/Turn.js';
import { Vec } from '../gl/Vec.js';
import { KatanaHead } from './KatanaHead.js';
import { Shapes } from './Shapes.js';

const { heart: HEART, cap: CAP, tongue: TONGUE, rows: ROWS, flow: FLOW, rise: RISE, root: ROOT, fringe: FRINGE, light: LIGHT } = DAGGER_HEAD;
const STILL = Frame.of();
const KINDS = { tongue: 1, cap: 2 };
const WIDTH = 6.2;

export class DaggerHair {
  constructor(shelf, settings, unit) {
    this.settings = settings;
    this.unit = unit;
    this.shadow = new ShadowHair(settings);
    this.share = 0;
    this.color = Tint.linear(settings.layers[0]);
    this.tongues = [];
    const ratio = (WIDTH * TONGUE.wider) / (settings.length * TONGUE.longer);
    this.flames = shelf.mesh(DaggerHair.flame(ratio));
    this.locks = shelf.mesh(DaggerHair.flame(FRINGE.width));
    this.cap = shelf.mesh(DaggerHair.cap());
    this.strands = ROWS.flatMap((row, index) => {
      const count = Math.max(2, settings.tongues - row.less);
      return Array.from({ length: count }, (_, place) => ({ ...row, across: (place / (count - 1)) * 2 - 1, own: this.shadow.strands[(place * 3 + index * 2) % this.shadow.strands.length] }));
    });
    this.placeFringe();
    this.fill(0);
  }

  static flame(ratio) {
    const { steps, sides } = TONGUE;
    const shares = Array.from({ length: steps + 1 }, (_, index) => index / steps);
    return Shapes.tube([[0, -0.001, 0], ...shares.map((share) => [0, share, 0])], [0.001, ...shares.map((share) => Math.max(0.002, FlameTongue.half(share, ratio)))], sides, [0, 0, 1]);
  }

  static cap() {
    const { pole, radius, steps, sides, front, side, back, deep, locks } = CAP;
    const edge = (turn) => {
      const ahead = Math.sin(turn);
      const line = ahead > 0 ? side + (front - side) * ahead ** 0.8 : side + (back - side) * -ahead;
      return line + deep * (Math.abs(((turn / Math.PI) * locks) % 2 - 1) - 0.5) * (0.4 + 0.6 * Math.max(0, ahead));
    };
    return KatanaHead.cap(Vec.unit(pole), (turn) => [0, edge(turn)], (share) => radius - 0.07 * share ** 4, steps, sides);
  }

  fill(share) {
    this.share = share;
    const layers = this.shadow.layers(share);
    const colors = [0, 1, 2, 3].map((index) => Tint.linear(layers[Math.min(index, layers.length - 1)]));
    this.colors = { each: 3, all: new Float32Array(colors.flat()) };
  }

  placeFringe() {
    const { count, at, spread, length, down } = FRINGE;
    this.locks.place(new Float32Array(Array.from({ length: count }, (_, index) => index - (count - 1) / 2).flatMap((place) => {
      const turn = place * spread;
      const out = [Math.sin(turn) * Math.cos(at), Math.sin(at), -Math.cos(turn) * Math.cos(at)];
      const way = Vec.unit([out[0] * 0.9 + place * 0.06, down, out[2]]);
      return [...Vec.add([0, 1, 0], out, 1.02), length * (1 - Math.abs(place) * 0.09 + (place === 1 ? 0.2 : 0)), ...Turn.toward(way)];
    })));
  }

  strand({ across, high, share, spread, own }, time, blown) {
    const turn = across * spread;
    const out = [Math.sin(turn) * Math.cos(high), Math.sin(high), Math.cos(turn) * Math.cos(high)];
    const flow = Vec.unit(Vec.mix(FLOW.calm, FLOW.blown, blown));
    const way = Vec.unit(Vec.mix(out, flow, FLOW.lean[0] + (FLOW.lean[1] - FLOW.lean[0]) * blown));
    const rise = (RISE.least + RISE.grown * this.share) * (1 + RISE.rush * blown) * (1 + 0.1 * Math.sin(time * own.beat + own.late));
    return { at: Vec.add(HEART, out, ROOT), way, size: ((this.settings.length * TONGUE.longer) / this.unit) * share * (1 - 0.3 * Math.abs(across)) * own.size * rise };
  }

  piece(mesh, kind, flow) {
    return { mesh, frame: STILL, color: this.color, flow, flame: { kind: KINDS[kind], colors: this.colors, light: LIGHT }, edged: true };
  }

  pieces(time, wind) {
    const blown = 1 - Math.exp(-wind * 1.25);
    this.tongues = this.strands.map((strand) => this.strand(strand, time, blown));
    this.flames.place(new Float32Array(this.tongues.flatMap(({ at, way, size }) => [...at, size, ...Turn.toward(way)])));
    const [up, back] = TONGUE.bend;
    return [
      this.piece(this.cap, 'cap', [0, 0, 0, 0]),
      this.piece(this.flames, 'tongue', [time, TONGUE.wave, up * (1 - blown), back * (0.4 + blown)]),
      this.piece(this.locks, 'tongue', [time, FRINGE.wave, 0, 0]),
    ];
  }
}
