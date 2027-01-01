import { YORI_SOLID } from '../../../data/yori/solid.js';
import { SOLID_ULTIMATE } from '../../../data/ultimates/solid.js';
import { Camera } from '../../../world/Camera.js';
import { BattleGround } from '../../ultimates/solid/BattleGround.js';

const { unit } = SOLID_ULTIMATE;
const { width, height, zoom } = YORI_SOLID.ground;

export class StarGround extends BattleGround {
  constructor(state, origin, center) {
    super(state, { origin, center: { x: 2 * center.x - origin.x, y: 2 * center.y - origin.y }, actors: [] });
  }

  get patch() {
    const [x, , z] = this.place({ x: this.middle.x - width / zoom / 2, y: this.middle.y - height / zoom / 2 });
    return [x, z, width / zoom / unit, height / zoom / unit];
  }

  paintGround() {
    const { state, middle } = this;
    const canvas = BattleGround.canvas(width, height);
    const ctx = canvas.getContext('2d');
    const camera = new Camera(width, height);
    camera.frame(middle.x, middle.y, zoom);
    camera.apply(ctx);
    state.map.render(ctx, camera, []);
    state.renderArea(ctx, state.game.clock);
    return canvas;
  }
}
