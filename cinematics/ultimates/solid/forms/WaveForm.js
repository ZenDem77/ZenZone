import { SeededRandom } from '../../../../render/SeededRandom.js';
import { CAST_FRAGMENT } from '../../../morning/solid/shaders/casts.js';
import { WAVE_FRAGMENT, WAVE_VERTEX } from '../shaders/forms.js';

export class WaveForm {
  static sources = { form: [WAVE_VERTEX, WAVE_FRAGMENT], castForm: [WAVE_VERTEX, CAST_FRAGMENT] };

  constructor(shelf, settings) {
    this.mesh = shelf.mesh(WaveForm.weave(settings), { parts: [2, 2], places: null });
  }

  static weave({ seed, across, along, fine }) {
    const random = new SeededRandom(seed);
    const corner = Array.from({ length: along + 1 }, (_, row) => Array.from({ length: across + 1 }, (__, column) => {
      const loose = (index, last) => (index > 0 && index < last ? random.range(-0.34, 0.34) : 0);
      return [((column + loose(column, across)) / across) * 2 - 1, (row + loose(row, along)) / along];
    }));
    const data = [];
    const blend = (a, b, share) => a.map((value, axis) => value + (b[axis] - value) * share);
    for (let row = 0; row < along; row++) for (let column = 0; column < across; column++) {
      const [a, b, c, d] = [corner[row][column], corner[row][column + 1], corner[row + 1][column + 1], corner[row + 1][column]];
      const at = (x, y) => blend(blend(a, b, x / fine), blend(d, c, x / fine), y / fine);
      const heart = blend(blend(a, c, 0.5), blend(b, d, 0.5), 0.5);
      for (let y = 0; y < fine; y++) for (let x = 0; x < fine; x++) {
        const [p, q, r, s] = [at(x, y), at(x + 1, y), at(x + 1, y + 1), at(x, y + 1)];
        [p, q, r, p, r, s].forEach((spot) => data.push(...spot, ...heart));
      }
    }
    return new Float32Array(data);
  }
}
