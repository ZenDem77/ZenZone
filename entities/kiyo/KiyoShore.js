import { KIYO_BODY } from '../../data/kiyo/body.js';

const { shore, gone } = KIYO_BODY;

export class KiyoShore {
  static ease(share) {
    const t = Math.max(0, Math.min(1, share));
    return t * t * (3 - 2 * t);
  }

  static ashore(lake, { x, y }) {
    return Math.hypot(x - lake.x, y - lake.y) - lake.radiusAt(Math.atan2(y - lake.y, x - lake.x));
  }

  static inward(lake, { x, y }) {
    return Math.atan2(lake.y - y, lake.x - x);
  }

  static land(lake, mark) {
    const [from, to] = shore.near;
    return KiyoShore.ease((KiyoShore.ashore(lake, mark) - from) / (to - from));
  }

  static slide(raise) {
    return KiyoShore.ease(raise ** 0.85);
  }

  static bed(away) {
    return Math.max(gone, 1 + (Math.min(0, away + shore.flat) / shore.slope) * (1 - gone));
  }

  static root(lake, { x, y }, inward, least = 0) {
    const [cos, sin] = [Math.cos(inward), Math.sin(inward)];
    const deepest = (lake.x - x) * cos + (lake.y - y) * sin;
    let reach = least;
    for (let step = 0; step < shore.steps; step++) {
      const missing = Math.max(0, KiyoShore.ashore(lake, { x: x + cos * reach, y: y + sin * reach }) + shore.deep) * shore.push;
      reach = reach < deepest ? Math.min(deepest, reach + missing) : Math.max(deepest, shore.short, reach - missing);
    }
    return { x: x + cos * reach, y: y + sin * reach };
  }

  static wet(lake, spot, inside) {
    const away = KiyoShore.ashore(lake, spot);
    if (away <= -inside) return { x: spot.x, y: spot.y };
    return KiyoShore.toward(lake, spot, away + inside);
  }

  static toward(lake, { x, y }, step) {
    const angle = KiyoShore.inward(lake, { x, y });
    return { x: x + Math.cos(angle) * step, y: y + Math.sin(angle) * step };
  }

  static ground(station, lake, lift) {
    const away = KiyoShore.ashore(lake, station);
    if (away <= -shore.deep) return station;
    const settled = lift < 1 ? -shore.deep + (away + shore.deep) * lift : away;
    const spot = settled < away ? KiyoShore.toward(lake, station, away - settled) : station;
    return { ...station, x: spot.x, y: spot.y, z: Math.max(station.z, KiyoShore.bed(settled)), dry: settled > 0 };
  }
}
