import { CONFIG } from '../data/config.js';

export class SceneCamera {
  static center({ viewX, viewY, viewWidth, viewHeight }) {
    return { x: viewX + viewWidth / 2, y: viewY + viewHeight / 2 };
  }

  static clamp(value, view, size, zoom) {
    const margin = CONFIG.mapVisuals.cameraEdgeMargin;
    const half = view / (2 * zoom);
    return size + margin * 2 <= half * 2 ? size / 2 : Math.min(Math.max(value, half - margin), size + margin - half);
  }

  static frame({ camera, map }, { x, y, zoom }) {
    const shown = { x: SceneCamera.clamp(x, camera.viewWidth, map.width, zoom), y: SceneCamera.clamp(y, camera.viewHeight, map.height, zoom), zoom };
    camera.frame(shown.x, shown.y, zoom);
    return shown;
  }

  static blend(from, to, share) {
    return { x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share, zoom: from.zoom + (to.zoom - from.zoom) * share };
  }
}
