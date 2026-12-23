import { Vec } from './Vec.js';

export class Frame {
  static of({ at = [0, 0, 0], x = [1, 0, 0], y = [0, 1, 0], z = [0, 0, 1], scale = 1 } = {}) {
    return new Float32Array([...Vec.scale(x, scale), 0, ...Vec.scale(y, scale), 0, ...Vec.scale(z, scale), 0, ...at, 1]);
  }

  static turned({ at, yaw = 0, pitch = 0, roll = 0, scale = 1, pivot = [0, 0, 0] }) {
    const turn = (vector) => Vec.turn(Vec.turn(Vec.turn(vector, [0, 0, 1], roll), [1, 0, 0], pitch), [0, 1, 0], yaw);
    const [x, y, z] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map(turn);
    const move = Vec.add(Vec.add(at, pivot), turn(Vec.scale(pivot, -scale)));
    return Frame.of({ at: move, x, y, z, scale });
  }

  static along(at, direction, facing) {
    const y = Vec.unit(direction);
    const x = Vec.unit(Vec.cross(y, facing));
    return Frame.of({ at, x, y, z: Vec.cross(x, y) });
  }

  static join(a, b) {
    const matrix = new Float32Array(16);
    for (let column = 0; column < 4; column++) for (let row = 0; row < 4; row++) for (let step = 0; step < 4; step++) matrix[column * 4 + row] += b[column * 4 + step] * a[step * 4 + row];
    return matrix;
  }

  static carry(matrix, [x, y, z]) {
    return [0, 1, 2].map((row) => matrix[row] * x + matrix[4 + row] * y + matrix[8 + row] * z + matrix[12 + row]);
  }
}
