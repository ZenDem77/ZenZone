export class Mirror {
  static flip(settings, { lift, share }) {
    const flip = ([x, y, z]) => [x, -y, z];
    const matrix = Float32Array.from(settings.uMatrix, (value, index) => (index >= 4 && index < 8 ? -value : value));
    [0, 1, 2, 3].forEach((column) => { matrix[column * 4 + 2] = (column === 1 ? lift : 0) - matrix[column * 4 + 3]; });
    return { ...settings, uMatrix: matrix, uEye: flip(settings.uEye), uRight: flip(settings.uRight), uUp: flip(settings.uUp), uForward: flip(settings.uForward), uPixel: settings.uPixel / share };
  }
}
