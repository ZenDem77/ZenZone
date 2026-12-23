import { SeededRandom } from '../../render/SeededRandom.js';

const SIZE = 256;

export class Noise {
  constructor(seed) {
    const random = new SeededRandom(seed);
    this.values = Float32Array.from({ length: SIZE * SIZE }, () => random.next());
  }

  at(x, y) {
    const column = Math.floor(x);
    const row = Math.floor(y);
    const u = x - column;
    const v = y - row;
    const a = u * u * (3 - 2 * u);
    const b = v * v * (3 - 2 * v);
    const { values } = this;
    const left = column & 255;
    const right = (column + 1) & 255;
    const top = (row & 255) * SIZE;
    const bottom = ((row + 1) & 255) * SIZE;
    const upper = values[top + left] + (values[top + right] - values[top + left]) * a;
    const lower = values[bottom + left] + (values[bottom + right] - values[bottom + left]) * a;
    return upper + (lower - upper) * b;
  }

  layered(x, y, octaves) {
    let sum = 0;
    let share = 0.5;
    let total = 0;
    for (let octave = 0; octave < octaves; octave++) {
      sum += this.at(x, y) * share;
      total += share;
      share *= 0.5;
      x = x * 2.03 + 17.7;
      y = y * 2.03 + 9.1;
    }
    return sum / total;
  }
}
