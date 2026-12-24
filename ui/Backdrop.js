import { CONFIG } from '../data/config.js';
import { MenuScene } from '../render/MenuScene.js';

export class Backdrop {
  static scene = new MenuScene();

  static update(realDt, mouse) {
    Backdrop.scene.update(realDt, mouse);
  }

  static render(ctx, name) {
    const { width, height } = CONFIG.canvas;
    const plain = CONFIG.menus.backdrops[name];
    if (!plain) {
      Backdrop.scene.render(ctx, name);
      return;
    }
    ctx.fillStyle = plain.fill;
    ctx.fillRect(0, 0, width, height);
  }
}
