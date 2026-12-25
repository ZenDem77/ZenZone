import { BEASTS } from '../../data/beasts.js';
import { ClassPassive } from './ClassPassive.js';

export class BloodScent extends ClassPassive {
  constructor(settings, player) {
    super(settings, player);
    this.hits = 0;
  }

  onBoltHit(target, clock, world) {
    this.hits++;
    if (this.hits < this.settings.bolts) return;
    this.hits = 0;
    this.join(clock, world, null);
  }

  onKill(enemy, clock, world) {
    if (this.player.alive) this.join(clock, world, enemy);
  }

  join(clock, world, from) {
    const { beasts, aimAngle } = this.player;
    const { radius, life } = BEASTS.hound;
    const side = aimAngle + (beasts.of('hound').length % 2 ? 1 : -1) * 2;
    const spot = from && !world.map.blocksEntity({ x: from.x, y: from.y, radius }) ? { x: from.x, y: from.y } : beasts.spotBeside(world, radius, side);
    beasts.call('hound', { ...spot, angle: aimAngle, endsAt: clock + life });
    world.effects.ring(spot.x, spot.y, this.settings.color, this.settings.ring);
    world.sound('houndYip', { at: spot, pitch: 1 + (beasts.of('hound').length - 1) * this.settings.pitchStep });
  }
}
