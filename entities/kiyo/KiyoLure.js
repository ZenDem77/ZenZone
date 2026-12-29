import { BAIT, ITEM_TEXT } from '../../data/usableItems.js';
import { MeatBait } from '../MeatBait.js';

export class KiyoLure {
  constructor(lair, world) {
    const { player } = world;
    const { x, y } = lair.lake;
    const angle = Math.atan2(y - player.y, x - player.x);
    const target = { x: player.x + Math.cos(angle) * BAIT.lake.reach, y: player.y + Math.sin(angle) * BAIT.lake.reach };
    this.meat = new MeatBait(player, lair.clamp(target, -BAIT.clearance));
    this.taken = false;
    world.sound('baitThrow');
    world.announce(ITEM_TEXT.bait.lake);
  }

  update(dt, lair, world) {
    const { meat } = this;
    const { taken, wakes, ring, pull } = BAIT.lake;
    const airborne = !meat.landed;
    meat.update(dt);
    if (airborne && meat.landed) {
      world.water.splash('drop', meat, world);
      world.effects.ring(meat.x, meat.y, ring.color, ring);
    }
    if (!this.taken && meat.age >= taken) {
      this.taken = true;
      world.sound('baitTaken', { at: meat });
      world.effects.ring(meat.x, meat.y, pull.color, pull);
    }
    if (meat.age >= wakes) lair.wake(world);
  }

  render(ctx) {
    const { taken, sink } = BAIT.lake;
    const under = Math.max(0, Math.min(1, (this.meat.age - taken) / sink));
    if (under >= 1) return;
    ctx.save();
    ctx.globalAlpha *= 1 - under;
    this.meat.render(ctx);
    ctx.restore();
  }
}
