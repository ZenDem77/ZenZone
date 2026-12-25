import { MOONLESS_LOOK } from '../../../../data/ultimates/moonlessLook.js';
import { StandIn } from './StandIn.js';

const { count, near, step, fan, body } = MOONLESS_LOOK.trial;

export class MoonRehearsal {
  static trial({ player: { x, y } }, settings) {
    const spot = { x, y };
    const actors = Array.from({ length: count }, (_, index) => {
      const angle = ((index % fan.wide) / (fan.wide - 1) - 0.5) * fan.angle;
      const far = near + step * Math.floor(index / fan.wide);
      return new StandIn({ x: x + Math.cos(angle) * far, y: y + Math.sin(angle) * far }, body);
    });
    return { settings, origin: spot, center: spot, angle: 0, targets: actors, actors };
  }
}
