import { DAGGER_GRIPS } from '../../../data/dagger/solid.js';
import { Track } from '../../worldEnd/Track.js';
import { Vec } from '../../worldEnd/solid/gl/Vec.js';

const STRIKES = ['rush', 'left', 'right', 'behind'];

export class DaggerGrips {
  static name(id, index = 0) {
    return DAGGER_GRIPS[id] ? id : STRIKES[index % STRIKES.length];
  }

  static of(id, index = 0) {
    return DAGGER_GRIPS[DaggerGrips.name(id, index)];
  }

  static mix(from, to, share) {
    if (share <= 0) return from;
    if (share >= 1) return to;
    return { ...Vec.mixed({ hand: from.hand, along: from.along, facing: from.facing, chain: from.chain }, to, share), left: Vec.mixed(from.left, to.left, share) };
  }

  static at(keys, time) {
    const index = keys.findLastIndex(([start]) => time >= start);
    if (index < 0) return DaggerGrips.of(keys[0][1]);
    const [start, name, kind] = keys[index];
    const next = keys[index + 1];
    if (!next) return DaggerGrips.of(name);
    return DaggerGrips.mix(DaggerGrips.of(name), DaggerGrips.of(next[1]), Track.ease(kind, (time - start) / (next[0] - start)));
  }
}
