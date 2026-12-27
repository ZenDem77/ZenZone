import { TOUCH } from '../data/touch.js';

export class TouchAim {
  constructor() {
    this.facing = { x: 1, y: 0 };
  }

  reach(player) {
    if (player.heavy.charging) return player.heavy.settings.range ?? TOUCH.castRange;
    const { skill, cast } = player.skillAim ?? {};
    return (skill ?? cast)?.settings.castRange ?? TOUCH.castRange;
  }

  point(player, { vector }) {
    const { x, y } = player.moveInput;
    if (x !== 0 || y !== 0) this.facing = { x, y };
    const [direction, reach] = player.handAiming ? [vector, this.reach(player)] : [this.facing, TOUCH.facing];
    return { x: player.x + direction.x * reach, y: player.y + direction.y * reach };
  }
}
