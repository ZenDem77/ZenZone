export class Vec {
  static add(a, b, scale = 1) {
    return [a[0] + b[0] * scale, a[1] + b[1] * scale, a[2] + b[2] * scale];
  }

  static sub(a, b) {
    return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  }

  static scale(a, amount) {
    return [a[0] * amount, a[1] * amount, a[2] * amount];
  }

  static dot(a, b) {
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  }

  static cross(a, b) {
    return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  }

  static length(a) {
    return Math.hypot(a[0], a[1], a[2]);
  }

  static unit(a) {
    const length = Vec.length(a) || 1;
    return [a[0] / length, a[1] / length, a[2] / length];
  }

  static mix(a, b, share) {
    return [a[0] + (b[0] - a[0]) * share, a[1] + (b[1] - a[1]) * share, a[2] + (b[2] - a[2]) * share];
  }

  static mixed(a, b, share) {
    return Object.fromEntries(Object.keys(a).map((name) => [name, Vec.mix(a[name], b[name], share)]));
  }

  static turn(vector, axis, angle) {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const side = Vec.cross(axis, vector);
    const along = Vec.dot(axis, vector) * (1 - cos);
    return [0, 1, 2].map((index) => vector[index] * cos + side[index] * sin + axis[index] * along);
  }
}
