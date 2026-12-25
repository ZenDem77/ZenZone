import { KATANA_MODEL } from '../../../../data/katana/model.js';
import { Tint } from '../../Tint.js';
import { Frame } from '../gl/Frame.js';
import { Vec } from '../gl/Vec.js';
import { FlowingCloth } from './FlowingCloth.js';
import { Shapes } from './Shapes.js';

const TAU = Math.PI * 2;
const { hat: HAT, hair: HAIR } = KATANA_MODEL;
const HEART = [0, 1, 0];

export class KatanaHead {
  constructor(shelf, { head, hat, hair }, unit) {
    this.shelf = shelf;
    this.still = [];
    this.tail = null;
    if (head === 'hat') this.wearHat(hat);
    else this.wearHair(hair, unit);
  }

  add(data, color, more = {}) {
    this.still.push({ mesh: this.shelf.mesh(data), color: Tint.linear(color), frame: Frame.of(), ...more });
  }

  static ring(radius, y, sides) {
    return Array.from({ length: sides + 1 }, (_, index) => [Math.cos((index / sides) * TAU) * radius, y, Math.sin((index / sides) * TAU) * radius]);
  }

  wearHat({ color, shade, rim }) {
    const { at, pitch, sides, rings, weave, rope, rim: brim, thick } = HAT;
    const frame = Frame.turned({ at, pitch });
    const circles = rings.map(([radius, y]) => KatanaHead.ring(radius, y, sides));
    const panels = (odd) => circles.slice(1).flatMap((circle, ring) => circle.slice(1).flatMap((_, side) => (side % 2 === odd ? Shapes.quad(circles[ring][side + 1], circle[side + 1], circle[side], circles[ring][side]) : [])));
    const inside = circles.slice(1).flatMap((circle, ring) => circle.slice(1).flatMap((_, side) => Shapes.quad(...[circles[ring][side], circle[side], circle[side + 1], circles[ring][side + 1]].map((point) => Vec.add(point, [0, -thick, 0])))));
    const spot = (radius) => {
      const outer = rings.findIndex(([far]) => far >= radius);
      const [[near, high], [far, low]] = [rings[outer - 1], rings[outer]];
      return high + ((low - high) * (radius - near)) / (far - near);
    };
    this.add(panels(0), color, { frame, edged: true });
    this.add(panels(1), shade, { frame, edged: true });
    this.add(inside, rim, { frame });
    weave.forEach((share) => {
      const radius = share * rings.at(-1)[0];
      this.add(Shapes.tube(KatanaHead.ring(radius, spot(radius) + 0.004, sides), rope, 6, [0, 1, 0]), rim, { frame });
    });
    this.add(Shapes.tube(KatanaHead.ring(rings.at(-1)[0], rings.at(-1)[1] - thick / 2, sides), brim, 8, [0, 1, 0]), shade, { frame, edged: true });
  }

  static around(pole, polar, turn) {
    const side = Vec.unit(Vec.cross(pole, [1, 0, 0]));
    const front = Vec.cross(side, pole);
    const flat = Vec.add(Vec.scale(front, Math.sin(turn)), side, Math.cos(turn));
    return Vec.add(Vec.scale(pole, Math.cos(polar)), flat, Math.sin(polar));
  }

  static cap(pole, reach, radius, steps, sides) {
    const grid = Array.from({ length: steps + 1 }, (_, step) => Array.from({ length: sides + 1 }, (__, side) => {
      const turn = (side / sides) * TAU;
      const [from, to] = reach(turn);
      const way = KatanaHead.around(pole, from + (to - from) * (step / steps), turn);
      return { at: Vec.add(HEART, way, radius(step / steps)), way };
    }));
    const corner = ({ at, way }) => [...at, ...way];
    return grid.slice(1).flatMap((line, step) => line.slice(1).flatMap((_, side) => {
      const [a, b, c, d] = [grid[step][side], grid[step][side + 1], line[side + 1], line[side]].map(corner);
      return [...a, ...b, ...c, ...a, ...c, ...d];
    }));
  }

  wearHair({ color, light, tie, pin, tail }, unit) {
    const { pole, radius, steps, sides, gloss, tie: knot, pin: jewel, tail: hang } = HAIR;
    const up = Vec.unit(pole);
    this.add(KatanaHead.cap(up, (turn) => [0, KatanaHead.hairline(turn)], (share) => (share > 0.95 ? 0.99 : radius), steps, sides), color, { edged: true });
    const shine = (turn) => gloss.at + gloss.wave * Math.sin(turn * 5);
    this.add(KatanaHead.cap(up, (turn) => [shine(turn), shine(turn) + gloss.wide * (0.35 + 0.65 * Math.abs(Math.sin(turn * 2.5)))], () => radius + gloss.high, 2, sides), light, { shine: 0.12 });
    this.ties = { ...knot, color: Tint.linear(tie) };
    this.tail = { cloth: new FlowingCloth(this.shelf, { from: hang.from, length: tail.length / unit, width: [hang.wide * 2, hang.wide * 1.7], round: 0.55, seed: tail.seed }), color: Tint.linear(color), shade: Tint.linear(tail.light) };
    const toward = Vec.unit(jewel.toward);
    if (pin) this.add(Shapes.moved(Shapes.card(KatanaHead.crescent(jewel.size), 0.04), Frame.along(Vec.add(HEART, toward, jewel.far), toward, [0.2, -0.3, 1])), pin, { shine: 0.4, edged: true });
  }

  static hairline(turn) {
    const { front, side, back, deep, locks, uneven } = HAIR.line;
    const ahead = Math.sin(turn);
    const edge = ahead > 0 ? side + (front - side) * ahead ** 0.8 : side + (back - side) * -ahead;
    const place = ((turn / TAU) * locks) % 1;
    const lock = place < 0.62 ? place / 0.62 : (1 - place) / 0.38;
    return edge + (lock - 0.4) * deep * (0.45 + 0.55 * Math.max(0, ahead)) + Math.sin(turn * 3 + 1) * uneven * 0.5;
  }

  static crescent(size, steps = 14) {
    const arc = (radius, middle, from, to) => Array.from({ length: steps + 1 }, (_, index) => {
      const angle = from + ((to - from) * index) / steps;
      return [middle + Math.cos(angle) * radius, Math.sin(angle) * radius];
    });
    return [...arc(size, 0, -1.9, 1.9), ...arc(size * 0.82, size * 0.34, 1.75, -1.75).slice(1, -1)];
  }

  pieces(ball, time, wind) {
    if (!this.tail) return this.still;
    const { cloth, color, shade } = this.tail;
    const { at, size: [x, y, z], color: tied } = this.ties;
    cloth.update(time, wind);
    return [
      ...this.still,
      { mesh: ball, frame: Frame.of({ at, x: [x, 0, 0], y: [0, y, 0], z: [0, 0, z] }), color: tied, bold: true },
      { mesh: cloth.top, frame: Frame.of(), color, edged: true },
      { mesh: cloth.low, frame: Frame.of(), color: shade, edged: true },
    ];
  }
}
