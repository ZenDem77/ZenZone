import { CONFIG } from '../data/config.js';
import { ScreenFit } from '../systems/ScreenFit.js';
import { SkillCluster } from './SkillCluster.js';

export class HudSpots {
  static get circles() {
    const { diameter, margin } = CONFIG.minimap;
    const radius = diameter / 2;
    const map = { x: ScreenFit.edge + margin + radius, y: margin + radius, radius };
    return [map, ...Object.keys(CONFIG.skillCluster.icons).map((slot) => SkillCluster.place(slot))];
  }

  static inWorld(view) {
    const scale = (view.right - view.left) / CONFIG.canvas.width;
    return HudSpots.circles.map(({ x, y, radius }) => ({ x: view.left + x * scale, y: view.top + y * scale, radius: radius * scale }));
  }
}
