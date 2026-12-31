import { DAGGER_SOLID } from '../../../data/dagger/solid.js';
import { Tint } from '../../worldEnd/Tint.js';
import { Frame } from '../../worldEnd/solid/gl/Frame.js';
import { MeshShelf } from '../../worldEnd/solid/gl/MeshShelf.js';
import { Vec } from '../../worldEnd/solid/gl/Vec.js';
import { HeroModel } from '../../worldEnd/solid/shapes/HeroModel.js';
import { DaggerGrips } from './DaggerGrips.js';
import { PaperShelf } from './PaperShelf.js';

const { statues: LOOK } = DAGGER_SOLID;
const NONE = [0, 0, 0, 0];

export class Statues {
  constructor(gl, hero) {
    this.shelf = new MeshShelf(gl);
    const model = new HeroModel(gl, hero, { shelf: new PaperShelf(), detail: LOOK.detail });
    this.size = model.size;
    this.shapes = LOOK.strikes.map((id) => {
      model.ready({ at: [0, 0, 0], grip: { ...DaggerGrips.of(id), share: 1 }, wind: LOOK.wind });
      return { id, ...this.solid(model.pieces.filter(({ flame }) => !flame)) };
    });
    this.flames = model.pieces.filter(({ flame }) => flame).map((piece) => ({ ...piece, mesh: this.shelf.mesh(piece.mesh.points, { places: new Float32Array(piece.mesh.spots) }) }));
  }

  solid(pieces) {
    const groups = new Map();
    const box = { low: [Infinity, Infinity, Infinity], high: [-Infinity, -Infinity, -Infinity] };
    pieces.forEach(({ mesh, frame, color, shine = 0 }) => {
      const lit = Tint.scale(color, shine);
      const shown = Math.max(...lit) > LOOK.least ? lit.map((value) => Math.round(value * 10) / 10) : [0, 0, 0];
      const key = shown.join();
      if (!groups.has(key)) groups.set(key, { shine: shown, data: [] });
      Statues.press(mesh, frame, groups.get(key).data, box);
    });
    return { box, solids: [...groups.values()].map(({ shine, data }) => ({ shine, mesh: this.shelf.mesh(new Float32Array(data)) })) };
  }

  static press(mesh, frame, data, box) {
    const { points, spots } = mesh;
    const origin = Frame.carry(frame, [0, 0, 0]);
    mesh.each((point, spot) => {
      const turn = (from) => Vec.turn([points[from], points[from + 1], points[from + 2]], Vec.unit([spots[spot + 4], spots[spot + 5] + 1e-5, spots[spot + 6]]), spots[spot + 7]);
      const at = Frame.carry(frame, Vec.add([spots[spot], spots[spot + 1], spots[spot + 2]], turn(point), spots[spot + 3]));
      const out = Vec.unit(Vec.sub(Frame.carry(frame, turn(point + 3)), origin));
      data.push(...at, ...out);
      at.forEach((value, axis) => {
        box.low[axis] = Math.min(box.low[axis], value);
        box.high[axis] = Math.max(box.high[axis], value);
      });
    });
  }

  stand({ at, yaw, pitch, id, time, blown }) {
    const shape = this.shapes.find((entry) => entry.id === id) ?? this.shapes[0];
    const frame = Frame.turned({ at, yaw, pitch, pivot: [0, this.size, 0] });
    return {
      solids: shape.solids.map(({ mesh, shine }) => ({ mesh, frame, shine })),
      flames: this.flames.map((piece) => ({ ...piece, frame: Frame.join(frame, piece.frame), flow: piece.flow ? [time, piece.flow[1], piece.flow[2] * (1 - blown), piece.flow[3] + LOOK.blown * blown] : NONE })),
    };
  }

  free() {
    this.shelf.free();
  }
}
