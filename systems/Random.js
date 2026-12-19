import { SeededRandom } from './SeededRandom.js';

export class Random {
  static source = new SeededRandom(1);

  static use(source) {
    Random.source = source;
  }

  static next() {
    return Random.source.next();
  }
}
