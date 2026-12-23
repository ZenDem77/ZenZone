import { Comfort } from '../../systems/Comfort.js';

export class Jolt {
  static at(time, rate, seed, amount) {
    return (Math.sin(time * rate + seed) + 0.6 * Math.sin(time * rate * 1.7 + seed * 2)) * amount * Comfort.shake;
  }
}
