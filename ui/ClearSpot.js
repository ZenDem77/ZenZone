import { CONFIG } from '../data/config.js';
import { TOUCH } from '../data/touch.js';
import { TouchMode } from '../systems/TouchMode.js';
import { ScreenFit } from '../systems/ScreenFit.js';

export class ClearSpot {
  static covered(spot, { width, height }, view = { viewX: 0, viewY: 0 }) {
    const { canvas, hud } = CONFIG;
    const x = spot.x - view.viewX;
    const y = spot.y - view.viewY;
    if (x < width / 2 || x > canvas.width - width / 2 || y < height / 2 || y > canvas.height - height / 2) return true;
    const zones = (TouchMode.on ? TOUCH.zones : hud.zones).map(ScreenFit.zone);
    return zones.some(({ left, top, right, bottom }) => x + width / 2 > left && x - width / 2 < right && y + height / 2 > top && y - height / 2 < bottom);
  }

  static pick(spots, size, view) {
    return spots.find((spot) => !ClearSpot.covered(spot, size, view)) ?? spots[0];
  }
}
