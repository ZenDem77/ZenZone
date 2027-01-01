import { CONFIG } from '../../data/config.js';
import { YORI } from '../../data/yori/fight.js';
import { YORI_STAR } from '../../data/yori/ultimate.js';
import { Easing } from '../Easing.js';
import { StarScene } from './StarScene.js';

export class StarLens {
  constructor(from) {
    Object.assign(this, { from, age: 0 });
  }

  get length() {
    return YORI.star.flight + YORI_STAR.camera.home;
  }

  get done() {
    return this.age >= this.length;
  }

  update(realDt, { camera, map, player }, target) {
    const { flight } = YORI.star;
    const { contact, home } = YORI_STAR.camera;
    this.age += realDt;
    camera.follow(target, map, CONFIG.mapVisuals.cameraEdgeMargin);
    if (this.done) {
      camera.rest();
      return;
    }
    const rest = { x: camera.x + camera.viewWidth / 2, y: camera.y + camera.viewHeight / 2, zoom: camera.restZoom * (player.viewScale ?? 1) };
    const middle = StarScene.between(this.from, { ...rest, zoom: Math.max(contact, this.from.zoom) }, 0.72);
    const share = this.age < flight ? Easing.clamp01(this.age / flight) ** 1.4 : Easing.inOut(Easing.clamp01((this.age - flight) / home));
    const near = { ...middle, zoom: Math.max(contact, this.from.zoom) };
    const { x, y, zoom } = this.age < flight ? StarScene.between(this.from, near, share) : StarScene.between(near, rest, share);
    camera.frame(x, y, zoom);
  }
}
