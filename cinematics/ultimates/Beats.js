import { CONFIG } from '../../data/config.js';
import { ImpactFrames } from './ImpactFrames.js';

export class Beats {
  static common() {
    const { freeze, closeUp, slashes, release } = CONFIG.ultimate.timing;
    const ink = freeze + closeUp;
    const strikes = ink + ImpactFrames.duration;
    const land = strikes + slashes;
    return { closeUp: freeze, ink, strikes, land, end: land + release };
  }
}
