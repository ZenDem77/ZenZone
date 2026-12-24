import { LAND } from '../../../data/morning/land.js';
import { MORNING } from '../../../data/morning/script.js';
import { SOLID_MORNING } from '../../../data/morning/solid.js';
import { Highlands } from '../Highlands.js';
import { Track } from '../../worldEnd/Track.js';

const TAU = Math.PI * 2;
const SIDES = [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]];
const { rings, turns, near, far, center, horizon, parts } = SOLID_MORNING.land;

export class LandMesh {
  constructor() {
    this.spots = [];
  }

  shapePart(part) {
    const share = Math.ceil((rings + 1) / parts);
    this.shape(part * share, Math.min(rings + 1, (part + 1) * share));
  }

  static reach(ring) {
    return ring === 0 ? 0 : near * (far / near) ** ((ring - 1) / (rings - 1));
  }

  shape(from, to) {
    for (let ring = from; ring < to; ring++) {
      const reach = LandMesh.reach(ring);
      this.spots.push(Array.from({ length: turns }, (_, turn) => {
        const angle = ((turn + (ring % 2) * 0.5) / turns) * TAU;
        return LandMesh.spot(Math.cos(angle) * reach, center + Math.sin(angle) * reach, Math.max(0.4, reach * 0.02));
      }));
    }
  }

  get data() {
    const { spots } = this;
    const data = new Float32Array(rings * turns * SIDES.length * 9);
    let at = 0;
    for (let ring = 0; ring < rings; ring++) {
      for (let turn = 0; turn < turns; turn++) {
        for (const [out, along] of SIDES) {
          data.set(spots[ring + out][(turn + along) % turns], at);
          at += 9;
        }
      }
    }
    return data;
  }

  static spot(x, z, gap) {
    const here = Highlands.height(x, z);
    const across = (Highlands.height(x + gap, z) - Highlands.height(x - gap, z)) / (2 * gap);
    const along = (Highlands.height(x, z + gap) - Highlands.height(x, z - gap)) / (2 * gap);
    const long = Math.hypot(across, 1, along);
    const high = Track.smooth(here, LAND.peaks.high * 0.16, LAND.peaks.high * 0.3);
    return [x, here, z, -across / long, 1 / long, -along / long, Math.max(Track.smooth(z, -20, 10), high), LandMesh.horizon(x, z, here), Highlands.water(x, z)];
  }

  static horizon(x, z, here) {
    const [sunX, sunZ] = MORNING.sun.toward;
    if (Math.hypot(x, z) < horizon.from || z > 0) return -1;
    let steepest = -1;
    for (let step = 0; step < horizon.steps; step++) {
      const away = horizon.first * horizon.grow ** step;
      steepest = Math.max(steepest, (Highlands.height(x + sunX * away, z + sunZ * away) - here) / away);
    }
    return steepest;
  }
}
