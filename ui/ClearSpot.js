import { CONFIG } from '../data/config.js';
import { TOUCH } from '../data/touch.js';
import { TouchMode } from '../systems/TouchMode.js';
import { ScreenFit } from '../systems/ScreenFit.js';

export class ClearSpot {
  static view = null;

  static onScreen({ x, y }, view) {
    if (!view) return { x, y };
    const { viewX, viewY, viewWidth, viewHeight, zoom } = view;
    return { x: (x - viewX - viewWidth / 2) * zoom + viewWidth / 2, y: (y - viewY - viewHeight / 2) * zoom + viewHeight / 2 };
  }

  static covered(spot, area, view = ClearSpot.view) {
    const { canvas, hud } = CONFIG;
    const { x, y } = ClearSpot.onScreen(spot, view);
    const width = area.width * (view?.zoom ?? 1);
    const height = area.height * (view?.zoom ?? 1);
    if (x < width / 2 || x > canvas.width - width / 2 || y < height / 2 || y > canvas.height - height / 2) return true;
    const zones = (TouchMode.on ? TOUCH.zones : hud.zones).map(ScreenFit.zone);
    return zones.some(({ left, top, right, bottom }) => x + width / 2 > left && x - width / 2 < right && y + height / 2 > top && y - height / 2 < bottom);
  }

  static pick(spots, size, view) {
    return spots.find((spot) => !ClearSpot.covered(spot, size, view)) ?? spots[0];
  }
}
