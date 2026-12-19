import { PlayerView } from './PlayerView.js';
import { SwordView } from './SwordView.js';

export class MeleePlayerView extends PlayerView {
  constructor(player) {
    super(player);
    this.sword = new SwordView(player.sword);
  }

  renderHeavyPreview(ctx, clock, world) {
    this.heavyVisual.renderMeleePreview(ctx, this.player, clock, world);
  }

  renderWeapon(ctx, clock) {
    this.sword.renderArea(ctx, this.player, clock);
  }

  renderWeaponFront(ctx, clock) {
    this.sword.renderTrail(ctx, this.player, clock);
    this.sword.render(ctx, this.player, clock);
  }
}
