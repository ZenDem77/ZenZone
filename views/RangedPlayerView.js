import { PlayerView } from './PlayerView.js';
import { BowView } from './BowView.js';

export class RangedPlayerView extends PlayerView {
  constructor(player) {
    super(player);
    this.bow = new BowView(player.bow);
  }

  renderWeaponFront(ctx, clock) {
    const { player } = this;
    this.bow.render(ctx, player.x, player.y, player.aimAngle, clock, player.classDef.color);
  }
}
