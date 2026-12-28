import { CONFIG } from '../../data/config.js';
import { KIYO } from '../../data/kiyo/fight.js';
import { DamageSystem } from '../../systems/DamageSystem.js';

export class CoilHold {
  constructor(kiyo, player, { dragTo = null } = {}) {
    Object.assign(this, { kiyo, player, dragTo, from: { x: player.x, y: player.y }, at: kiyo.time, squeezed: 0, finished: false });
    this.lasts = CONFIG.combat.hitEffects.gold.stagger;
    player.seize(this);
  }

  get grips() {
    return true;
  }

  get share() {
    return Math.min(1, (this.kiyo.time - this.at) / this.lasts);
  }

  onStruggle() {}

  update(clock, world) {
    const { kiyo, player, dragTo, from, share } = this;
    if (!player.alive || player.captor !== this) {
      this.release(clock);
      return;
    }
    player.guard(clock, KIYO.hold.safe);
    if (dragTo) {
      const eased = share * share * (3 - 2 * share);
      player.relocate({ x: from.x + (dragTo.x - from.x) * eased, y: from.y + (dragTo.y - from.y) * eased });
    }
    const { squeezes, share: part, shake } = KIYO.hold;
    if (this.squeezed < squeezes && share >= (this.squeezed + 1) / (squeezes + 1)) {
      this.squeezed++;
      this.squeezedAt = kiyo.time;
      DamageSystem.deal(kiyo, player, { attackType: 'gold', clock, world, multiplier: part });
      world.sound('kiyoSqueeze', { at: player });
      world.sound('heartbeat');
      world.camera.shake(shake);
    }
    if (share >= 1 || !player.alive) this.release(clock);
  }

  release(clock) {
    if (this.finished) return;
    this.finished = true;
    if (this.player.captor !== this) return;
    this.player.letGo(this);
    this.player.guard(clock, KIYO.hold.safe);
  }
}
