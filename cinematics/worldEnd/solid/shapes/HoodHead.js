import { REAPER_DRESS } from '../../../../data/reaper/model.js';
import { Tint } from '../../Tint.js';
import { Frame } from '../gl/Frame.js';
import { Vec } from '../gl/Vec.js';
import { KatanaHead } from './KatanaHead.js';

const { hood: HOOD } = REAPER_DRESS;

export class HoodHead {
  constructor(shelf, { color, shade }) {
    const up = Vec.unit(HOOD.pole);
    const piece = (data, tone, more) => ({ mesh: shelf.mesh(data), color: Tint.linear(tone), frame: Frame.of(), ...more });
    this.still = [
      piece(KatanaHead.cap(up, (turn) => [0, HoodHead.edge(turn)], HoodHead.radius, HOOD.steps, HOOD.sides), color, { edged: true }),
      piece(KatanaHead.cap(up, (turn) => [HoodHead.edge(turn) - HOOD.rim * 2, HoodHead.edge(turn) + HOOD.rim], (share) => HOOD.radius + HOOD.fold * Math.sin(share * Math.PI), 4, HOOD.sides), shade, { edged: true }),
    ];
  }

  static edge(turn) {
    const ahead = Math.sin(turn);
    return ahead > 0 ? HOOD.side + (HOOD.front - HOOD.side) * ahead ** 0.7 : HOOD.side + (HOOD.back - HOOD.side) * -ahead;
  }

  static radius(share) {
    return HOOD.radius + HOOD.point * (1 - share) ** HOOD.sharp;
  }

  pieces() {
    return this.still;
  }
}
