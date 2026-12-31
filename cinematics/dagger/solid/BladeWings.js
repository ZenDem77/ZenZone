import { DAGGER_SOLID } from '../../../data/dagger/solid.js';
import { Frame } from '../../worldEnd/solid/gl/Frame.js';
import { Vec } from '../../worldEnd/solid/gl/Vec.js';

const { wings: LOOK } = DAGGER_SOLID;

export class BladeWings {
  static curve(side, order, open, time) {
    const { long, out, up } = LOOK.chains[order];
    const [x, y, z] = LOOK.from;
    const breathe = Math.sin(time * 1.8 + order * 1.3 + side) * LOOK.breathe;
    const from = [x * side, y + (1 - order) * 0.26, z];
    const way = Vec.unit([out * side * (0.35 + 0.65 * open), up + breathe, LOOK.back]);
    const reach = long * open;
    return (share) => {
      const bent = share * share * LOOK.bend * open;
      return [from[0] + way[0] * reach * share, from[1] + way[1] * reach * share - bent * 0.45 * (order === 0 ? 1 : 0.6), from[2] + way[2] * reach * share - bent * 0.9];
    };
  }

  static each(model, open, time, draw) {
    if (open <= 0.03) return;
    [1, -1].forEach((side) => LOOK.chains.forEach(({ links }, order) => {
      const curve = BladeWings.curve(side, order, open, time);
      const pointAt = (share) => Frame.carry(model, curve(share));
      const [before, tip] = [pointAt(0.94), pointAt(1)];
      draw({ pointAt, count: Math.max(2, Math.round(links * open)), size: LOOK.size, blade: Frame.along(tip, Vec.sub(tip, before), [0, 0.35, 1]) });
    }));
  }

  static blades(frames, dagger, scale) {
    const size = LOOK.blade * scale;
    return frames.flatMap((frame) => dagger.slice(0, 2).map(({ mesh, color, shine }) => ({ mesh, frame: Frame.join(frame, Frame.of({ scale: size })), color, shine: shine * 1.6 })));
  }
}
