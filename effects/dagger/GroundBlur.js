import { DAGGER_WIRE_ART } from '../../data/dagger/wire.js';

const { long: LONG, share: SHARE, passes: PASSES, opacity: OPACITY } = DAGGER_WIRE_ART.speed.blur;

export class GroundBlur {
  static sheetFor(width, height) {
    GroundBlur.sheet ??= document.createElement('canvas');
    const { sheet } = GroundBlur;
    if (sheet.width !== width || sheet.height !== height) Object.assign(sheet, { width, height });
    return sheet;
  }

  static render(ctx, camera, angle, strength) {
    const { canvas } = ctx;
    const sheet = GroundBlur.sheetFor(Math.max(1, Math.round(canvas.width * SHARE)), Math.max(1, Math.round(canvas.height * SHARE)));
    const paint = sheet.getContext('2d');
    const length = LONG * strength * camera.zoom * (sheet.width / camera.viewWidth);
    paint.globalAlpha = 1;
    paint.drawImage(canvas, 0, 0, sheet.width, sheet.height);
    paint.globalAlpha = 0.5;
    for (let pass = 1; pass <= PASSES; pass++) {
      const far = (length / 2 ** pass) * (pass % 2 ? 1 : -1);
      paint.drawImage(sheet, Math.cos(angle) * far, Math.sin(angle) * far);
    }
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = Math.min(1, strength * OPACITY);
    ctx.drawImage(sheet, 0, 0, canvas.width, canvas.height);
    ctx.restore();
  }
}
