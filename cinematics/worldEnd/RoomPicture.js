import { CONFIG } from '../../data/config.js';
import { Camera } from '../../world/Camera.js';

export class RoomPicture {
  static take(state, { furnished = false } = {}) {
    const { width, height } = CONFIG.bossRoom;
    const canvas = Object.assign(document.createElement('canvas'), { width, height });
    const ctx = canvas.getContext('2d');
    const camera = new Camera(width, height);
    camera.apply(ctx);
    state.map.render(ctx, camera, []);
    if (furnished) state.renderArea(ctx);
    state.map.renderCanopy(ctx, camera, []);
    return canvas;
  }
}
